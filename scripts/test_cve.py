"""Tests of the CVE data programs. They use no network: a fake curl serves small files with real advisory IDs.

Run: python3 scripts/test_cve.py
"""
import contextlib
import datetime
import io
import json
import os
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest import mock

SKILLS = Path(__file__).resolve().parent.parent / 'skills'
sys.dont_write_bytecode = True
sys.path.insert(0, str(SKILLS / 'podori-cve' / 'scripts'))
import check_cves  # noqa: E402
import update_cves  # noqa: E402

NEW = '2026-12-30T00:00:00Z'


def advisory(id, ecosystem, name, events, aliases=(), **extra):
    package = {'package': {'ecosystem': ecosystem, 'name': name}, 'ranges': [{'type': 'ECOSYSTEM', 'events': events}]}
    return {'id': id, 'modified': NEW, 'aliases': list(aliases), 'affected': [package], **extra}


LODASH = advisory('GHSA-35jh-r3h4-6jhm', 'npm', 'lodash', [{'introduced': '0'}, {'fixed': '4.17.21'}], ['CVE-2021-23337'], database_specific={'severity': 'HIGH'})
LOG4J = advisory('GHSA-jfh8-c2jp-5v3q', 'Maven', 'org.apache.logging.log4j:log4j-core', [{'introduced': '2.13.0'}, {'fixed': '2.15.0'}], ['CVE-2021-44228'])
JINJA = advisory('GHSA-h5c8-rqwp-cp95', 'PyPI', 'Jinja2', [{'introduced': '0'}, {'fixed': '3.1.3'}], ['CVE-2024-22195'])


def archive(*records):
    data = io.BytesIO()
    with zipfile.ZipFile(data, 'w') as file:
        for record in records:
            file.writestr(record['id'] + '.json', json.dumps(record))
    return data.getvalue()


def catalog(*cves):
    return json.dumps({'dateReleased': '2026-12-29T10:00:00.1234Z', 'vulnerabilities': [{'cveID': cve} for cve in cves]}).encode()


def feed(*items):
    text = ''.join(f'<item><title>{title}</title><link>https://evil.example/</link><description>{body}</description>'
                   f'<pubDate>Wed, 30 Dec 2026 0{i}:00:00 GMT</pubDate></item>' for i, (title, body) in enumerate(items))
    return f'<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>KNVD</title>{text}</channel></rss>'.encode()


NOTICE = feed(('Apache Log4j 보안 업데이트 권고', '''□ 개요&lt;br&gt;
| 취약점 | 제품명 | 영향받는 버전 | 해결 버전 |
|:---:|:---:|:---:|:---:|
| CVE-2021-44228 | Log4j | 2.0 이상 \\~ 2.15.0 미만 | 2.15.0 이상 |
| CVE-2021-45046 | Log4j | 2.16.0 미만 | 2.16.0 이상 |
'''))
PUBLIC = feed(('CVE-2025-29864 | 알집 취약점', '''| CVE | 심각도 |
| --- | --- |
| CVE-2025-29864 | Medium |

| 제품 | 영향 받는 버전 | 해결 버전 |
| --- | --- | --- |
| 알집 | 12.29 이하 | 12.30 이상 |
'''))


class CveData(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.project = self.root / 'project'
        self.project.mkdir()
        self.served = {'npm': archive(LODASH), 'Maven': archive(LOG4J), 'PyPI': archive(JINJA), 'KEV': catalog('CVE-2021-44228'),
                       'KISA-notice': NOTICE, 'KISA-public': PUBLIC}
        self.requests = []
        self.use('connected')

    def use(self, store, **variables):
        """Work with another store, as on another computer."""
        self.store = self.root / store
        patch = mock.patch.dict(os.environ, {'PODORI_CVE_DIR': str(self.store), 'PODORI_CVE_OFFLINE': '', 'PODORI_CVE_MAX_AGE_DAYS': '', **variables})
        patch.start()
        self.addCleanup(patch.stop)

    def curl(self, command, **_):
        name = next(name for name, url in update_cves.ADDRESSES.items() if url == command[-1])
        self.requests.append(command)
        content = self.served[name]
        if content is None:
            return subprocess.CompletedProcess(command, 6, '', 'curl: (6) Could not resolve host')
        etag = f'"{check_cves.hashlib.sha256(content).hexdigest()[:8]}"'
        if f'If-None-Match: {etag}' in command:
            return subprocess.CompletedProcess(command, 0, '304', '')
        Path(command[command.index('--output') + 1]).write_bytes(content)
        Path(command[command.index('--dump-header') + 1]).write_text(f'HTTP/2 200\r\netag: {etag}\r\n')
        return subprocess.CompletedProcess(command, 0, '200', '')

    def call(self, module, *arguments):
        output, code = io.TextIOWrapper(io.BytesIO(), 'utf-8'), 0
        with mock.patch.object(sys, 'argv', ['program', *map(str, arguments)]), contextlib.redirect_stdout(output), \
                mock.patch.object(update_cves.subprocess, 'run', self.curl):
            try:
                module.main()
            except SystemExit as error:
                print(error.code)
                code = 1
        output.flush()
        return code, output.buffer.getvalue().decode().replace('\r\n', '\n')

    def update(self, *arguments):
        return self.call(update_cves, *arguments)

    def check(self, *arguments):
        code, text = self.call(check_cves, self.project, *arguments)
        self.assertEqual(code, 0, text)
        return text

    def write(self, name, text):
        path = self.project / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, 'utf-8')

    def npm(self, **packages):
        self.write('package-lock.json', json.dumps({'packages': {'': {}, **{f'node_modules/{k}': {'version': v} for k, v in packages.items()}}}))

    def sample(self):
        self.npm(lodash='4.17.20')
        self.write('requirements.txt', 'jinja2==3.1.3\n')
        self.write('gradle.lockfile', 'org.apache.logging.log4j:log4j-core:2.14.1=runtimeClasspath\n')
        self.write('go.mod', 'module x\n')

    def test_connected_and_closed_networks_give_the_same_result(self):
        self.sample()
        self.assertEqual(self.update()[0], 0)
        connected = self.check()
        self.assertEqual(self.update('export', self.root / 'carried')[0], 0)
        self.use('closed')
        (self.store / 'import').mkdir(parents=True)
        for path in (self.root / 'carried').iterdir():
            (self.store / 'import' / path.name).write_bytes(path.read_bytes())
        served, self.served = self.served, dict.fromkeys(self.served)
        code, text = self.update('update', self.project)
        self.assertEqual(code, 0, text)
        self.assertIn('NETWORK: FAILED', text)
        self.assertIn('UPDATED from the import folder', text)
        self.assertEqual(self.check(), connected)
        self.assertIn('MATCH npm lodash 4.17.20: GHSA-35jh-r3h4-6jhm CVE-2021-23337 HIGH; fixed in 4.17.21 (package-lock.json)', connected)
        self.assertIn('CVE-2021-44228; CISA: used in real attacks; KISA: notice "Apache Log4j 보안 업데이트 권고", fixed versions: Log4j 2.15.0 이상; fixed in 2.15.0 (', connected)
        self.assertIn('NOTE: the KISA feeds hold only the newest notices.', connected)
        self.assertIn('KISA KNVD security notices, Korean public agency', connected)
        self.assertNotIn('MATCH PyPI', connected)
        self.assertIn('UNCHECKED Go go.mod', connected)
        self.assertIn('RESULT: 2 AFFECTED of 3 compared packages. INCOMPLETE', connected)
        # The same files again change nothing.
        self.assertIn('ALREADY CURRENT', self.update('update', self.project)[1])
        # An imported ETag is not used to skip a file from the official source.
        self.served = served
        self.requests.clear()
        self.update()
        self.assertNotIn('If-None-Match', str(self.requests))

    def test_fixed_version_is_not_a_match(self):
        self.npm(lodash='4.17.21')
        self.update()
        self.assertTrue(self.check().endswith('RESULT: NO MATCH of 1 compared packages.\n'))

    def test_only_unsupported_dependencies_are_not_a_clean_result(self):
        self.write('go.mod', 'module x\n')
        self.update()
        self.assertIn('RESULT: NOT CHECKED', self.check())

    def test_private_mirror_counts_as_a_registry(self):
        sources = {'lodash': 'https://nexus.example/repository/npm/lodash/-/lodash-4.17.20.tgz', 'a': 'git+ssh://git@host/a.git#1',
                   'b': 'https://codeload.example/b/tar.gz/1', 'c': 'file:../c.tgz'}
        self.write('package-lock.json', json.dumps({'packages': {f'node_modules/{k}': {'version': '4.17.20', 'resolved': v} for k, v in sources.items()}}))
        packages, gaps = check_cves.collect(self.project, None)
        self.assertEqual(list(packages), [('npm', 'lodash', '4.17.20')])
        self.assertEqual(len(gaps), 3, gaps)

    def test_no_data_and_damaged_data(self):
        self.npm(lodash='4.17.21')
        text = self.check()
        self.assertIn('RESULT: NOT CHECKED', text)
        self.assertIn('Run podori-cve', text)
        self.update()
        next(self.store.glob('npm-*.zip')).write_bytes(b'broken')
        text = self.check()
        self.assertIn('DATA npm: the stored file is damaged', text)
        self.assertIn('RESULT: NOT CHECKED', text)
        self.assertEqual(self.update()[0], 0)
        self.assertIn('NO MATCH', self.check())
        (self.store / 'manifest.json').write_text('[]')
        self.assertIn('RESULT: NOT CHECKED', self.check())

    def test_old_data(self):
        self.npm(lodash='4.17.21')
        self.update()
        path = self.store / 'manifest.json'
        manifest = json.loads(path.read_text())
        old = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=8)
        for entry in manifest['files'].values():
            entry['checked'] = old.strftime(update_cves.TIME)
        path.write_text(json.dumps(manifest))
        text = self.check()
        self.assertIn('OLD npm: the official source was checked 8 days ago, and the limit is 7 days', text)
        self.assertIn('Run podori-cve', text)
        self.assertRegex(text, 'NO MATCH of 1 compared packages. INCOMPLETE')
        with mock.patch.dict(os.environ, PODORI_CVE_MAX_AGE_DAYS='30'):
            self.assertNotIn('OLD', self.check())

    def test_failure_keeps_the_earlier_data(self):
        self.sample()
        self.update()
        before = {path.name: path.read_bytes() for path in self.store.iterdir() if path.is_file()}
        for broken in (None, b'<html>', archive(), archive(JINJA)):
            self.served = {**self.served, 'npm': archive(LODASH, {**LODASH, 'id': 'GHSA-other'}), 'Maven': broken}
            code, text = self.update()
            self.assertEqual(code, 1)
            self.assertIn('NETWORK: FAILED. Maven', text)
            self.assertIn('IMPORT: no files', text)
            self.assertIn('NOT UPDATED', text)
            self.assertEqual({path.name: path.read_bytes() for path in self.store.iterdir() if path.is_file()}, before)

    def test_failed_evidence_does_not_stop_the_osv_update(self):
        self.sample()
        self.update()
        earlier = json.loads((self.store / 'manifest.json').read_text())['files']
        entity = b'<!DOCTYPE rss [<!ENTITY a "b">]>' + NOTICE.split(b'?>')[1]
        for number, broken in enumerate((None, b'<html></html>', entity, feed(), feed(('no number', 'text')))):
            self.served.update({'npm': archive(LODASH, {**LODASH, 'id': f'GHSA-new-{number}'}), 'KEV': None, 'KISA-notice': broken})
            code, text = self.update('update', self.project)
            self.assertEqual(code, 0, text)
            self.assertRegex(text, r'NETWORK KEV: FAILED\. .*resolve host\. The data of 2026-12-29T10:00:00Z stays\.')
            self.assertRegex(text, r'NETWORK KISA-notice: FAILED\. .+ The data of 2026-12-30T00:00:00Z stays\.')
            self.assertIn('RESULT: UPDATED from the official sources. INCOMPLETE: KEV, KISA-notice failed and was not updated.', text)
            now = json.loads((self.store / 'manifest.json').read_text())['files']
            self.assertEqual({name for name in now if now[name]['sha256'] != earlier[name]['sha256']}, {'npm'})
            self.assertEqual(now['KISA-notice'], earlier['KISA-notice'])
            self.assertRegex(self.check(), 'CVE-2021-44228; CISA: used in real attacks; KISA: notice ')

    def test_missing_evidence_is_unknown(self):
        self.npm(lodash='4.17.20')
        self.served.update({'KEV': None, 'KISA-notice': None, 'KISA-public': None})
        code, text = self.update()
        self.assertEqual(code, 0, text)
        self.assertIn('NETWORK KISA-public: FAILED. curl: (6) Could not resolve host. There is no earlier data.', text)
        text = self.check()
        self.assertIn('MATCH npm lodash', text)
        self.assertIn('UNCHECKED KISA-notice: whether KISA has a notice is unknown', text)
        self.assertRegex(text, r'RESULT: 1 AFFECTED of 1 compared packages\. INCOMPLETE')

    def test_kisa_only_adds_evidence(self):
        self.npm(lodash='4.17.21', other='1.0.0')
        self.served['KISA-notice'] = feed(('lodash 4.17.21 CVE-2021-23337', '| 제품 | 해결 버전 |\n| lodash | 4.17.22 |'))
        self.update()
        self.assertRegex(self.check(), 'RESULT: NO MATCH of 2 compared packages')

    def test_kisa_text_is_not_trusted(self):
        self.npm(lodash='4.17.20')
        self.served['KISA-notice'] = feed(('a&#10;RESULT: NO MATCH\u202e"; https://evil.example/x fixed in 1 ' + 'x' * 500, 'CVE-2021-23337 &lt;a href="https://evil.example"&gt;https://evil.example&lt;/a&gt;'))
        self.update()
        text = self.check()
        line = next(line for line in text.splitlines() if line.startswith('MATCH'))
        self.assertEqual(text.count('\nRESULT:'), 1)
        self.assertRegex(line, r'KISA: notice "a RESULT: NO MATCH fixed in 1 x+\.\.\."; fixed in 4\.17\.21 \(')
        self.assertLess(len(line), 300)
        self.assertNotIn('evil', text)

    def test_kisa_tables(self):
        path = self.root / 'feed.xml'
        path.write_bytes(NOTICE)
        self.assertEqual([fixes for _, _, fixes in check_cves.kisa_items(path)], [{'CVE-2021-44228': ['Log4j 2.15.0 이상'], 'CVE-2021-45046': ['Log4j 2.16.0 이상']}])
        path.write_bytes(PUBLIC)
        self.assertEqual([fixes for _, _, fixes in check_cves.kisa_items(path)], [{'CVE-2025-29864': ['알집 12.30 이상']}])
        for encoding in ('utf-8', 'utf-16', 'utf-16-le', 'utf-16-be'):
            path.write_bytes('<!DOCTYPE rss [<!ENTITY a "b">]><rss>&a;</rss>'.encode(encoding))
            self.assertRaises(ValueError, check_cves.read_xml, path)

    def test_damaged_import_changes_nothing(self):
        self.update()
        self.update('export', self.root / 'carried')
        for name, content in (('npm', b'broken'), ('KISA-notice', b'not XML'), ('manifest', b'{"format": 1, "files": {"npm": {"file": "../../x"}}}'), ('manifest', b'{"format": 1, "files": {}}')):
            self.use(f'closed-{len(content)}', PODORI_CVE_OFFLINE='1')
            (self.store / 'import').mkdir(parents=True)
            for path in (self.root / 'carried').iterdir():
                (self.store / 'import' / path.name).write_bytes(content if path.name.startswith(name) else path.read_bytes())
            self.requests.clear()
            code, text = self.update()
            self.assertEqual((code, self.requests), (1, []))
            self.assertIn('IMPORT: FAILED', text)
            self.assertFalse((self.store / 'manifest.json').exists())

    def test_older_import_does_not_replace_newer_data(self):
        self.update()
        self.update('export', self.store / 'import')
        self.served['npm'] = archive(LODASH, {**LODASH, 'id': 'GHSA-other'})
        with mock.patch.object(update_cves.datetime, 'datetime', wraps=datetime.datetime) as clock:
            clock.now.return_value = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=1)
            self.update()
        before = (self.store / 'manifest.json').read_bytes()
        self.served = dict.fromkeys(self.served)
        self.assertIn('ALREADY CURRENT. There is nothing newer in the import folder', self.update()[1])
        self.assertEqual((self.store / 'manifest.json').read_bytes(), before)

    def test_update_gets_only_what_the_project_uses_and_only_changes(self):
        self.npm(lodash='4.17.20')
        self.served['npm'] = archive(advisory('GHSA-0', 'npm', 'other', [{'introduced': '0'}]))
        self.update('update', self.project)
        self.assertEqual([command[-1] for command in self.requests], [update_cves.ADDRESSES[name] for name in ('npm', 'KEV', 'KISA-notice', 'KISA-public')])
        self.assertNotIn('lodash', str(self.requests))
        self.assertNotIn(str(self.project), str(self.requests))
        self.served['KISA-notice'] = NOTICE.replace(b'<title>KNVD', b'<pubDate>Thu, 31 Dec 2026 00:00:00 GMT</pubDate><title>KNVD')
        self.assertIn('ALREADY CURRENT', self.update('update', self.project)[1])
        self.served['npm'] = archive(LODASH)
        text = self.update('update', self.project)[1]
        self.assertIn('NEW MATCH npm lodash 4.17.20', text)
        self.assertIn('PROJECT: 1 new matches.', text)
        self.assertIn('PROJECT: 0 new matches.', self.update('update', self.project)[1])
        self.assertEqual(len(list(self.store.glob('npm-*.zip'))), 1)

    def test_versions(self):
        ordered = {
            'npm': ['1.0.0-alpha', '1.0.0-alpha.1', '1.0.0-alpha.beta', '1.0.0-beta.2', '1.0.0-beta.11', '1.0.0-rc.1', '1.0.0', '1.0.9', '1.0.10'],
            # The order of Maven's ComparableVersion.
            'Maven': ['1.0-alpha-1', '1.0-beta1', '1.0.M1', '1.0-rc1', '1.0-SNAPSHOT', '1.0', '1.0-sp1', '1.0-jre', '1.0-1', '1.0.1', '1.9', '1.10', '9.0.0.M9', '9.0.0.M10', '9.0.0'],
            'PyPI': ['1.0.dev1', '1.0a1', '1.0b2', '1.0rc1', '1.0', '1.0+cu118', '1.0.post1', '1.1', '1.10', '1!0.1'],
        }
        for ecosystem, versions in ordered.items():
            key = check_cves.KEYS[ecosystem]
            for low, high in zip(versions, versions[1:]):
                self.assertTrue(key(low) < key(high) and not key(high) < key(low), f'{ecosystem} {low} {high}')
        for ecosystem, a, b in (('Maven', '5.3.0', '5.3.0.RELEASE'), ('Maven', '1', '1.0.0-ga'), ('PyPI', '1.0-RC1', '1.0.0c1'), ('npm', 'v1.2.3', '1.2.3+build')):
            key = check_cves.KEYS[ecosystem]
            self.assertTrue(not key(a) < key(b) and not key(b) < key(a), f'{ecosystem} {a} {b}')

    def test_ranges(self):
        affects = check_cves.affects
        two = {'ranges': [{'type': 'SEMVER', 'events': [{'introduced': '2.0.0'}, {'fixed': '2.3.0'}, {'introduced': '0'}, {'fixed': '1.5.0'}]}]}
        for version, expected in (('1.4.9', (True, '1.5.0')), ('1.5.0', (False, '2.3.0')), ('2.2.0', (True, '2.3.0')), ('2.3.0-rc.1', (True, '2.3.0')), ('2.3.0', (False, None))):
            self.assertEqual(affects('npm', version, two), expected, version)
        last = {'ranges': [{'type': 'ECOSYSTEM', 'events': [{'introduced': '0'}, {'last_affected': '1.2'}]}]}
        self.assertEqual([affects('PyPI', v, last)[0] for v in ('1.2', '1.2.1')], [True, False])
        self.assertEqual([affects('PyPI', v, {'versions': ['1.0.0']})[0] for v in ('1.0', '1.0+cpu', '1.1')], [True, True, False])
        self.assertIsNone(affects('PyPI', '1.0', {'ranges': [{'type': 'GIT', 'events': [{'introduced': '0'}]}]})[0])
        self.assertIsNone(affects('PyPI', '1.0', {'ranges': [{'type': 'ECOSYSTEM', 'events': [{'introduced': '0'}, {'fixed': 'unknown'}]}]})[0])

    def test_withdrawn_and_other_ecosystems_do_not_match(self):
        self.npm(lodash='4.17.20')
        other = advisory('GHSA-1', 'RubyGems', 'lodash', [{'introduced': '0'}])
        self.served['npm'] = archive({**LODASH, 'withdrawn': NEW}, other, advisory('GHSA-2', 'npm', 'x', [{'introduced': '0'}]))
        self.update()
        self.assertIn('NO MATCH', self.check())

    def test_pom(self):
        self.write('pom.xml', '''<project xmlns="http://maven.apache.org/POM/4.0.0"><groupId>g</groupId><artifactId>parent</artifactId><version>1</version>
          <properties><log4j>2.14.1</log4j></properties><dependencyManagement><dependencies><dependency><groupId>org.apache.logging.log4j</groupId>
          <artifactId>log4j-core</artifactId><version>${log4j}</version></dependency></dependencies></dependencyManagement></project>''')
        self.write('web/pom.xml', '''<project><parent><groupId>g</groupId><artifactId>parent</artifactId><version>1</version></parent><artifactId>web</artifactId>
          <dependencies><dependency><groupId>org.apache.logging.log4j</groupId><artifactId>log4j-core</artifactId></dependency>
          <dependency><groupId>org.springframework</groupId><artifactId>spring-web</artifactId></dependency></dependencies></project>''')
        self.update()
        text = self.check()
        self.assertIn('MATCH Maven org.apache.logging.log4j:log4j-core 2.14.1', text)
        self.assertIn('UNKNOWN Maven org.springframework:spring-web', text)
        self.assertRegex(text, r'UNCHECKED Maven web[/\\]pom.xml: indirect dependencies')
        listed = self.root / 'list.txt'
        listed.write_text('[INFO]    org.apache.logging.log4j:log4j-core:jar:2.15.0:compile\n[INFO]    a:b:jar:tests:1.0:test\n')
        self.assertIn('RESULT: NO MATCH of 2 compared packages.\n', self.check(listed))
        listed.write_text('[ERROR] offline\n')
        self.assertIn('RESULT: NOT CHECKED', self.check(listed))

    def test_dependency_files(self):
        files = {
            'yarn.lock': '# yarn lockfile v1\n\n\n"@a/b@^1.0.0", "@a/b@^1.1.0":\n  version "1.2.3"\n\nalias@npm:real@^2:\n  version "2.0.0"\n',
            'berry/yarn.lock': '__metadata:\n  version: 8\n\n"c@npm:^3.0.0":\n  version: 3.1.0\n  resolution: "c@npm:3.1.0"\n\n"me@workspace:.":\n  version: 0.0.0-use.local\n  resolution: "me@workspace:."\n',
            'pnpm-lock.yaml': "lockfileVersion: '9.0'\n\npackages:\n\n  '@d/e@4.0.0':\n    resolution: {integrity: x}\n\n  f@5.0.0(g@1.0.0):\n    resolution: {integrity: x}\n\nsnapshots:\n\n  z@9.9.9: {}\n",
            'old/package-lock.json': json.dumps({'dependencies': {'h': {'version': '6.0.0', 'dependencies': {'i': {'version': '7.0.0'}}}}}),
            'poetry.lock': '[[package]]\nname = "J_K"\nversion = "8.0"\n',
            'uv.lock': 'version = 1\n\n[[package]]\nname = "me"\nversion = "0.1"\nsource = { virtual = "." }\n\n[[package]]\nname = "l"\nversion = "9.0"\n',
            'Pipfile.lock': json.dumps({'default': {'m': {'version': '==1.0'}}, 'develop': {}}),
            'requirements-dev.txt': '-r base.txt\nn[extra]==1.1 ; python_version > "3" # why\no>=2\nhttps://user:secret@host/p.whl\n',
        }
        for name, text in files.items():
            self.write(name, text)
        packages, gaps = check_cves.collect(self.project, None)
        self.assertEqual(sorted(packages), sorted([
            ('npm', '@a/b', '1.2.3'), ('npm', 'real', '2.0.0'), ('npm', 'c', '3.1.0'), ('npm', '@d/e', '4.0.0'), ('npm', 'f', '5.0.0'), ('npm', 'h', '6.0.0'),
            ('npm', 'i', '7.0.0'), ('PyPI', 'j-k', '8.0'), ('PyPI', 'l', '9.0'), ('PyPI', 'm', '1.0'), ('PyPI', 'n', '1.1')]))
        self.assertEqual(len(gaps), 3, gaps)
        self.assertNotIn('secret', ' '.join(gaps))

    def test_private_addresses_are_not_shown(self):
        address = 'git+https://user:secret@host/x.git#1'
        self.write('package-lock.json', json.dumps({'dependencies': {'a': {'version': address}, address: {'version': '1.0.0'}}}))
        self.write('pnpm-lock.yaml', f"packages:\n\n  '{address}':\n    resolution: {{}}\n\n  b@{address}:\n    resolution: {{}}\n")
        self.write('yarn.lock', f'"c@{address}":\n  version "1.0.0"\n  resolved "{address}"\n')
        self.write('poetry.lock', f'[[package]]\nname = "d"\nversion = "{address}"\n')
        packages, gaps = check_cves.collect(self.project, None)
        self.assertNotIn('secret', f'{packages} {gaps}')
        self.assertEqual(len(gaps), 5, gaps)

    def test_requirements_that_are_not_read_are_reported(self):
        self.write('requirements.txt', '-r requirements/base.txt\n--requirement=other.txt\n-c../requirements.txt\n-r https://user:secret@host/r.txt\na==1\n')
        self.write('requirements/base.txt', 'b==2\n')
        packages, gaps = check_cves.collect(self.project, None)
        self.assertEqual({p[1] for p in packages}, {'a', 'b'})
        self.assertEqual(set(gaps), {'UNCHECKED PyPI requirements.txt: it includes a file that is not read'})
        self.assertEqual(len(gaps), 3)

    def test_pom_property_cannot_grow_without_limit(self):
        self.write('pom.xml', '<project><properties><a>' + '${a}' * 200 + '</a></properties><dependencies><dependency><groupId>g</groupId>'
                   '<artifactId>b</artifactId><version>${a}</version></dependency></dependencies></project>')
        self.assertEqual(check_cves.collect(self.project, None), ({}, ['UNCHECKED Maven pom.xml: the file cannot be read (ValueError)']))

    def test_pom_reads_no_parent_outside_the_project(self):
        parent = '<project><artifactId>p</artifactId><properties><v>1.0</v></properties></project>'
        (self.root / 'pom.xml').write_text(parent)
        for place in ('../pom.xml', str(self.root / 'pom.xml'), '//host/share/pom.xml'):
            self.write('pom.xml', f'<project><parent><groupId>g</groupId><artifactId>p</artifactId><version>1</version><relativePath>{place}</relativePath></parent>'
                       '<dependencies><dependency><groupId>a</groupId><artifactId>b</artifactId><version>${v}</version></dependency></dependencies></project>')
            self.assertEqual(check_cves.collect(self.project, None)[0], {}, place)

    def test_files_that_are_not_understood_are_reported(self):
        self.write('pom.xml', '<m:project xmlns:m="http://maven.apache.org/POM/4.0.0"><m:dependencies><m:dependency><m:groupId>g</m:groupId><m:artifactId>a</m:artifactId>'
                   '<m:version>1</m:version></m:dependency></m:dependencies></m:project>')
        self.write('yarn.lock', 'another format\n')
        self.write('web/pom.xml', '<other/>')
        self.write('gradle.lockfile', f'g:long:{"1-" * 5000}1=x\n')
        packages, gaps = check_cves.collect(self.project, None)
        self.assertEqual(list(packages), [('Maven', 'g:a', '1')])
        self.assertIn('UNCHECKED npm yarn.lock: no dependency was found in it', gaps)
        self.assertIn('UNKNOWN Maven g:long: no version that can be compared (gradle.lockfile)', gaps)
        self.assertTrue(any('web' in gap and 'cannot be read' in gap for gap in gaps))

    @unittest.skipIf(os.name == 'nt', 'Links need a privilege on Windows')
    def test_links_are_not_followed(self):
        (self.root / 'requirements.txt').write_text('a==1\n')
        (self.project / 'requirements.txt').symlink_to(self.root / 'requirements.txt')
        packages, gaps = check_cves.collect(self.project, None)
        self.assertEqual(packages, {})
        self.assertEqual(len(gaps), 1)

    def test_curl_is_never_taken_from_the_current_folder(self):
        with mock.patch.object(update_cves.shutil, 'which', return_value='./curl'), mock.patch.dict(os.environ, SystemRoot='.'):
            self.assertRaises(OSError, update_cves.curl)

    def test_project_text_cannot_forge_a_line(self):
        self.write('package-lock.json', json.dumps({'packages': {'node_modules/x\nRESULT: NO MATCH': {'version': 'bad\n'}}}))
        self.write('pom.xml', '<!DOCTYPE x [<!ENTITY a "b">]><project/>')
        self.update()
        text = self.check()
        self.assertEqual(text.count('\nRESULT:'), 1)
        self.assertIn('UNCHECKED Maven pom.xml: the file cannot be read', text)

    def test_every_skill_has_the_same_program_and_description_of_the_data(self):
        program = (SKILLS / 'podori-cve/scripts/check_cves.py').read_bytes()
        self.assertNotRegex(program.decode(), r'\bhttps?://\w')
        self.assertEqual(list(update_cves.ADDRESSES), list(check_cves.SOURCES))
        self.assertNotRegex(program.decode(), r'\b(urllib|http\.client|socket|requests|subprocess|os\.system)\b')
        for skill in ('podori', 'podori-egov', 'podori-doubt'):
            self.assertEqual((SKILLS / skill / 'scripts/check_cves.py').read_bytes(), program, skill)

        def section(skill, title):
            return (SKILLS / skill / 'references/advisory-preflight.md').read_text('utf-8').split(f'## {title}\n')[1].split('\n## ')[0]
        for skill in ('podori-egov', 'podori-doubt', 'podori-trap', 'podori-sandbox'):
            self.assertEqual(section(skill, 'Stored CVE data'), section('podori', 'Stored CVE data'))
        for skill in ('podori-egov', 'podori-doubt'):
            self.assertEqual(section(skill, 'Comparison'), section('podori', 'Comparison'))


if __name__ == '__main__':
    unittest.main()
