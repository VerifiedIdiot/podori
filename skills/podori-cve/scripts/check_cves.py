"""Compare the dependencies of a project with the stored CVE data. This program uses no network.

Usage: python3 check_cves.py [PROJECT [MAVEN_LIST]]
MAVEN_LIST is a file with the output of `mvn dependency:list`. It replaces pom.xml, which does not name indirect dependencies.

It reads the data in ~/.podori/cve, or in the folder that PODORI_CVE_DIR names. PODORI_CVE_MAX_AGE_DAYS changes the limit of 7 days.

Every podori skill that reviews dependencies holds the same copy of this file.
"""
import argparse
import datetime
import functools
import hashlib
import json
import os
import re
import sys
import zipfile
import zlib
from email.utils import parsedate_to_datetime
from pathlib import Path
from xml.etree import ElementTree

ECOSYSTEMS = ('npm', 'Maven', 'PyPI')
# Names only. This program uses no network, so the addresses are in update_cves.py of podori-cve.
SOURCES = {'npm': 'OSV npm, operated by Google', 'Maven': 'OSV Maven, operated by Google', 'PyPI': 'OSV PyPI, operated by Google',
           'KEV': 'CISA KEV, US government', 'KISA-notice': 'KISA KNVD security notices, Korean public agency',
           'KISA-public': 'KISA KNVD published vulnerabilities, Korean public agency'}
# OSV finds the affected versions. The other sources only add official evidence to what OSV found.
EVIDENCE = {'KEV': 'whether CISA knows of real attacks is unknown', 'KISA-notice': 'whether KISA has a notice is unknown',
            'KISA-public': 'whether KISA has published details is unknown'}
# What a damaged or unexpected file raises.
BROKEN = (OSError, ValueError, KeyError, TypeError, AttributeError, EOFError, RuntimeError, zipfile.BadZipFile, zlib.error, ElementTree.ParseError)
SKIP = {'.git', '.podori', 'node_modules', 'bower_components', '.venv', 'venv', 'site-packages', '.tox', '__pycache__', 'target', '.gradle'}
UNSUPPORTED = {'go.mod': 'Go', 'Cargo.lock': 'crates.io', 'Gemfile.lock': 'RubyGems', 'composer.lock': 'Packagist', 'packages.lock.json': 'NuGet',
               'packages.config': 'NuGet', 'pubspec.lock': 'Pub', 'mix.lock': 'Hex', 'bun.lock': 'Bun', 'bun.lockb': 'Bun',
               'Dockerfile': 'container base image', 'Containerfile': 'container base image'}
# A file that names dependencies without exact versions, and the files that hold the exact versions.
LOCKS = {'package.json': ('npm', ('package-lock.json', 'npm-shrinkwrap.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lock', 'bun.lockb')),
         'pyproject.toml': ('PyPI', ('poetry.lock', 'uv.lock', 'pdm.lock')), 'Pipfile': ('PyPI', ('Pipfile.lock',)),
         'setup.py': ('PyPI', ()), 'setup.cfg': ('PyPI', ()),
         'build.gradle': ('Maven', ('gradle.lockfile',)), 'build.gradle.kts': ('Maven', ('gradle.lockfile',))}


def store_dir():
    return Path(os.environ.get('PODORI_CVE_DIR') or Path.home() / '.podori' / 'cve')


# Versions. Each function returns a key that sorts like the package manager sorts, or raises ValueError.

def npm_key(text):
    m = re.fullmatch(r'[v=\s]*(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?\s*', text)
    if not m:
        raise ValueError(text)
    pre = m[4]
    return ([int(n or 0) for n in m.group(1, 2, 3)], pre is None,
            [(0, int(p), '') if p.isdigit() else (1, 0, p) for p in (pre or '').split('.')])


PEP440 = re.compile(r'v?(?:(\d+)!)?(\d+(?:\.\d+)*)(?:[-_.]?(alpha|a|beta|b|preview|pre|c|rc)[-_.]?(\d*))?'
                    r'(?:-(\d+)|[-_.]?(post|rev|r)[-_.]?(\d*))?(?:[-_.]?(dev)[-_.]?(\d*))?(?:\+([a-z0-9]+(?:[-_.][a-z0-9]+)*))?', re.I | re.A)


def pypi_key(text):
    m = PEP440.fullmatch(text.strip())
    if not m:
        raise ValueError(text)
    epoch, release, pre, pre_n, post_1, post, post_n, dev, dev_n, local = m.groups()
    numbers = [int(n) for n in release.split('.')]
    while numbers and numbers[-1] == 0:
        numbers.pop()
    has_post = bool(post or post_1)
    if pre:
        pre_key = ({'a': 1, 'b': 2}.get(pre.lower()[0], 3), int(pre_n or 0))
    else:
        pre_key = (0, 0) if dev and not has_post else (4, 0)
    return (int(epoch or 0), numbers, pre_key, int(post_1 or post_n or 0) if has_post else -1, int(dev_n or 0) if dev else float('inf'),
            [(1, int(p), '') if p.isdigit() else (0, 0, p.lower()) for p in re.split(r'[-_.]', local)] if local else [])


# Port of org.apache.maven.artifact.versioning.ComparableVersion from Maven 3.9.
QUALIFIERS = ['alpha', 'beta', 'milestone', 'rc', 'snapshot', '', 'sp']


def maven_items(text):
    root = items = []
    stack = [root]

    def nested():
        nonlocal items
        items.append([])
        items = items[-1]
        stack.append(items)

    def item(token, before_digit=False):
        if token.isdigit():
            return int(token)
        if before_digit and token in ('a', 'b', 'm'):
            token = {'a': 'alpha', 'b': 'beta', 'm': 'milestone'}[token]
        return {'ga': '', 'final': '', 'release': '', 'cr': 'rc'}.get(token, token)

    text, start = text.lower(), 0
    for i, char in enumerate(text):
        if char in '.-':
            items.append(0 if i == start else item(text[start:i]))
            start = i + 1
            if char == '-':
                nested()
        elif i > start and (char in '0123456789') != (text[i - 1] in '0123456789'):
            before_digit = char in '0123456789'
            if before_digit and items:
                nested()
            items.append(item(text[start:i], before_digit))
            start = i
            nested()
    if len(text) > start:
        if text[start] not in '0123456789' and items and not isinstance(items[-1], list) and text[start - 1] != '-':
            nested()
        items.append(item(text[start:]))
    for level in reversed(stack):
        for i in range(len(level) - 1, -1, -1):
            if level[i] in (0, '', []):
                del level[i]
            elif not isinstance(level[i], list):
                break
    return root


def maven_compare(a, b):
    def rank(text):
        return str(QUALIFIERS.index(text)) if text in QUALIFIERS else f'{len(QUALIFIERS)}-{text}'

    def sign(x, y):
        return (x > y) - (x < y)

    if a is None:
        return 0 if b is None else -maven_compare(b, None)
    if isinstance(a, int):
        return sign(a, 0) if b is None else sign(a, b) if isinstance(b, int) else 1
    if isinstance(a, str):
        return sign(rank(a), rank('')) if b is None else sign(rank(a), rank(b)) if isinstance(b, str) else -1
    if b is None:
        return next((c for c in (maven_compare(x, None) for x in a) if c), 0)
    if isinstance(b, int):
        return -1
    if isinstance(b, str):
        return 1
    for i in range(max(len(a), len(b))):
        x, y = a[i] if i < len(a) else None, b[i] if i < len(b) else None
        result = maven_compare(x, y)
        if result:
            return result
    return 0


def maven_key(text):
    if not re.fullmatch(r'[^\s$\[\](),]{1,200}', text):
        raise ValueError(text)
    return functools.cmp_to_key(maven_compare)(maven_items(text))


KEYS = {'npm': npm_key, 'Maven': maven_key, 'PyPI': pypi_key}


def affects(ecosystem, version, affected):
    """Return (True, False or None if a range cannot be compared; the first fixed version after `version`)."""
    key = KEYS[ecosystem]
    current = key(version)
    unknown, hit, fixes = False, False, []
    for listed in affected.get('versions') or []:
        try:
            hit = hit or listed == version or key(listed) == current or ecosystem == 'PyPI' and key(listed) == key(version.split('+')[0])
        except ValueError:
            pass  # A listed version that no tool can sort can still match as text.
    for entry in affected.get('ranges') or []:
        if entry.get('type') == 'GIT':
            unknown = unknown or not affected.get('versions')
            continue
        try:
            events = [(None if kind == 'introduced' and value == '0' else key(value), kind, value)
                      for event in entry['events'] for kind, value in event.items()]
        except ValueError:
            unknown = True
            continue
        inside = any(kind == 'introduced' and at is None for at, kind, _ in events)
        for at, kind, value in sorted((e for e in events if e[0] is not None), key=lambda e: e[0]):
            if kind == 'introduced' and at <= current:
                inside = True
            elif kind in ('fixed', 'limit') and at <= current or kind == 'last_affected' and at < current:
                inside = False
            if kind == 'fixed' and current < at:
                fixes.append((at, value))
        hit = hit or inside
    return (True if hit else None if unknown else False), min(fixes, key=lambda f: f[0])[1] if fixes else None


# Dependencies. Each function yields (name, version or None, reason).

def package_lock(path):
    data = json.loads(path.read_text('utf-8-sig'))
    if 'packages' in data:
        for key, entry in data['packages'].items():
            if 'node_modules/' in key and not entry.get('link'):
                # A registry, also a private mirror, has /-/ in the address of each package file.
                resolved = entry.get('resolved') or ''
                registry = not resolved or resolved.startswith(('http:', 'https:')) and '/-/' in re.split('[?#]', resolved)[0]
                yield entry.get('name') or key.rsplit('node_modules/', 1)[1], entry.get('version'), '' if registry else 'not from a registry'
        return
    pending = [data.get('dependencies') or {}]
    while pending:
        for name, entry in pending.pop().items():
            pending.append(entry.get('dependencies') or {})
            version = entry.get('version') or ''
            alias = re.fullmatch(r'npm:(.+)@([^@]+)', version)
            yield (*alias.groups(), '') if alias else (name, version, '')


def yarn_lock(path):
    for block in re.split(r'\n(?=\S)', path.read_text('utf-8')):
        head = re.match(r'"?((?:@[^/\s"]+/)?[^@\s"]+)@([^\n]*):\s*\n', block)
        version = re.search(r'^  version:? "?([^"\s]+)"?\s*$', block, re.M)
        if not head or not version or head[1] == '__metadata':
            continue
        resolution = re.search(r'^  resolution: "((?:@[^/"]+/)?[^@"]+)@([^"]*)"', block, re.M)
        if resolution and resolution[2].startswith('workspace:'):
            continue
        alias = re.match(r'npm:((?:@[^/\s"]+/)?[^@\s",]+)@', head[2])
        yield (resolution or alias or head)[1], version[1], ''


def pnpm_lock(path):
    section = re.search(r'^packages:\n(.*?)(?=^\S|\Z)', path.read_text('utf-8'), re.M | re.S)
    for key in re.findall(r"^  '?/?([^\s'].*?)'?:(?: \{.*)?$", section[1] if section else '', re.M):
        m = re.match(r'((?:@[^/]+/)?[^@/]+)[@/](\d[^(_]*)', key)
        yield (m[1], m[2], '') if m else ('', None, 'not from a registry')


def toml_lock(path):
    for block in re.split(r'^\[\[package\]\]\s*$', path.read_text('utf-8'), flags=re.M)[1:]:
        if not re.search(r'^source = \{ (virtual|editable|directory) ', block, re.M):
            name, version = (re.search(rf'^{k} = "([^"]+)"', block, re.M) for k in ('name', 'version'))
            if name:
                yield name[1], version and version[1], ''


def pipfile_lock(path):
    data = json.loads(path.read_text('utf-8'))
    for group in ('default', 'develop'):
        for name, entry in (data.get(group) or {}).items():
            version = entry.get('version') or ''
            yield name, version[2:] if version.startswith('==') else None, ''


def requirements(path):
    for line in re.sub(r'\\\r?\n', ' ', path.read_text('utf-8-sig')).splitlines():
        line = re.split(r'(?:^|\s)#', line)[0].strip()
        include = re.match(r'(?:-[rc]|--requirement|--constraint)[\s=]*(.+)', line)
        if include:
            yield None, os.path.abspath(path.parent / include[1].strip()), 'it includes a file that is not read'
            continue
        if not line or re.match(r'-(?!e\b|-editable)', line):
            continue
        exact = re.match(r'([A-Za-z0-9][\w.-]*)\s*(?:\[[^\]]*\])?\s*===?\s*([^\s;,*]+)\s*(?:;.*|--.*)?$', line)
        # The line can hold a private address with a password, so the output gives only the name.
        name = re.match(r'[A-Za-z0-9][\w.-]*(?=\s*(?:[\[<>=!~;@\s]|$))', line)
        yield (exact[1], exact[2], '') if exact else (name[0] if name else '', None, 'no exact version')


def gradle_lock(path):
    for line in path.read_text('utf-8').splitlines():
        m = re.match(r'([^#:\s]+:[^:\s]+):([^=\s]+)=', line)
        if m:
            yield m[1], m[2], ''


def maven_list(path):
    for line in path.read_text('utf-8').splitlines():
        m = re.match(r'(?:\[INFO\])?\s*([\w.-]+:[\w.-]+):[\w.-]+:(?:[\w.-]+:)?([^:\s]+):(?:compile|provided|runtime|test|system)\b', line)
        if m:
            yield m[1], m[2], ''


def read_xml(path):
    text = path.read_text('utf-8-sig')
    # UTF-16 text has a NUL in each of these words, and the parser would still read it.
    if '\0' in text or '<!DOCTYPE' in text or '<!ENTITY' in text:
        raise ValueError('it has a document type or is not UTF-8')
    return ElementTree.fromstring(text)


def read_pom(path, found, depth=0):
    """Return (root, properties, managed versions), with the parents that are among the files found in the project."""
    root = read_xml(path)
    for element in root.iter():
        element.tag = str(element.tag).rsplit('}', 1)[-1]
    if root.tag != 'project':
        raise ValueError('it is not a project')
    properties, managed = {}, {}
    parent = root.find('parent')
    if parent is not None and depth < 10:
        # This compares only text. On Windows, a look at a path such as //host/share already connects to that host.
        above = os.path.abspath(path.parent / (parent.findtext('relativePath', '../pom.xml').strip() or 'absent'))
        above = next((place for place in (above, os.path.join(above, 'pom.xml')) if place in found), None)
        if above:
            other, inherited, versions = read_pom(Path(above), found, depth + 1)
            if other.findtext('artifactId') == parent.findtext('artifactId'):
                properties, managed = inherited, versions
    for key in ('groupId', 'version'):
        value = root.findtext(key) or root.findtext('parent/' + key)
        if value:
            properties['project.' + key] = value.strip()
    properties.update({p.tag: (p.text or '').strip() for p in root.findall('properties/*') if isinstance(p.tag, str)})
    for entry in root.findall('dependencyManagement/dependencies/dependency'):
        managed[entry.findtext('groupId', '').strip(), entry.findtext('artifactId', '').strip()] = entry.findtext('version', '').strip()
    return root, properties, managed


def pom(path, found_files):
    root, properties, managed = read_pom(path, found_files)

    def resolve(text):
        for _ in range(10):
            if len(text) > 1000:
                raise ValueError('a property is too long')
            text = re.sub(r'\$\{([^}]+)\}', lambda m: properties.get(m[1], m[0])[:1000], text)
        return text

    managed = {tuple(map(resolve, name)): version for name, version in managed.items()}
    found = root.findall('dependencies/dependency') + root.findall('profiles/profile/dependencies/dependency')
    for entry in found:
        name = tuple(resolve(entry.findtext(k, '').strip()) for k in ('groupId', 'artifactId'))
        version = resolve(entry.findtext('version', '').strip() or managed.get(name, ''))
        exact = version and not re.search(r'[$\[\](),]', version)
        yield ':'.join(name), version if exact else None, 'its version comes from a parent, a BOM, or a range'
    if found or root.find('parent') is not None:
        yield None, None, 'indirect dependencies are not in this file'


READERS = {'package-lock.json': ('npm', package_lock), 'npm-shrinkwrap.json': ('npm', package_lock), 'yarn.lock': ('npm', yarn_lock),
           'pnpm-lock.yaml': ('npm', pnpm_lock), 'poetry.lock': ('PyPI', toml_lock), 'uv.lock': ('PyPI', toml_lock), 'pdm.lock': ('PyPI', toml_lock),
           'Pipfile.lock': ('PyPI', pipfile_lock), 'gradle.lockfile': ('Maven', gradle_lock), 'pom.xml': ('Maven', pom)}


def pypi_name(name):
    return re.sub(r'[-_.]+', '-', name).lower()


def clean(text):
    """Names and paths come from files that are not trusted. Keep each on its line."""
    return ''.join(c if c.isprintable() else '?' for c in str(text))[:200]


def collect(project, listed):
    """Return {(ecosystem, name, version): files} and the lines for everything that has no exact version."""
    packages, gaps, sources = {}, [], []
    for folder, folders, files in os.walk(project):
        folders[:] = sorted(d for d in folders if d not in SKIP)
        folder = Path(folder)
        jars = sum(name.endswith(('.jar', '.war', '.ear')) for name in files)
        if jars:
            gaps.append(f'UNCHECKED Maven {clean(os.path.relpath(folder, project))}: {jars} archive files, whose versions are not read')
        for name in sorted(files):
            path = folder / name
            shown = clean(os.path.relpath(path, project))
            source = READERS.get(name)
            if re.fullmatch(r'(.*[-_.])?requirements([-_.].*)?\.txt', name) or folder.name == 'requirements' and name.endswith('.txt'):
                source = 'PyPI', requirements
            if source and not (name == 'pom.xml' and listed):
                if path.is_symlink() or not path.is_file() or path.stat().st_size > 64 << 20:
                    gaps.append(f'UNCHECKED {source[0]} {shown}: it is a link, too large, or not a regular file')
                else:
                    sources.append((path, shown, *source))
            elif name in UNSUPPORTED or name.endswith(('.csproj', '.fsproj', '.vbproj')):
                gaps.append(f'UNCHECKED {UNSUPPORTED.get(name, "NuGet")} {shown}: podori does not support it')
            elif name in LOCKS:
                ecosystem, locks = LOCKS[name]
                above = [folder, *folder.parents][:len(folder.relative_to(project).parts) + 1]
                if not any((place / lock).is_file() for place in above for lock in locks) and not (ecosystem == 'Maven' and listed):
                    gaps.append(f'UNCHECKED {ecosystem} {shown}: no lock file with exact versions')
    if listed:
        sources.append((listed, clean(listed), 'Maven', maven_list))
    read = {os.path.abspath(path) for path, *_ in sources}
    for path, shown, ecosystem, reader in sources:
        empty = True
        try:
            for name, version, reason in reader(path, read) if reader is pom else reader(path):
                empty = False
                if name is None:
                    if version not in read:
                        gaps.append(f'UNCHECKED {ecosystem} {shown}: {reason}')
                    continue
                name = pypi_name(name) if ecosystem == 'PyPI' else name
                known = re.fullmatch(r'(@?[\w.~-]+/)?[\w.~-]+(:[\w.~-]+)?', name)
                try:
                    KEYS[ecosystem]((version or '')[:201])
                    if not known or len(version) > 200 or reason == 'not from a registry':
                        raise ValueError
                except ValueError:
                    # A name or a version can be a private address with a password. Show neither.
                    plain = f' {version}' if re.fullmatch(r'[\w.+!-]{1,100}', version or '') else ''
                    gaps.append(f'UNKNOWN {ecosystem} {clean(name) if known else "one entry"}{plain}: {reason or "no version that can be compared"} ({shown})')
                    continue
                packages.setdefault((ecosystem, name, version), set()).add(shown)
        except BROKEN as error:
            gaps.append(f'UNCHECKED {ecosystem} {shown}: the file cannot be read ({type(error).__name__})')
            continue
        if empty:
            gaps.append(f'UNCHECKED {ecosystem} {shown}: no dependency was found in it')
    return packages, gaps


# Stored data: manifest.json and the files that it names, unchanged from the official source.

def digest(path):
    value = hashlib.sha256()
    with open(path, 'rb') as file:
        for block in iter(lambda: file.read(1 << 20), b''):
            value.update(block)
    return value.hexdigest()


def read_manifest(folder):
    """Return the entries of manifest.json. Raise ValueError if it is not a manifest of this format."""
    data = json.loads((folder / 'manifest.json').read_text('utf-8'))
    if not isinstance(data, dict) or data.get('format') != 1 or not isinstance(data.get('files'), dict):
        raise ValueError('manifest.json has another format')
    for name, entry in data['files'].items():
        if name not in SOURCES or not re.fullmatch(rf'{name}-[0-9a-f]{{16}}\.(zip|json|xml)', entry['file']):
            raise ValueError('manifest.json names an unexpected file')
        if not all(re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ', entry[key]) for key in ('date', 'checked')) or entry['source'] != SOURCES[name]:
            raise ValueError('manifest.json has an unexpected date or source')
        parse_time(entry['date']), parse_time(entry['checked'])
        if not re.fullmatch(r'[0-9a-f]{64}', entry['sha256']):
            raise ValueError('manifest.json has an unexpected SHA-256')
    return data['files']


def intact(folder, entry):
    try:
        return bool(entry) and digest(folder / entry['file']) == entry['sha256']
    except OSError:
        return False


def parse_time(text):
    # Python before 3.11 reads neither Z nor nine decimal places.
    return datetime.datetime.strptime(text[:19], '%Y-%m-%dT%H:%M:%S').replace(tzinfo=datetime.timezone.utc)


def records(path):
    with zipfile.ZipFile(path) as archive:
        for name in archive.namelist():
            if name.endswith('.json'):
                yield json.loads(archive.read(name))


CVE = re.compile(r'CVE-\d{4}-\d{4,9}', re.A)


def plain(text, limit):
    """Return text of a feed as one short line, without markup, addresses, control characters, or the characters that separate fields."""
    text = re.sub(r'<[^<>]*>|\S*:/\S*|[\\";]', ' ', text[:1000])
    text = ' '.join(''.join(c for c in text if c.isprintable() or c.isspace()).split())
    return text if len(text) <= limit else text[:limit] + '...'


def kisa_items(path):
    """Yield (title, publication time, {CVE: fixed versions}) for each notice of a KISA feed. All text in it is data that is not trusted."""
    if path.stat().st_size > 2 << 20:
        raise ValueError('it is too large')
    root = read_xml(path)
    if root.tag != 'rss':
        raise ValueError('it is not a feed')
    for item in root.iterfind('channel/item'):
        title, text = item.findtext('title', ''), item.findtext('description', '')
        fixes = {cve: {} for cve in CVE.findall(f'{title} {text}')}
        product = fixed = None
        for line in text.splitlines():
            cells = [plain(cell, 60) for cell in line.strip().strip('|').split('|')] if line.lstrip().startswith('|') else []
            if not cells:
                product = fixed = None
            elif any(cell.replace(' ', '') == '해결버전' for cell in cells):
                heads = [cell.replace(' ', '') for cell in cells]
                fixed, product = heads.index('해결버전'), next((i for i, head in enumerate(heads) if head in ('제품', '제품명')), None)
            elif fixed is not None and len(cells) > max(fixed, product or 0) and re.search(r'\w', cells[fixed]):
                named = CVE.findall(line) or (fixes if len(fixes) == 1 else ())
                shown = f'{cells[product]} {cells[fixed]}' if product is not None else cells[fixed]
                for cve in named:
                    fixes[cve][shown] = True
        published = parsedate_to_datetime(item.findtext('pubDate', '')).astimezone(datetime.timezone.utc)
        yield plain(title, 120), published, {cve: list(fixed) for cve, fixed in fixes.items()}


def compare(project, maven_list_file, folder, now):
    """Return (output lines, {(ecosystem, name, version, advisory): MATCH line})."""
    limit = int(os.environ.get('PODORI_CVE_MAX_AGE_DAYS') or 7)
    packages, gaps = collect(project.resolve(), maven_list_file)
    lines, usable, update = [], {}, False
    try:
        manifest = read_manifest(folder)
    except FileNotFoundError:
        manifest = {}
    except BROKEN:
        lines.append('DATA the stored CVE data is damaged')
        manifest = {}
    for name in SOURCES:
        if name in ECOSYSTEMS and not any(p[0] == name for p in packages):
            continue
        entry = manifest.get(name)
        if intact(folder, entry):
            usable[name] = folder / entry['file']
        else:
            update = True
            lines.append(f'DATA {name}: ' + ('the stored file is damaged' if entry else 'none'))
            gaps.append(f'UNCHECKED {name}: {EVIDENCE.get(name, "no usable CVE data")}')
            continue
        age = (now - parse_time(entry['checked'])).days
        lines.append(f'DATA {name}: data of {entry["date"]}, official source checked {entry["checked"]}, {entry["source"]}, SHA-256 {entry["sha256"][:16]}')
        if not -1 <= age <= limit:
            update = True
            gaps.append(f'OLD {name}: the official source was checked {age} days ago, and the limit is {limit} days')

    kev = usable.pop('KEV', None)
    exploited = {v['cveID'] for v in json.loads(kev.read_text('utf-8'))['vulnerabilities']} if kev else set()
    notices = {}
    for name in ('KISA-notice', 'KISA-public'):
        for title, _, fixes in kisa_items(usable.pop(name)) if name in usable else ():
            for cve, fixed in fixes.items():
                more = f' and {len(fixed) - 3} more' if len(fixed) > 3 else ''
                notices.setdefault(cve, []).append(f'KISA: notice "{title}"' + (f', fixed versions: {", ".join(fixed[:3])}{more}' if fixed else ''))
    matches = {}
    for ecosystem, path in usable.items():
        wanted = {}
        for found, name, version in packages:
            if found == ecosystem:
                wanted.setdefault(name, []).append(version)
        for record in records(path):
            if record.get('withdrawn'):
                continue
            results = {}
            for affected in record.get('affected') or []:
                package = affected.get('package') or {}
                name = package.get('name', '')
                name = pypi_name(name) if ecosystem == 'PyPI' else name
                if package.get('ecosystem') == ecosystem:
                    for version in wanted.get(name, ()):
                        try:
                            result = affects(ecosystem, version, affected)
                        except BROKEN:
                            result = None, None
                        results.setdefault((name, version), []).append(result)
            for (name, version), found in results.items():
                fixes = [fixed for hit, fixed in found if hit]
                shown = f'{ecosystem} {clean(name)} {clean(version)}: {clean(record["id"])}'
                files = ', '.join(sorted(packages[ecosystem, name, version]))
                if fixes:
                    cves = sorted(a for a in {record['id'], *(record.get('aliases') or [])} if re.fullmatch(r'CVE-\d+-\d+', a))
                    severity = str((record.get('database_specific') or {}).get('severity', '')).upper()
                    matches[ecosystem, name, version, record['id']] = '; '.join(filter(None, (
                        ' '.join((f'MATCH {shown}', *(c for c in cves if c != record['id']),
                                  *([severity] if severity in ('LOW', 'MODERATE', 'MEDIUM', 'HIGH', 'CRITICAL') else ()))),
                        'CISA: used in real attacks' if exploited.intersection(cves) else '',
                        *(notice for cve in cves for notice in notices.get(cve, ())),
                        f'fixed in {clean(next(filter(None, fixes)))}' if any(fixes) else 'no fixed version in the data'))) + f' ({files})'
                elif any(hit is None for hit, _ in found):
                    gaps.append(f'UNKNOWN {shown} has a range that cannot be compared ({files})')

    gaps = sorted(set(gaps))
    lines += sorted(matches.values()) + gaps
    if matches:
        lines.append('NOTE: the KISA feeds hold only the newest notices. A match without a KISA mark can still have a KISA notice. '
                     'Search for its CVE number in KISA KNVD.')
    if update:
        lines.append('UPDATE: the CVE data is missing, damaged, or old. Run podori-cve to update it.')
    checked = sum(p[0] in usable for p in packages)
    if checked:
        affected = len({key[:3] for key in matches})
        lines.append(f'RESULT: {f"{affected} AFFECTED" if affected else "NO MATCH"} of {checked} compared packages.'
                     + (f' INCOMPLETE: {len(gaps)} lines are UNCHECKED, UNKNOWN, or OLD.' if gaps else ''))
    else:
        lines.append('RESULT: NOT CHECKED. No dependency was compared. This says nothing about vulnerabilities.')
    return lines, matches


def check_arguments(parser, project, maven_list_file):
    if not re.fullmatch('[0-9]{1,5}', os.environ.get('PODORI_CVE_MAX_AGE_DAYS') or '7'):
        parser.error('PODORI_CVE_MAX_AGE_DAYS must be a number of days')
    if project and not project.is_dir():
        parser.error('the project folder does not exist')
    if maven_list_file and not maven_list_file.is_file():
        parser.error('the Maven list does not exist')


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('project', nargs='?', type=Path, default=Path('.'))
    parser.add_argument('maven_list', nargs='?', type=Path)
    args = parser.parse_args()
    check_arguments(parser, args.project, args.maven_list)
    print('\n'.join(compare(args.project, args.maven_list, store_dir(), datetime.datetime.now(datetime.timezone.utc))[0]))


if __name__ == '__main__':
    main()
