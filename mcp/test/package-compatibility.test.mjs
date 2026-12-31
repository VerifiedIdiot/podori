import test from 'node:test';
import assert from 'node:assert/strict';
import { isUtf8 } from 'node:buffer';
import { cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { exceptions, flagged } from './directory-rules.mjs';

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
    const withoutCases = skills.filter(name => !/^skills\/podori-egov\/references\/versions\/[345]\.x\/cases\//.test(name));
    assert.equal(skills.length - withoutCases.length, 9);
    assert.deepEqual(names.filter(name => !skills.includes(`skills/${name}/SKILL.md`)), ['podori-sandbox']);
    assert.deepEqual(packed.toSorted(), ['.claude-plugin/marketplace.json', '.claude-plugin/plugin.json', '.claude-plugin/icon.png', 'LICENSE', 'README.md', ...withoutCases].sort());
    assert.deepEqual(run('unzip', ['-Z1', zip]).split('\n').filter(name => name && !name.endsWith('/')).sort(),
      ['.claude-plugin/marketplace.json', '.claude-plugin/plugin.json', 'LICENSE', 'README.md', ...skills, 'assets/icon.png', 'plugin.json', 'PRIVACY.md'].sort());
    for (const name of ['plugin.json', '.claude-plugin/plugin.json', 'PRIVACY.md', ...skills]) assert.equal(run('unzip', ['-p', zip, name]), git('show', `HEAD:${name}`));
    assert.equal(run('unzip', ['-p', zip, 'README.md']), git('show', 'HEAD:listing/README.md'));
    assert.equal(git('rev-parse', 'plugin:.claude-plugin/icon.png'), git('rev-parse', 'HEAD:assets/icon.png'));
    const manifest = JSON.parse(git('show', 'plugin:.claude-plugin/plugin.json'));
    assert.deepEqual(manifest, { ...JSON.parse(git('show', 'HEAD:.claude-plugin/plugin.json')), icon: './.claude-plugin/icon.png' });
    git('archive', '-o', join(root, 'plugin.tar'), 'plugin');
    mkdirSync(files);
    run('tar', ['-xf', join(root, 'plugin.tar'), '-C', files]);

    assert.deepEqual([...new Set(git('ls-tree', '-r', 'plugin').trim().split('\n').map(line => line.slice(0, 6)))], ['100644'], 'Only regular files without the executable bit');
    let size = 0;
    for (const name of packed) {
      assert.doesNotMatch(name, /(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini|__MACOSX|\.env)/i);
      const text = readFileSync(join(files, name), 'latin1');
      // The CVE programs are readable source, which the pre-submission checklist of the directory allows. Other files keep to documents, data, and images.
      assert.match(name, /^(([\w.-]+\/)*(LICENSE|[\w.-]+\.(md|txt|json|ya?ml|png|jpe?g|gif|webp|ico))|skills\/[\w-]+\/scripts\/(check|update)_cves\.py)$/, `Unexpected file type or path: ${name}`);
      assert.ok(text.length < 256 * 1024, `${name} is not under the 256 KiB limit of the directory`);
      if (name.endsWith('.py')) assert.equal(run('unzip', ['-p', zip, name]), readFileSync(join(files, name), 'utf8'), `${name} must be the same in both packages`);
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
      assert.doesNotMatch(text, /\bPRIVACY\.md\b(?!")/, `${name} names a file that is not in the package`);
      assert.doesNotMatch(text, /podori-sandbox/, `${name} mentions a skill that is not in the package`);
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
const accepted = {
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
  for (const [name, text] of Object.entries(accepted)) assert.deepEqual(flagged(name, text), [], `1.6.1 must pass: ${name}`);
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
    // The source of the CVE programs names the commands and dependency files that it really uses, so only the rules for addresses and downloads apply to it.
    const names = git('ls-tree', '-r', '-z', '--name-only', 'plugin').split('\0').filter(name => name && !name.endsWith('.png'));
    const forPrograms = ['install or download step', 'web address'];
    assert.deepEqual(names.flatMap(name => flagged(name, git('show', `plugin:${name}`)).filter(({ rule }) => !name.endsWith('.py') || forPrograms.includes(rule))), []);
    for (const { file, text, reason } of exceptions) assert.ok(reason && git('show', `plugin:${file}`).includes(text), `Exception that is not needed: ${file} ${text}`);
    assert.ok(flagged('skills/podori/scripts/check_cves.py', exceptions[0].text).some(({ rule }) => rule === 'web address'), 'An exception must hold for its file only');

    const main = git('show', 'HEAD:skills/podori/SKILL.md');
    for (const name of ['podori', 'podori-egov']) {
      const path = `skills/${name}/SKILL.md`, original = git('show', `HEAD:${path}`), packed = git('show', `plugin:${path}`);
      assert.equal(original.match(/^```sh$/gm).length, 3);
      assert.equal(spawnSync('unzip', ['-p', zip, path], { encoding: 'utf8' }).stdout, original, 'The ZIP must keep the shell blocks');
      assert.ok(packed.includes(git('show', 'HEAD:listing/anthropic/start.md')));
      assert.equal(packed.slice(packed.indexOf('\n2. Start one task clock')), original.slice(original.indexOf('\n2. Start one task clock')));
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
