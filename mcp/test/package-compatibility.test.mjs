import test from 'node:test';
import assert from 'node:assert/strict';
import { isUtf8 } from 'node:buffer';
import { cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { flagged } from './directory-rules.mjs';

const names = ['podori', 'podori-egov', 'podori-doubt', 'podori-trap', 'podori-cve', 'podori-sandbox'];
const source = resolve('..', 'skills');
const checker = resolve('test/compatibility.test.mjs');

function fixture(change) {
  const root = mkdtempSync(join(tmpdir(), 'podori-packages-'));
  try {
    const cwd = join(root, 'mcp');
    mkdirSync(cwd);
    cpSync('package.json', join(cwd, 'package.json'));
    cpSync(source, join(root, 'skills'), { recursive: true });
    for (const path of ['.claude-plugin', 'assets', 'plugin.json', 'gemini-extension.json']) cpSync(resolve('..', path), join(root, path), { recursive: true });
    change?.(root);
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    return spawnSync(process.execPath, ['--test', '--test-concurrency=1', '--test-reporter=tap', checker],
      { cwd, env, encoding: 'utf8', timeout: 10000 });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('PKG01: all six valid packages retain their documented runtime boundaries', () => {
  const result = fixture();
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('PKG02: all six packages reject absent licenses', () => {
  const accepted = [];
  for (const name of names) {
    const result = fixture(root => rmSync(join(root, 'skills', name, 'LICENSE')));
    if (result.status === 0) accepted.push(name);
    else assert.match(result.stdout, /LICENSE/);
  }
  assert.deepEqual(accepted, [], 'Packages accepted a missing license');
});

test('PKG03: all six packages reject shared MCP version drift', () => {
  const accepted = [];
  for (const name of names) {
    const result = fixture(root => {
      const file = join(root, 'skills', name, 'SKILL.md');
      writeFileSync(file, readFileSync(file, 'utf8').replace(/version: "[^"]+"/, 'version: "999.0.0"'));
    });
    if (result.status === 0) accepted.push(name);
    else assert.match(result.stdout, /version/);
  }
  assert.deepEqual(accepted, [], 'Packages accepted version drift');
});

function rejectsEach(change, diagnostic) {
  const accepted = [];
  for (const name of names) {
    const result = fixture(root => change(root, join(root, 'skills', name)));
    if (result.status === 0) accepted.push(name);
    else assert.match(result.stdout, diagnostic);
  }
  assert.deepEqual(accepted, [], 'Invalid package was accepted');
}

test('PKG04: all six packages reject missing references', () => {
  rejectsEach((root, skill) => {
    const file = join(skill, 'SKILL.md');
    writeFileSync(file, readFileSync(file, 'utf8') + '\n[Missing](references/absent.md)\n');
  }, /Missing packaged reference/);
});

test('PKG05: all six packages reject references outside the package', () => {
  rejectsEach((root, skill) => {
    writeFileSync(join(root, 'skills', 'outside.md'), 'Outside package');
    const file = join(skill, 'SKILL.md');
    writeFileSync(file, readFileSync(file, 'utf8') + '\n[Outside](../outside.md)\n');
  }, /packaged reference leaves/);
});

test('PKG06: all six packages reject symlink reference escapes', () => {
  rejectsEach((root, skill) => {
    writeFileSync(join(root, 'outside.md'), 'Outside package');
    mkdirSync(join(skill, 'references'), { recursive: true });
    symlinkSync(join(root, 'outside.md'), join(skill, 'references', 'escape.md'));
    const file = join(skill, 'SKILL.md');
    writeFileSync(file, readFileSync(file, 'utf8') + '\n[Outside](references/escape.md)\n');
  }, /packaged reference leaves/);
});

test('PKG07: all six packages require SKILL.md and matching names', () => {
  rejectsEach((root, skill) => rmSync(join(skill, 'SKILL.md')), /SKILL.md/);
  rejectsEach((root, skill) => {
    const file = join(skill, 'SKILL.md');
    writeFileSync(file, readFileSync(file, 'utf8').replace(/^name: .+$/m, 'name: wrong-package'));
  }, /name:/);
});

test('PKG08: client adapters reject drift from plugin.json and a bundled MCP server', () => {
  const edit = (file, change) => root => {
    const path = join(root, file), manifest = JSON.parse(readFileSync(path, 'utf8'));
    change(manifest);
    writeFileSync(path, JSON.stringify(manifest));
  };
  const drift = manifest => { manifest.version = '999.0.0'; };
  const cases = [
    [edit('plugin.json', drift), /Plugin version must match MCP/],
    [edit('.claude-plugin/plugin.json', drift), /\.claude-plugin\/plugin\.json version must match plugin\.json/],
    [edit('.claude-plugin/plugin.json', manifest => { manifest.supportUrl = 'https://example.com'; }), /supportUrl must match plugin\.json/],
    [edit('gemini-extension.json', drift), /gemini-extension\.json version must match plugin\.json/],
    [edit('gemini-extension.json', manifest => { manifest.mcpServers = {}; }), /Unexpected key in gemini-extension\.json: mcpServers/],
    [edit('.claude-plugin/marketplace.json', manifest => { manifest.plugins[0].mcpServers = {}; }), /Unexpected marketplace entry/],
    [root => writeFileSync(join(root, '.mcp.json'), '{}'), /must not contain \.mcp\.json/],
  ];
  for (const [change, diagnostic] of cases) {
    const result = fixture(change);
    assert.notEqual(result.status, 0);
    assert.match(result.stdout, diagnostic);
  }
});

test('PKG09: the OpenAI ZIP and the Anthropic branch hold their manifests, license, README and complete skills', () => {
  const root = mkdtempSync(join(tmpdir(), 'podori-zip-'));
  const run = (command, args, options = {}) => {
    const result = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 2 ** 26, ...options });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  try {
    const repo = join(root, 'repo'), zip = join(root, 'podori.zip'), files = join(root, 'files');
    run('git', ['clone', '-q', resolve('..'), repo]);
    const git = (...args) => run('git', args, { cwd: repo });
    const identity = { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' };
    const build = () => run(join(repo, 'scripts/package-skills.sh'), [zip, 'plugin'], { cwd: root, env: { ...process.env, ...identity } });
    build();
    const first = readFileSync(zip), commit = git('rev-parse', 'plugin');
    build();
    assert.ok(first.equals(readFileSync(zip)), 'The ZIP must be reproducible');
    assert.equal(git('rev-parse', 'plugin'), commit, 'An unchanged package must not add a commit');

    const list = (...args) => git('ls-tree', '-r', '-z', '--name-only', ...args).split('\0').filter(Boolean);
    const skills = list('HEAD', 'skills').filter(name => !name.startsWith('skills/podori-sandbox/')), packed = list('plugin');
    const documents = skills.filter(name => !/^skills\/podori-egov\/references\/versions\/[345]\.x\/cases\/|^skills\/podori-cve\/|\.py$/.test(name));
    assert.equal(skills.length - documents.length, 16, 'Nine case files, four files of podori-cve, and three comparison programs');
    assert.deepEqual(names.filter(name => !skills.includes(`skills/${name}/SKILL.md`)), ['podori-sandbox']);
    assert.deepEqual(packed.toSorted(), ['.claude-plugin/marketplace.json', '.claude-plugin/plugin.json', '.claude-plugin/icon.png', 'LICENSE', 'README.md', ...documents].sort());
    assert.deepEqual(run('unzip', ['-Z1', zip]).split('\n').filter(name => name && !name.endsWith('/')).sort(),
      ['.claude-plugin/marketplace.json', '.claude-plugin/plugin.json', 'LICENSE', 'README.md', ...skills, 'assets/icon.png', 'plugin.json', 'PRIVACY.md'].sort());
    for (const name of ['plugin.json', '.claude-plugin/plugin.json', 'PRIVACY.md', ...skills]) assert.equal(run('unzip', ['-p', zip, name]), git('show', `HEAD:${name}`));
    assert.equal(run('unzip', ['-p', zip, 'README.md']), git('show', 'HEAD:listing/README.md'));
    assert.equal(git('rev-parse', 'plugin:.claude-plugin/icon.png'), git('rev-parse', 'HEAD:assets/icon.png'));
    const manifest = JSON.parse(git('show', 'plugin:.claude-plugin/plugin.json'));
    const { name, version, license } = JSON.parse(git('show', 'HEAD:.claude-plugin/plugin.json'));
    // The description of the published 1.5.4.
    const description = 'Security skills for AI coding agents: eGovFrame and MOIS Notice 2025-1 criteria, app code review, tested fixes, and decoys for your own app.';
    assert.equal(name, 'podori');
    assert.deepEqual(manifest, { name, version, description, author: { name: 'VerifiedIdiot' }, license, icon: './.claude-plugin/icon.png' });
    assert.deepEqual(JSON.parse(git('show', 'plugin:.claude-plugin/marketplace.json')).plugins, [{ name, source: './', description }]);
    assert.equal(git('show', 'plugin:README.md'), git('show', 'HEAD:listing/anthropic/README.md'));
    // The front matter of the skills in the published 1.5.4, without the version.
    const scope = 'Use for a requested security review or vulnerability fix, or when a change affects authentication, authorization, input handling, secrets, external requests, dependencies, or security configuration';
    const recorded = "Do not use for podori's own fixes, formatting-only changes, or content already recorded in .podori/review.md.";
    for (const [skill, text] of Object.entries({
      podori: `${scope}. ${recorded}`,
      'podori-egov': `${scope} in an eGovFrame project. Apply version-specific security rules and code cases. ${recorded}`,
      'podori-doubt': 'Use when dependencies or images need trust checks. Inspect package and container image provenance through read-only checks.',
      'podori-trap': 'Use when the user explicitly requests web app traps. Create isolated decoys with server-verified detection. Require separate production approval.',
    })) assert.equal(git('show', `plugin:skills/${skill}/SKILL.md`).split('\n---\n')[0].replace(/^ {2}version: .+\n/m, ''),
      `---\nname: ${skill}\ndescription: ${text}\nlicense: MIT\nmetadata:\n  author: VerifiedIdiot\n  platforms: "linux, macos, windows"`, `${skill} differs from 1.5.4`);
    // The package keeps every criterion, control, and version rule of main.
    const ids = (ref, file, id) => [...new Set(git('show', `${ref}:skills/podori-egov/references/${file}`).split('\n').filter(line => line.startsWith('|')).join('\n').match(id))];
    for (const [file, id, count] of [['government-design.md', /D-\d-\d\d/g, 20], ['government-implementation.md', /I-\d-\d\d/g, 49], ['n2sf-controls.md', /N2SF-[A-Z]{2}-M?\d+(?:\(\d+\))?/g, 274],
      ['versions/5.x/rules.md', /V5\d/g, 5], ['versions/xml-security.md', /X\d\d/g, 4]]) {
      assert.equal(ids('HEAD', file, id).length, count, file);
      assert.deepEqual(ids('plugin', file, id), ids('HEAD', file, id), file);
    }
    git('archive', '-o', join(root, 'plugin.tar'), 'plugin');
    mkdirSync(files);
    run('tar', ['-xf', join(root, 'plugin.tar'), '-C', files]);

    assert.deepEqual([...new Set(git('ls-tree', '-r', 'plugin').trim().split('\n').map(line => line.slice(0, 6)))], ['100644'], 'Only regular files without the executable bit');
    let size = 0;
    for (const name of packed) {
      assert.doesNotMatch(name, /(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini|__MACOSX|\.env)/i);
      const text = readFileSync(join(files, name), 'latin1');
      // Only a verified organization may submit other kinds of files. The directory refused 1.7.0 for its .py files.
      assert.match(name, /^([\w.-]+\/)*(LICENSE|[\w.-]+\.(md|txt|json|ya?ml|png|jpe?g|gif|webp|ico))$/, `Unexpected file type or path: ${name}`);
      assert.ok(text.length < 256 * 1024, `${name} is not under the 256 KiB limit of the directory`);
      assert.doesNotMatch(name, /(^|\/)(CLAUDE\.md|AGENTS\.md|requirements[^/]*\.txt|CMakeLists\.txt|package(-lock)?\.json|(docker-)?compose[^/]*\.ya?ml|pnpm-[^/]*\.yaml)$/i, `File name that the directory refuses: ${name}`);
      if (!/\.(png|jpe?g|gif|webp|ico)$/.test(name)) {
        size += text.length;
        assert.ok(isUtf8(Buffer.from(text, 'latin1')) && !text.includes('\0'), `${name} must be UTF-8 text`);
        assert.doesNotMatch(text, /^#!/, `${name} must not start with #!`);
        // The directory refuses the icon if anything but the manifest's icon field names an image.
        assert.doesNotMatch(name === '.claude-plugin/plugin.json' ? text.replace(`"icon": "${manifest.icon}"`, '') : text,
          /\.(png|jpe?g|gif|webp|ico|svg|avif|bmp|woff2?|ttf|otf)\b|\bassets\/icon\b/i, `${name} names an image or font`);
      }
      if (/\.json$/.test(name)) assert.doesNotMatch(text, /"(hooks|env|permissions|command)"\s*:/, `${name} has a key that the directory refuses`);
      assert.doesNotMatch(text, /-----BEGIN [A-Z ]*PRIVATE KEY|\b(AKIA|ASIA)[0-9A-Z]{16}\b|\bgh[pousr]_\w{36}|\bgithub_pat_\w{20}|\bsk-[\w-]{20}|\bxox[abpr]-|\bAIza[\w-]{35}|\beyJ[\w-]+\.eyJ/, `Credential-like string in ${name}`);
      // The directory refused 1.7.2 (eb731ae) for "Names a new web address". Its only address was author.url, so that this field was the cause is a guess.
      assert.doesNotMatch(text, /\bhttps?:|\bwww\.|\bmailto:/i, `${name} has a web address`);
      assert.doesNotMatch(text, /\bPRIVACY\.md\b(?!")/, `${name} names a file that is not in the package`);
      assert.doesNotMatch(text, /podori-sandbox|podori-cve|_cves\b|\.podori\/cve|PODORI_CVE|stored CVE data/i, `${name} mentions a skill, program or data that is not in the package`);
      if (/\.md$/.test(name)) for (const [, target] of text.matchAll(/\]\(([^)#:]+)(#[^)]*)?\)/g))
        assert.ok(existsSync(join(files, name, '..', target)), `Broken link in ${name}: ${target}`);
      // The directory also refuses a file that a document names in a shell or interpreter command.
      if (/\.md$/.test(name)) for (const [code] of text.matchAll(/^ *```[\s\S]*?^ *```|`[^`\n]+`/gm)) {
        const file = packed.map(path => path.split('/').at(-1)).find(file => code.replace(/^ *```.*/, '').split(/[^\w.-]+/).includes(file));
        assert.ok(!file || !/(^|[\s`|;&(/])(ba|da|z|k)?sh\b|\b(source|eval|exec|node|deno|bun|python[\d.]*|perl|ruby|php|java|awk|sed)\s|(^|[\s`;&])\.\s/m.test(code.replace(/^ *```.*/, '')), `${name} passes ${file} to a shell or interpreter: ${code}`);
      }
    }
    assert.ok(size <= 500 * 1024, `Files other than images hold ${size} bytes, over 500 KiB`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// Text from 1.5.2 in the files that the directory named when it refused that version.
const refused = {
  'skills/podori-doubt/references/artifact-inspection.md': '| Python | Build backends, `setup.py`, `.pth`, import hooks, entrypoints, and native modules |\nPin approved kubeconfig, context, namespace, endpoint, and selectors for every cluster query.\n',
  'PRIVACY.md': '- If you download dependencies during installation, services such as the npm registry process your connection data.\n',
  'skills/podori-egov/references/versions.md': 'Do not install dependencies or fetch source links to complete this procedure.\n',
  'skills/podori-egov/references/versions/3.x/cases/csrf/README.en.md': '```sh\nJDK="${JAVA_HOME:?Set JAVA_HOME}/bin"\n"$JDK/javac" --release 17 -d . CsrfConfigTest.java\n```\n',
  'skills/podori-egov/references/versions/3.x/cases/csrf/README.md': '이미 설치한 JDK 17 이상을 `JAVA_HOME`으로 지정합니다.\n',
};

// The same for 1.5.3.
const versions = 'skills/podori-egov/references/versions', english = 'Use a JDK 17 or later that is already on the host.\n', korean = '호스트에 이미 있는 JDK 17 이상을 사용합니다.\n';
const refusedAgain = {
  [`${versions}.md`]: "1. Record each module's resolved runtime, common-component, Spring, Spring Security, Servlet, JDK, and container versions separately.\n",
  [`${versions}/3.x/cases/csrf/README.en.md`]: english,
  [`${versions}/3.x/cases/csrf/README.md`]: korean,
  [`${versions}/4.x/cases/csrf/README.en.md`]: english,
  [`${versions}/4.x/cases/csrf/README.md`]: korean,
};

// The same for 1.6.0, an update, which the directory refused for web addresses.
const preflight = '- CVE record format: https://www.cve.org/AllResources/CveServices\n';
const refusedUpdate = {
  'PRIVACY.md': '문의는 [GitHub Issues](https://github.com/VerifiedIdiot/podori/issues)로 받습니다.\n',
  'skills/podori-doubt/references/advisory-preflight.md': preflight,
  'skills/podori-doubt/references/artifact-inspection.md': '- [OCI image manifests](https://github.com/opencontainers/image-spec/blob/main/manifest.md)\n',
  'skills/podori-egov/references/advisory-preflight.md': preflight,
  'skills/podori-egov/references/common.md': '- [KISA Software Development Security Guide](https://www.kisa.or.kr/2060204/form?page=1&postSeq=5), revision 2021.11, attachment dated 2021.12.29.\n',
};

// The same for 1.6.1, and text from files before the last of them in the list, which the directory did not name.
const caseSources = 'Sources: `context-security.xml` and `EgovSecurityConfigBeanDefinitionParser.java`.\n', caseSourcesKorean = '출처: `context-security.xml`과 `EgovSecurityConfigBeanDefinitionParser.java`.\n';
const refusedCases = {
  [`${versions}/3.x/cases/csrf/README.en.md`]: caseSources,
  [`${versions}/3.x/cases/csrf/README.md`]: caseSourcesKorean,
  [`${versions}/3.x/cases/csrf/code.md`]: 'The complete files are in `skills/podori-egov/references/versions/3.x/cases/csrf/code.md` in the podori GitHub repository.\n',
  [`${versions}/4.x/cases/csrf/README.en.md`]: 'The parser rejects DTDs and external entities. It does not fetch XSD URLs.\n',
  [`${versions}/4.x/cases/csrf/README.md`]: caseSourcesKorean,
};

// The same for 1.6.2, in the five files that the directory named.
const refusedRules = {
  [`${versions}/5.x/rules.md`]: ['Trace the effective `egov-security-config.properties`.\n', '- MVC aspect: `egov-com-loginaop.xml`\n', 'For `@RequireAdmin`, verify the aspect.\n', 'The common configuration sets `csrf=true`.\n'],
  '.claude-plugin/plugin.json': ['  "homepage": "https://github.com/VerifiedIdiot/podori",\n', '    "url": "https://github.com/VerifiedIdiot"\n'],
  'README.md': ['[Support](https://github.com/VerifiedIdiot/podori/issues)\n'],
  'skills/podori-egov/README.en.md': ['```text\nCheck this project against N2SF with podori-egov.\n```\n'],
  'skills/podori-egov/README.md': ['```text\n/podori-egov\n```\n'],
};

// Text from files of 1.6.2 that the directory did not name.
const accepted = {
  'skills/podori/references/advisory-preflight.md': 'Use the same approved local advisory snapshot on connected and isolated hosts.\n- CISA KEV catalog: CISA, Known Exploited Vulnerabilities Catalog\n',
  [`${versions}/4.x/rules.md`]: 'The common configuration uses `egov-security-4.0.0.xsd` and `spring-security.xsd`.\n- Common security configuration: eGovFramework `egovframe-common-components`, commit `33edbb547e47f3d69bbc415d3f31fd1cba3f44f8`, `context-security.xml`\n',
  'skills/podori-doubt/SKILL.md': '3. Read [completion](references/report-completion.md) for the initial contract and incremental worklist.\n',
  'skills/podori-egov/references/government-baseline.md': 'Design references use section `3.3.category.item`.\n',
  [`${versions}.md`]: "1. Record each module's resolved runtime, common-component, Spring, Spring Security, Servlet, Java, and container versions separately.\n",
  [`${versions}/3.x/rules.md`]: 'The runtime security module has the group ID `egovframework.rte` and version `3.10.0`. It declares `javax.servlet-api:3.1.0`.\n- Runtime security POM: eGovFramework `egovframe-runtime`, commit `a4b35d692ab1289d3f28b82afa43ed12a29497cb`, `pom.xml`\n',
};

test('PKG10: the Anthropic package has no command text that its directory refuses, and the ZIP keeps the shell blocks', () => {
  for (const [name, text] of Object.entries(refused)) assert.notDeepEqual(flagged(name, text), [], `1.5.2 must fail: ${name}`);
  for (const [name, text] of Object.entries(refusedAgain)) assert.notDeepEqual(flagged(name, text), [], `1.5.3 must fail: ${name}`);
  for (const [name, text] of Object.entries(refusedUpdate)) assert.ok(flagged(name, text).some(({ rule }) => rule === 'web address'), `1.6.0 must fail: ${name}`);
  for (const [name, text] of Object.entries(refusedCases)) assert.notDeepEqual(flagged(name, text), [], `1.6.1 must fail: ${name}`);
  for (const [name, texts] of Object.entries(refusedRules)) for (const text of texts) assert.notDeepEqual(flagged(name, text), [], `1.6.2 must fail: ${name} ${text}`);
  for (const [name, text] of Object.entries(accepted)) assert.deepEqual(flagged(name, text), [], `1.6.2 must pass: ${name}`);
  for (const text of ['npm', '$TOKEN', '.mcp.json', 'SessionStart', 'CLAUDE.md', '--allowedTools', '${user_config.name}', '&#39;', 'window.top', 'saved.id()', 'EgovArticleController.java:625', '[a](b c.md)'])
    assert.notDeepEqual(flagged('README.md', `Text ${text} here.`), [], `An example of the directory must fail: ${text}`);

  const root = mkdtempSync(join(tmpdir(), 'podori-text-')), repo = join(root, 'repo'), zip = join(root, 'podori.zip');
  const git = (...args) => {
    const result = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: repo, encoding: 'utf8', maxBuffer: 2 ** 26 });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  const identity = { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' };
  const build = () => spawnSync(join(repo, 'scripts/package-skills.sh'), [zip, 'plugin'], { cwd: root, encoding: 'utf8', env: { ...process.env, ...identity } });
  try {
    assert.equal(spawnSync('git', ['clone', '-q', resolve('..'), repo]).status, 0);
    const built = build();
    assert.equal(built.status, 0, built.stderr);
    const names = git('ls-tree', '-r', '-z', '--name-only', 'plugin').split('\0').filter(name => name && !name.endsWith('.png'));
    const texts = new Map(names.map(name => [name, git('show', `plugin:${name}`)]));
    assert.deepEqual([...texts].flatMap(([name, text]) => flagged(name, text)), []);
    for (const [name, part] of [['versions/3.x/rules.md', 'from the `targetNamespace` of the XSD'], ['versions/4.x/rules.md', 'from the `targetNamespace` of the XSD'],
      ['versions/3.x/rules.md', '\n## Code case: CSRF configuration\n'], ['versions/4.x/rules.md', '\n## Code case: CSRF configuration\n'],
      ['versions/5.x/rules.md', '\n## Code case: owner-only update\n'], ['versions.md', 'Each profile describes a code case in words'], ['n2sf-controls.md', 'two Korean control names']])
      assert.ok(texts.get(`skills/podori-egov/references/${name}`).includes(part), name);
    assert.doesNotMatch(git('show', 'plugin:README.md'), /\]\(/, 'The README has no link');

    const main = git('show', 'HEAD:skills/podori/SKILL.md');
    for (const name of ['podori', 'podori-egov']) {
      const path = `skills/${name}/SKILL.md`, original = git('show', `HEAD:${path}`), packed = git('show', `plugin:${path}`);
      assert.equal(original.match(/^```sh$/gm).length, 3);
      assert.equal(spawnSync('unzip', ['-p', zip, path], { encoding: 'utf8' }).stdout, original, 'The ZIP must keep the shell blocks');
      assert.ok(packed.includes(git('show', 'HEAD:listing/anthropic/start.md')));
      assert.match(packed, /^ {3}\*\*Missing part\.\*\*/m, 'The written procedure points to this rule');
      // Only the lines about advisories differ, because the package has no CVE data.
      const rest = text => text.slice(text.indexOf('\n2. Start one task clock')).split('\n').filter(line => !/advisor|stored CVE data/i.test(line));
      assert.deepEqual(rest(packed), rest(original));
      for (const file of [path, `skills/${name}/references/review-record.md`])
        assert.doesNotMatch(git('show', `plugin:${file}`), /\b(Start|Repair|Close)\*{0,2} block|this block/, `${file} names a block that is not there`);
    }

    // If a text to replace is missing, the build must stop and leave the branch as it was.
    const before = git('rev-parse', 'plugin');
    for (const [path, text] of [['skills/podori/SKILL.md', main.replace('1. Before anything else, run', '1. First, run')],
      ['skills/podori-egov/references/versions/5.x/rules.md', 'other\n']]) {
      writeFileSync(join(repo, path), text);
      git('commit', '-qam', 'change');
      const { status, stderr } = build();
      assert.notEqual(status, 0, path);
      assert.ok(stderr.includes(`${path}: found 0 times`), stderr);
      assert.equal(git('rev-parse', 'plugin'), before);
      git('reset', '-q', '--hard', 'HEAD~');
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
