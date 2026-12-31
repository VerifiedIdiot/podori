import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const skill = name => resolve('..', 'skills', name);
const reference = readFileSync(join(skill('podori'), 'references/review-record.md'), 'utf8');
// Run the documented blocks themselves, so the document and this test cannot drift apart.
const main = readFileSync(join(skill('podori'), 'SKILL.md'), 'utf8');
const blocks = text => [...text.matchAll(/^```sh\n(\( [\s\S]+?\n\)\n)```$/gm)].map(([, code]) => code);
const [startBlock, repairBlock, closeBlock] = blocks(main);
// Some models double a backslash when they copy a block, and the comparison then gives a wrong result.
for (const code of blocks(main)) assert.doesNotMatch(code, /\\/, 'A block must not contain a backslash');
// Agents run the blocks in the user's shell. CI has no zsh.
const shells = ['bash', 'dash', 'zsh'].filter(shell => spawnSync(shell, ['-c', ':']).status === 0);

function repository(run) {
  for (const shell of shells) repositoryIn(shell, run);
}

function repositoryIn(shell, run) {
  const root = mkdtempSync(join(tmpdir(), 'podori-record-')), repo = join(root, 'repo');
  const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' };
  const at = cwd => {
    const sh = (script, extra) => spawnSync(shell, ['-c', script], { cwd, env: { ...env, ...extra }, encoding: 'utf8' });
    const git = (...args) => {
      const result = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'protocol.file.allow=always', ...args], { cwd, env, encoding: 'utf8' });
      assert.equal(result.status, 0, `git ${args.join(' ')}\n${result.stderr}`);
      return result.stdout.trim();
    };
    const write = (file, text) => writeFileSync(join(cwd, file), text);
    const read = file => readFileSync(join(cwd, file), 'utf8');
    const execute = (code, extra) => {
      const result = sh(code, extra);
      return { ...result, result: result.stdout.match(/^RESULT: (.+)$/m)?.[1] };
    };
    const start = extra => execute(startBlock, extra), repair = () => execute(repairBlock);
    const close = (...files) => execute(closeBlock.replace('FILE...', files.map(file => `'${file}'`).join(' ')));
    const changed = extra => {
      const { stdout, stderr, result, status } = start(extra), files = stdout.split('\nRESULT: ')[0].split('\n');
      assert.equal(status, 0, stdout + stderr);
      if (result === 'NO CHANGED FILE') return [];
      assert.equal(result, 'CHANGED FILES', stdout + stderr);
      return files.map(line => line.replace(/^\S+ /, ''));
    };
    const record = () => {
      const { result, stdout } = close(...changed());
      assert.equal(result, 'NO CHANGED FILE', stdout);
      assert.deepEqual(changed(), []);
    };
    const set = (state, rounds) => write('.podori/review.md', read('.podori/review.md')
      .replace(/^State:.*/m, `State: ${state}`).replace(/^Repair rounds used:.*/m, `Repair rounds used: ${rounds}`));
    const commit = () => { git('add', '-A'); git('commit', '-qm', 'change'); };
    return { cwd, sh, git, write, read, execute, start, repair, close, set, changed, record, commit };
  };
  try {
    mkdirSync(repo);
    const project = at(repo);
    project.git('init', '-qb', 'main');
    for (const file of ['auth.js', 'other.js', 'gone.js', '게시판 목록.js']) project.write(file, `vulnerable ${file}\n`);
    project.commit();
    mkdirSync(join(repo, '.podori'));
    const template = readFileSync(join(skill('podori'), 'templates/review-record.md'), 'utf8');
    project.write('.podori/review.md', template.replace('<commit>', project.git('rev-parse', 'HEAD')).replace('State: reviewing', 'State: closed'));
    project.write('.podori/.gitignore', 'findings.md\n');
    project.write('.podori/findings.md', '| F1 | open | secret |\n');
    run(project, at, root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('RR01: the start block lists exactly the content that is not reviewed', () => {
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
    assert.match(at(join(cwd, 'src')).start().stdout, /other\.js/, 'subdirectory');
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

test('RR02: the start block never reports content as reviewed when it did not compare', () => {
  repository(({ cwd, write, read, execute, start, repair, close, git }, at, root) => {
    const record = read('.podori/review.md');
    for (const base of ['0'.repeat(39) + '1', '', '<commit>', git('rev-parse', 'HEAD:auth.js')]) {
      write('.podori/review.md', record.replace(/^Base: .*/m, `Base: ${base}`));
      for (const run of [start, repair, () => close('auth.js')]) {
        const before = read('.podori/review.md'), { status, result } = run();
        assert.notEqual(status, 0);
        assert.equal(result, 'BASE COMMIT NOT FOUND');
        assert.equal(read('.podori/review.md'), before);
      }
    }
    write('.podori/review.md', record);
    write('auth.js', 'changed\n');
    for (const part of ['LC_ALL=C sort -u', 'while IFS= read -r f; do h=$(hash "$f") || exit 1; echo "$h $f"; done', 'echo "$seen" | cut']) {
      assert.ok(startBlock.includes(part));
      assert.notEqual(execute(startBlock.replace(part, 'no-such-command')).result, 'NO CHANGED FILE', `a wrong copy of: ${part}`);
    }
    mkdirSync(join(root, 'plain/.podori'), { recursive: true });
    const plain = at(join(root, 'plain'));
    assert.equal(plain.start().result, 'NO RECORD', 'no Git repository and no record');
    plain.write('.podori/review.md', record);
    assert.equal(plain.start().result, 'COMPARISON FAILED');
    assert.notEqual(plain.start().status, 0);
    rmSync(join(cwd, '.podori/review.md'));
    const { result, stdout } = start();
    assert.equal(result, 'NO RECORD');
    assert.match(stdout, /Do a first review .* also when the worktree is clean/);
  });
});

test('RR04: a resumed review continues, and only a code change uses up a repair round', () => {
  repository(({ cwd, write, read, start, repair, close, set, changed }) => {
    const rounds = () => read('.podori/review.md').match(/^State: .*\nRepair rounds used: .*/m)[0].replace(/\nRepair rounds used:/, '');
    set('reviewing', 0);
    assert.equal(start().result, 'UNFINISHED REVIEW');
    assert.equal(rounds(), 'State: reviewing 0');

    assert.equal(repair().result, 'REPAIR ROUND 1 OF 2 STARTED');
    for (let i = 0; i < 2; i++) {
      assert.equal(start().result, 'UNFINISHED REPAIR');
      assert.equal(repair().result, 'REPAIR ROUND 1 OF 2 STARTED', 'starting again without a code change');
    }
    assert.equal(rounds(), 'State: repairing 1');

    write('auth.js', 'first try\n');
    assert.equal(repair().result, 'REPAIR ROUND 2 OF 2 STARTED');
    assert.equal(repair().result, 'REPAIR ROUND 2 OF 2 STARTED', 'the second round continues too');
    write('auth.js', 'second try\n');
    assert.equal(start().result, 'UNFINISHED REPAIR');
    for (let i = 0; i < 2; i++) {
      const { result, stdout } = repair();
      assert.equal(result, 'NO REPAIR ROUND LEFT', 'no third round');
      assert.doesNotMatch(stdout, /you may edit/);
    }
    assert.match(start().stdout, /^\| F1 \| open \| secret \|$/m, 'the open items are shown');
    assert.equal(rounds(), 'State: repairing 2');

    const closed = close('auth.js', '.podori/review.md', '.podori/findings.md', '.podori/.gitignore');
    assert.equal(closed.result, 'NO CHANGED FILE');
    assert.match(closed.stdout, /^\| F1 \| open \|/m);
    assert.equal(rounds(), 'State: closed 2');
    assert.doesNotMatch(read('.podori/review.md'), /^\w+ \.podori|^Round start/m);
    write('.podori/findings.md', '| F1 | fixed | open redirect |\n');
    assert.doesNotMatch(close().stdout, /F1/);
    write('other.js', 'not reviewed\n');
    assert.equal(close().result, 'CHANGED FILES', 'close names a file that it does not cover');
    assert.deepEqual(changed(), ['other.js']);

    assert.equal(repair().result, 'REPAIR ROUND 1 OF 2 STARTED', 'a new change review has its own rounds');
    rmSync(join(cwd, '.podori/findings.md'));
    assert.equal(start().result, 'UNFINISHED REPAIR WITHOUT ITS LIST');

    if (process.getuid() === 0) return; // root ignores file modes
    set('closed', 0);
    chmodSync(join(cwd, '.podori/review.md'), 0o444);
    assert.equal(repair().result, 'RECORD NOT WRITABLE');
    assert.notEqual(repair().status, 0);
  });
});

test('RR05: the start block changes no file', () => {
  repository(({ cwd, write, read, start, set }) => {
    const check = expected => {
      const before = read('.podori/review.md'), { result } = start();
      assert.equal(result, expected);
      assert.equal(read('.podori/review.md'), before);
    };
    check('NO CHANGED FILE');
    write('auth.js', 'changed\n');
    check('CHANGED FILES');
    set('reviewing', 0);
    check('UNFINISHED REVIEW');
    set('repairing', 1);
    check('UNFINISHED REPAIR');
    rmSync(join(cwd, '.podori/review.md'));
    assert.equal(start().result, 'NO RECORD');
    assert.ok(!existsSync(join(cwd, '.podori/review.md')));
  });
});

test('RR03: both skills carry the same start block, review record, its template and the narrow trigger', () => {
  for (const name of ['podori', 'podori-egov']) {
    const text = file => readFileSync(join(skill(name), file), 'utf8');
    assert.equal(text('references/review-record.md'), reference, `${name} must use the same record rules`);
    assert.match(text('templates/review-record.md'), new RegExp(`^Criteria: ${name} <version>$`, 'm'));
    // The first top-level step holds the blocks and their rules.
    const step = body => body.match(/^1\. Before anything else[\s\S]+?(?=^2\. )/m)[0];
    assert.equal(step(text('SKILL.md')), step(main), `${name} must use the same start step`);
    assert.equal(blocks(main).length, 3);
    for (const [, result] of main.matchAll(/echo ["']RESULT: ([A-Z ]+[A-Z])/g)) assert.ok(step(main).includes(`| \`${result}`), `No meaning for ${result}`);
    const description = text('SKILL.md').match(/^description: (.+)$/m)[1];
    assert.ok(description.length <= 1024);
    assert.match(description, /Do not use for podori's own fixes, .*\.podori\/review\.md\.$/);
  }
  assert.deepEqual(readdirSync('../skills/podori/scripts').filter(name => name !== '__pycache__'), ['check_cves.py'], 'The loop must end without a script file');
});

test('RR06: the shell blocks continue a record that follows the written procedure of the Anthropic package', () => {
  const written = readFileSync('../listing/anthropic/start.md', 'utf8');
  for (const [, result] of main.matchAll(/echo ["']RESULT: ([A-Z ]+[A-Z])/g)) assert.ok(written.includes(`\`${result}`), `The written procedure lacks ${result}`);
  const blob = text => createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0${text}`).digest('hex');
  repository(({ cwd, write, read, start, repair, set }) => {
    write('auth.js', 'fixed\n');
    write('게시판 목록.js', 'changed\n');
    write('Z.js', 'untracked\n');
    rmSync(join(cwd, 'gone.js'));
    symlinkSync('auth.js', join(cwd, 'link.js'));
    // Calculated here from the text of the procedure, not with the code of the blocks.
    const lines = [`${blob('untracked\n')} Z.js`, `${blob('fixed\n')} auth.js`, 'deleted gone.js', `${blob('auth.js\n')} link.js`, `${blob('changed\n')} 게시판 목록.js`].join('\n') + '\n';
    set('repairing', `1\nRound start: ${blob(lines)}`);
    const record = read('.podori/review.md');
    assert.equal(repair().result, 'REPAIR ROUND 1 OF 2 STARTED');
    assert.equal(read('.podori/review.md'), record, 'the same round continues');
    write('.podori/review.md', record.replace(/^Round start: .*\n/m, '').replace('State: repairing', 'State: closed') + lines);
    assert.equal(start().result, 'NO CHANGED FILE');
  });
});

test('RR07: a failed Git command gives COMPARISON FAILED in all three blocks and changes no record', () => {
  repository(({ cwd, git, write, read, execute, start, repair, close }) => {
    const fails = (run, reason) => {
      const before = read('.podori/review.md'), { result, status, stdout } = run();
      assert.equal(result, 'COMPARISON FAILED', `${reason}\n${stdout}`);
      assert.notEqual(status, 0, reason);
      assert.equal(read('.podori/review.md'), before, reason);
    };
    for (const [block, command, reason] of [[startBlock, 'ls-files -o', 'git ls-files fails'], [repairBlock, 'hash-object --stdin)', 'the hash of the round fails']]) {
      const broken = block.replace(command, command.replace(' -', ' --no-such-option -'));
      assert.notEqual(broken, block);
      fails(() => execute(broken), reason);
    }

    // A required filter that fails makes git hash-object fail, also for root.
    git('config', 'filter.broken.clean', 'false');
    git('config', 'filter.broken.required', 'true');
    write('.git/info/attributes', 'new.js filter=broken\n');
    write('new.js', 'untracked\n');
    for (const run of [start, repair, () => close('new.js')]) fails(run, 'git hash-object fails for a listed file');
    rmSync(join(cwd, 'new.js'));
    write('.git/info/attributes', 'ignored.js filter=broken\n');
    write('.git/info/exclude', 'ignored.js\n');
    write('ignored.js', 'not listed\n');
    assert.equal(start().result, 'NO CHANGED FILE');
    fails(() => close('ignored.js'), 'git hash-object fails for a file that only Close names');

    // The base commit exists, but its tree does not. git cat-file finds the commit, and git diff fails.
    write('auth.js', 'changed\n');
    git('commit', '-qam', 'change');
    const tree = git('rev-parse', 'HEAD~^{tree}');
    rmSync(join(cwd, '.git/objects', tree.slice(0, 2), tree.slice(2)));
    for (const run of [start, repair, () => close('auth.js')]) fails(run, 'git diff fails');
  });
});
