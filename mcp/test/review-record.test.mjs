import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const skill = name => resolve('..', 'skills', name);
const reference = readFileSync(join(skill('podori'), 'references/review-record.md'), 'utf8');
// Run the documented command itself, so the document and this test cannot drift apart.
const [, command] = reference.match(/^```sh\n([\s\S]+?)^```$/m);

function repository(run) {
  const root = mkdtempSync(join(tmpdir(), 'podori-record-')), repo = join(root, 'repo');
  const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' };
  const at = cwd => {
    const sh = (script, extra) => spawnSync('sh', ['-c', script], { cwd, env: { ...env, ...extra }, encoding: 'utf8' });
    const git = (...args) => {
      const result = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'protocol.file.allow=always', ...args], { cwd, env, encoding: 'utf8' });
      assert.equal(result.status, 0, `git ${args.join(' ')}\n${result.stderr}`);
      return result.stdout.trim();
    };
    const write = (file, text) => writeFileSync(join(cwd, file), text);
    const read = file => readFileSync(join(cwd, file), 'utf8');
    const lines = extra => {
      const result = sh(command, extra), output = result.stdout.trimEnd().split('\n');
      assert.equal(output.pop(), 'Comparison finished', result.stdout + result.stderr);
      return output;
    };
    const changed = extra => lines(extra).map(line => line.replace(/^\S+ /, ''));
    const record = () => {
      const printed = lines(), files = printed.map(line => line.replace(/^\S+ /, ''));
      const kept = read('.podori/review.md').trimEnd().split('\n').filter(line => !files.includes(line.replace(/^(\w{40,64}|deleted) /, '')));
      write('.podori/review.md', [...kept, ...printed, ''].join('\n'));
      assert.deepEqual(changed(), []);
    };
    const commit = () => { git('add', '-A'); git('commit', '-qm', 'change'); };
    return { cwd, sh, git, write, read, changed, record, commit };
  };
  try {
    mkdirSync(repo);
    const project = at(repo);
    project.git('init', '-qb', 'main');
    for (const file of ['auth.js', 'other.js', 'gone.js', '게시판 목록.js']) project.write(file, `vulnerable ${file}\n`);
    project.commit();
    mkdirSync(join(repo, '.podori'));
    const template = readFileSync(join(skill('podori'), 'templates/review-record.md'), 'utf8');
    project.write('.podori/review.md', template.replace('<commit>', project.git('rev-parse', 'HEAD')));
    project.write('.podori/.gitignore', 'findings.md\n');
    project.write('.podori/findings.md', 'secret\n');
    run(project, at, root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('RR01: the documented comparison lists exactly the content that is not reviewed', () => {
  repository(({ cwd, git, write, read, changed, record, commit, sh }, at, root) => {
    assert.deepEqual(changed(), [], 'first record');
    git('switch', '-qc', 'fix');
    write('auth.js', 'fixed\n');
    assert.deepEqual(changed(), ['auth.js'], 'own fix before its record');
    record();
    commit();
    assert.deepEqual(changed(), [], 'own fix after commit');
    assert.ok(!git('ls-files').includes('findings.md'), 'findings.md must stay out of commits');
    git('worktree', 'add', '-q', '--detach', join(root, 'second'));
    assert.deepEqual(at(join(root, 'second')).changed(), [], 'another worktree with the committed record');

    git('switch', '-q', 'main');
    git('merge', '-q', '--squash', 'fix');
    commit();
    git('branch', '-qD', 'fix');
    assert.deepEqual(changed(), [], 'squash merge and deleted branch');

    write('other.js', 'teammate\n');
    write('new.js', 'untracked\n');
    assert.deepEqual(changed(), ['new.js', 'other.js'], 'uncommitted teammate change');
    commit();
    assert.deepEqual(changed(), ['new.js', 'other.js'], 'teammate change on the default branch');
    mkdirSync(join(cwd, 'src'));
    assert.match(at(join(cwd, 'src')).sh(command).stdout, /other\.js/, 'subdirectory');
    record();

    const single = read('.podori/review.md');
    write('other.js', 'other branch\n');
    write('.podori/review.md', `${single}${git('hash-object', 'other.js')} other.js\n`);
    assert.deepEqual(changed(), [], 'merged record with the lines of both branches');
    write('other.js', 'merge result\n');
    assert.deepEqual(changed(), ['other.js'], 'new content after the merge');
    write('other.js', 'teammate\n');
    write('.podori/review.md', single);

    write('auth.js', 'vulnerable auth.js\n');
    assert.deepEqual(changed(), ['auth.js'], 'reverted fix equals the base again');
    write('auth.js', 'fixed \n');
    assert.deepEqual(changed(), ['auth.js'], 'whitespace change');
    write('auth.js', 'fixed\n');

    write('게시판 목록.js', 'changed\n');
    rmSync(join(cwd, 'gone.js'));
    assert.deepEqual(changed(), ['gone.js', '게시판 목록.js'], 'deletion, Korean and spaces');
    record();
    write('gone.js', 'vulnerable gone.js\n');
    assert.deepEqual(changed(), ['gone.js'], 'restored file');
    rmSync(join(cwd, 'gone.js'));

    write('.podori/review.md', read('.podori/review.md').replaceAll('\n', '\r\n'));
    assert.deepEqual(changed(), [], 'CRLF record');

    symlinkSync('auth.js', join(cwd, 'link.js'));
    git('init', '-q', join(root, 'library'));
    const library = at(join(root, 'library'));
    library.write('lib.js', 'one\n');
    library.commit();
    git('submodule', '--quiet', 'add', join(root, 'library'), 'library');
    record();
    rmSync(join(cwd, 'link.js'));
    symlinkSync('other.js', join(cwd, 'link.js'));
    at(join(cwd, 'library')).write('lib.js', 'two\n');
    at(join(cwd, 'library')).commit();
    write('.podori/hidden.js', 'code\n');
    assert.deepEqual(changed(), ['.podori/hidden.js', 'library', 'link.js'], 'symlink, submodule and code beside the record');
    record();
    commit();

    write('.podori/review.md', read('.podori/review.md').replace(/^Base: .*/m, `Base: ${git('rev-parse', 'HEAD')}`).replace(/## Reviewed content[\s\S]*/, '## Reviewed content\n'));
    commit();
    assert.deepEqual(changed(), [], 'advanced base');
    write('auth.js', 'vulnerable auth.js\n');
    assert.deepEqual(changed(), ['auth.js'], 'reverted fix after the base advanced');

    git('show', 'HEAD:.podori/review.md');
    write('../target.md', read('.podori/review.md'));
    write('.podori/review.md', read('.podori/review.md') + `${git('hash-object', 'auth.js')} auth.js\n`);
    assert.deepEqual(changed(), [], 'record of the branch');
    assert.deepEqual(changed({ R: join(root, 'target.md') }), ['auth.js'], 'record of the target branch');
    assert.equal(sh('git status --porcelain --ignored').stdout.includes('!! .podori/findings.md'), true);
  });
});

test('RR02: the documented comparison never reports a missing base as reviewed', () => {
  repository(({ write, read, sh, git }) => {
    const record = read('.podori/review.md');
    for (const base of ['0'.repeat(39) + '1', '', '<commit>', git('rev-parse', 'HEAD:auth.js')]) {
      write('.podori/review.md', record.replace(/^Base: .*/m, `Base: ${base}`));
      const result = sh(command);
      assert.notEqual(result.status, 0);
      assert.equal(result.stdout, 'Base commit not found\n');
    }
    rmSync(join(git('rev-parse', '--show-toplevel'), '.podori/review.md'));
    assert.doesNotMatch(sh(command).stdout, /Comparison finished/);
  });
});

test('RR03: both skills carry the same review record, its template and the narrow trigger', () => {
  for (const name of ['podori', 'podori-egov']) {
    const text = file => readFileSync(join(skill(name), file), 'utf8');
    assert.equal(text('references/review-record.md'), reference, `${name} must use the same record rules`);
    assert.match(text('templates/review-record.md'), new RegExp(`^Criteria: ${name} <version>$`, 'm'));
    assert.match(text('SKILL.md'), /^1\. Follow the \[review record\]\(references\/review-record\.md\)\./m);
    const description = text('SKILL.md').match(/^description: (.+)$/m)[1];
    assert.ok(description.length <= 1024);
    assert.match(description, /Do not use for podori's own fixes, .*\.podori\/review\.md\.$/);
  }
  assert.ok(!existsSync('../skills/podori/scripts'), 'The loop must end without a script file');
});
