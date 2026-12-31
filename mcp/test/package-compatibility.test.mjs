import test from 'node:test';
import assert from 'node:assert/strict';
import { isUtf8 } from 'node:buffer';
import { cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const names = ['podori', 'podori-egov', 'podori-doubt', 'podori-trap', 'podori-sandbox'];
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

test('PKG01: all five valid packages retain their documented runtime boundaries', () => {
  const result = fixture();
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('PKG02: all five packages reject absent licenses', () => {
  const accepted = [];
  for (const name of names) {
    const result = fixture(root => rmSync(join(root, 'skills', name, 'LICENSE')));
    if (result.status === 0) accepted.push(name);
    else assert.match(result.stdout, /LICENSE/);
  }
  assert.deepEqual(accepted, [], 'Packages accepted a missing license');
});

test('PKG03: all five packages reject shared MCP version drift', () => {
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

test('PKG04: all five packages reject missing references', () => {
  rejectsEach((root, skill) => {
    const file = join(skill, 'SKILL.md');
    writeFileSync(file, readFileSync(file, 'utf8') + '\n[Missing](references/absent.md)\n');
  }, /Missing packaged reference/);
});

test('PKG05: all five packages reject references outside the package', () => {
  rejectsEach((root, skill) => {
    writeFileSync(join(root, 'skills', 'outside.md'), 'Outside package');
    const file = join(skill, 'SKILL.md');
    writeFileSync(file, readFileSync(file, 'utf8') + '\n[Outside](../outside.md)\n');
  }, /packaged reference leaves/);
});

test('PKG06: all five packages reject symlink reference escapes', () => {
  rejectsEach((root, skill) => {
    writeFileSync(join(root, 'outside.md'), 'Outside package');
    symlinkSync(join(root, 'outside.md'), join(skill, 'references', 'escape.md'));
    const file = join(skill, 'SKILL.md');
    writeFileSync(file, readFileSync(file, 'utf8') + '\n[Outside](references/escape.md)\n');
  }, /packaged reference leaves/);
});

test('PKG07: all five packages require SKILL.md and matching names', () => {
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
    assert.deepEqual(names.filter(name => !skills.includes(`skills/${name}/SKILL.md`)), ['podori-sandbox']);
    assert.deepEqual(packed.toSorted(), ['.claude-plugin/marketplace.json', '.claude-plugin/plugin.json', '.claude-plugin/icon.png', 'LICENSE', 'PRIVACY.md', 'README.md', ...skills].sort());
    assert.deepEqual(run('unzip', ['-Z1', zip]).split('\n').filter(name => name && !name.endsWith('/')).sort(),
      [...packed.filter(name => name !== '.claude-plugin/icon.png'), 'assets/icon.png', 'plugin.json'].sort());
    for (const name of ['plugin.json', '.claude-plugin/plugin.json']) assert.equal(run('unzip', ['-p', zip, name]), git('show', `HEAD:${name}`));
    assert.equal(git('rev-parse', 'plugin:.claude-plugin/icon.png'), git('rev-parse', 'HEAD:assets/icon.png'));
    const manifest = JSON.parse(git('show', 'plugin:.claude-plugin/plugin.json'));
    assert.deepEqual(manifest, { ...JSON.parse(git('show', 'HEAD:.claude-plugin/plugin.json')), icon: './.claude-plugin/icon.png' });
    git('archive', '-o', join(root, 'plugin.tar'), 'plugin');
    mkdirSync(files);
    run('tar', ['-xf', join(root, 'plugin.tar'), '-C', files]);
    assert.equal(git('show', 'plugin:README.md'), git('show', 'HEAD:listing/README.md'));

    assert.deepEqual([...new Set(git('ls-tree', '-r', 'plugin').trim().split('\n').map(line => line.slice(0, 6)))], ['100644'], 'Only regular files without the executable bit');
    let size = 0;
    for (const name of packed) {
      assert.doesNotMatch(name, /(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini|__MACOSX|\.env)/i);
      const text = readFileSync(join(files, name), 'latin1');
      // File rules of the Anthropic plugin directory for organizations that are not Verified.
      assert.match(name, /^([\w.-]+\/)*(LICENSE|[\w.-]+\.(md|txt|json|ya?ml|png|jpe?g|gif|webp|ico))$/, `File type or path that the directory refuses: ${name}`);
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
