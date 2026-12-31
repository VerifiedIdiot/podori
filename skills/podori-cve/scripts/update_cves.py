"""Update the stored CVE data of podori.

Usage: python3 update_cves.py update [PROJECT [MAVEN_LIST]]
           Get new data from the official sources, only for the kinds of packages that PROJECT uses. Without PROJECT, get all.
           If that fails, use the files in the import folder. Then show the matches in PROJECT that the earlier data did not have.
       python3 update_cves.py export FOLDER
           Copy the stored data to a new folder, to carry to a closed network. This uses no network.

The program sends no project information. It stores the data in ~/.podori/cve, or in the folder that PODORI_CVE_DIR names.
PODORI_CVE_OFFLINE=1 turns the network off, so that only the import folder is used.
"""
import argparse
import datetime
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

sys.dont_write_bytecode = True
from check_cves import (BROKEN, ECOSYSTEMS, EVIDENCE, SOURCES, check_arguments, clean, collect, compare, digest, intact,  # noqa: E402
                        kisa_items, parse_time, read_manifest, records, store_dir)

TIME = '%Y-%m-%dT%H:%M:%SZ'
# The only addresses that podori gets CVE data from.
ADDRESSES = {
    'npm': 'https://osv-vulnerabilities.storage.googleapis.com/npm/all.zip',
    'Maven': 'https://osv-vulnerabilities.storage.googleapis.com/Maven/all.zip',
    'PyPI': 'https://osv-vulnerabilities.storage.googleapis.com/PyPI/all.zip',
    'KEV': 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',
    'KISA-notice': 'https://knvd.krcert.or.kr/rss/security/notice',
    'KISA-public': 'https://knvd.krcert.or.kr/rss/security/info',
}


def data_date(name, path):
    """Read the whole file, and return the time of its newest record. Raise an error if it is not the expected data."""
    if name == 'KEV':
        data = json.loads(path.read_text('utf-8'))
        if not data['vulnerabilities'] or not all(re.fullmatch(r'CVE-\d+-\d+', v['cveID']) for v in data['vulnerabilities']):
            raise ValueError('it has no KEV entries')
        date = data['dateReleased']
    elif name in EVIDENCE:
        published = [(time, fixes) for _, time, fixes in kisa_items(path)]
        if not any(fixes for _, fixes in published):
            raise ValueError('it has no notices with a CVE number')
        return max(time for time, _ in published).strftime(TIME)
    else:
        with zipfile.ZipFile(path) as archive:
            if sum(member.file_size for member in archive.infolist()) > 8 << 30:
                raise ValueError('it is too large')
        date, known = '', False
        for record in records(path):
            date = max(date, record['modified'])
            known = known or any((a.get('package') or {}).get('ecosystem') == name for a in record.get('affected') or [])
        if not known:
            raise ValueError(f'it has no {name} records')
    return parse_time(date).strftime(TIME)


def describe(name, path, checked, etag):
    value = digest(path)
    return {'file': f'{name}-{value[:16]}{".json" if name == "KEV" else ".xml" if name in EVIDENCE else ".zip"}', 'source': SOURCES[name], 'date': data_date(name, path),
            'checked': checked, 'sha256': value, 'etag': etag}


def curl():
    """Return the full path of curl. Windows would also look in the current folder, which can be a project that is not trusted."""
    path = os.path.join(os.environ.get('SystemRoot', r'C:\Windows'), 'System32', 'curl.exe') if os.name == 'nt' else shutil.which('curl')
    if not path or not os.path.isabs(path) or not os.path.isfile(path):
        raise OSError('curl was not found')
    return path


def fetch(name, path, old):
    """Get the file of one source. Return its ETag, or None if the source still has the file that is stored."""
    # curl uses the proxy and certificates of the system, which Python does not always find.
    headers = path.with_name('headers')
    command = [curl(), '--fail', '--silent', '--show-error', '--proto', '=https', '--connect-timeout', '10', '--speed-limit', '1000',
               '--speed-time', '60', '--dump-header', str(headers), '--output', str(path), '--write-out', '%{http_code}']
    if old and re.fullmatch(r'"[\w:.-]+"', str(old.get('etag'))):
        command += ['--header', f'If-None-Match: {old["etag"]}']
    result = subprocess.run([*command, ADDRESSES[name]], stdout=subprocess.PIPE, stderr=subprocess.PIPE, encoding='utf-8', errors='replace')
    if result.returncode:
        raise OSError(result.stderr.strip() or f'curl exit code {result.returncode}')
    if old and result.stdout == '304':
        return None
    if result.stdout != '200':
        raise OSError(f'HTTP status {result.stdout}')
    return (re.findall(r'^etag: *(\S+)', headers.read_text('latin-1'), re.I | re.M) or [''])[-1]


def from_network(work, folder, stored, names):
    """Return (new entries, names of the evidence sources that failed). Raise ValueError if OSV fails."""
    files, failed = dict(stored), []
    for name in names:
        checked = datetime.datetime.now(datetime.timezone.utc).strftime(TIME)
        old = stored.get(name) if intact(folder, stored.get(name)) else None
        try:
            etag = fetch(name, work / 'data', old)
            # The KISA server writes another time into the head of each answer, so compare the notices.
            if etag is not None and old and name.startswith('KISA') and list(kisa_items(work / 'data')) == list(kisa_items(folder / old['file'])):
                etag = None
            if etag is None:
                files[name] = {**old, 'checked': checked}
                print(f'NETWORK {name}: not changed')
            else:
                entry = describe(name, work / 'data', checked, etag)
                print(f'NETWORK {name}: {(work / "data").stat().st_size} bytes from {ADDRESSES[name]}', flush=True)
                os.replace(work / 'data', work / entry['file'])
                files[name] = entry
        except BROKEN as error:
            if name in ECOSYSTEMS:
                raise ValueError(f'{name}: {clean(error)}') from error
            failed.append(name)
            print(f'NETWORK {name}: FAILED. {clean(error)}. ' + (f'The data of {old["date"]} stays.' if old else 'There is no earlier data.'))
    return files, failed


def from_import(work, folder, stored):
    files, incoming = dict(stored), read_manifest(folder / 'import')
    if not incoming:
        raise ValueError('manifest.json names no data')
    for name, entry in incoming.items():
        old = stored.get(name)
        if intact(folder, old) and old['checked'] >= entry['checked']:
            continue
        try:
            shutil.copyfile(folder / 'import' / entry['file'], work / entry['file'])
            if describe(name, work / entry['file'], entry['checked'], entry.get('etag')) != entry:
                raise ValueError('its content does not match manifest.json')
        except BROKEN as error:
            raise ValueError(f'{name}: {clean(error)}') from error
        # Without the ETag, the next update over the network gets the complete file. An import cannot vouch for its own origin.
        files[name] = {**entry, 'etag': ''}
    return files


def save(work, folder, files):
    """Add the checked files, switch the manifest in one step, then remove the data files that it no longer names."""
    for path in work.glob('*-*.*'):
        os.replace(path, folder / path.name)
    (work / 'manifest').write_text(json.dumps({'format': 1, 'files': files}, indent=2) + '\n', 'utf-8')
    os.replace(work / 'manifest', folder / 'manifest.json')
    kept = {entry['file'] for entry in files.values()}
    for path in folder.iterdir():
        if re.fullmatch(r'(npm|Maven|PyPI|KEV|KISA-notice|KISA-public)-[0-9a-f]{16}\.(zip|json|xml)', path.name) and path.name not in kept:
            path.unlink()


def export(folder, target):
    try:
        stored = read_manifest(folder)
    except BROKEN:
        stored = {}
    if not stored or not all(intact(folder, entry) for entry in stored.values()):
        sys.exit('RESULT: FAILED. The stored data is missing or damaged. Update it first.')
    if target.exists() and (not target.is_dir() or any(target.iterdir())):
        sys.exit('RESULT: FAILED. Name a new or empty folder.')
    target.mkdir(parents=True, exist_ok=True)
    for name in ('manifest.json', *(entry['file'] for entry in stored.values())):
        shutil.copyfile(folder / name, target / name)
        print(f'FILE {name}: {(target / name).stat().st_size} bytes')
    print(f'SHA-256 of manifest.json: {digest(target / "manifest.json")}')
    print(f'RESULT: EXPORTED {", ".join(stored)}. Put all files into .podori/cve/import in the home folder of the closed computer. Then run podori-cve there.')


def update(project, maven_list, folder):
    (folder / 'import').mkdir(parents=True, exist_ok=True)
    (folder / '.gitignore').write_text('*\n', 'utf-8')  # The folder can be inside a repository.
    try:
        stored = read_manifest(folder)
    except BROKEN:
        stored = {}
    now = datetime.datetime.now(datetime.timezone.utc)
    names, before = [], {}
    if project:
        packages, gaps = collect(project.resolve(), maven_list)
        used = {p[0] for p in packages} | {gap.split()[1] for gap in gaps}
        names = [name for name in ECOSYSTEMS if name in used]
        before = compare(project, maven_list, folder, now)[1]
    files, origin, failed = None, '', []
    with tempfile.TemporaryDirectory(dir=folder) as name:
        work = Path(name)
        if os.environ.get('PODORI_CVE_OFFLINE') == '1':
            print('NETWORK: off, because PODORI_CVE_OFFLINE is 1')
        else:
            try:
                files, failed = from_network(work, folder, stored, [*(names or ECOSYSTEMS), *EVIDENCE])
                origin = 'the official sources'
            except BROKEN as error:
                print(f'NETWORK: FAILED. {error}')
        if files is None:
            for path in work.iterdir():
                path.unlink()
            try:
                files, origin = from_import(work, folder, stored), 'the import folder'
                print(f'IMPORT: checked. SHA-256 of manifest.json: {digest(folder / "import" / "manifest.json")}')
            except FileNotFoundError:
                print('IMPORT: no files. On a connected computer, update podori-cve and export its data. '
                      f'Then put all exported files into {folder / "import"} and run podori-cve again.')
            except BROKEN as error:
                print(f'IMPORT: FAILED. {clean(error)}')
        if files is not None:
            save(work, folder, files)

    files_now = stored if files is None else files
    for name in SOURCES:
        if name in files_now:
            print(f'DATA {name}: {stored[name]["date"] if name in stored else "none"} -> {files_now[name]["date"]}, '
                  f'official source checked {files_now[name]["checked"]}, {SOURCES[name]}')
    if project:
        lines, after = compare(project, maven_list, folder, now)
        new = sorted(after.keys() - before.keys())
        for key in new:
            print('NEW ' + after[key])
        print(f'PROJECT: {len(new)} new matches. {lines[-1].replace("RESULT: ", "")}')
    if files is None:
        sys.exit('RESULT: NOT UPDATED. The earlier data is unchanged.')
    if any((stored.get(name) or {}).get('sha256') != entry['sha256'] for name, entry in files.items()):
        result = f'RESULT: UPDATED from {origin}.'
    else:
        result = f'RESULT: ALREADY CURRENT. There is nothing newer in {origin}.'
    print(result + (f' INCOMPLETE: {", ".join(failed)} failed and was not updated.' if failed else ''))


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('command', nargs='?', choices=('update', 'export'), default='update')
    parser.add_argument('folder', nargs='?', type=Path)
    parser.add_argument('maven_list', nargs='?', type=Path)
    args = parser.parse_args()
    if args.command == 'export':
        if not args.folder:
            parser.error('name the folder to export to')
        return export(store_dir(), args.folder)
    check_arguments(parser, args.folder, args.maven_list)
    update(args.folder, args.maven_list, store_dir())


if __name__ == '__main__':
    main()
