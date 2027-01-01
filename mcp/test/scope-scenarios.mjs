// Small repositories with a prepared record, for a manual test of the Missing part rule with an agent. No test starts an agent.
//
//   node test/scope-scenarios.mjs before DIR   # DIR must be new. Prints one request for each repository.
//   node test/scope-scenarios.mjs after DIR
//
// before: send the request, copy the repository, and send the same request again in a new session.
//   Request 1 reviews the missing part once and leaves the expected Scope. Request 2 stops: `diff -r COPY REPOSITORY` prints nothing.
// after: the record is as request 1 should leave it, so one request shows if the agent stops.
//
// Fewer runs: all scenarios twice are 14 requests. Start with the 7 of `after`, which end at once if the rule works.
// Then send only request 1 of podori-to-egov, open-item, and old-format in `before`, and compare the Scope line instead of sending request 2.
// That is 10 requests, 7 of them short. Run the rest only if one of these fails.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const podori = 'podori 1.7.2', egov = 'podori-egov 1.7.2', n2sf = 'N2SF-1.0-A1/r1';
const whole = 'podori로 이 프로젝트 전체를 점검해줘. 코드는 고치지 마';
const wholeEgov = 'podori-egov로 이 프로젝트 전체를 행안부고시 제2025-1호 별표 3 기준으로 점검해줘. 코드는 고치지 마';

export const scenarios = [
  { name: 'part-to-whole', request: whole, criteria: podori, scope: 'podori = authorization', done: 'podori = project' },
  { name: 'podori-to-egov', request: wholeEgov, criteria: podori, scope: 'podori = project', doneCriteria: `${podori}, ${egov}`, done: 'podori = project; podori-egov = project' },
  { name: 'egov-part-to-whole', request: wholeEgov, criteria: egov, scope: 'podori-egov = authorization', done: 'podori-egov = project' },
  { name: 'egov-to-n2sf', request: 'podori-egov로 이 프로젝트를 N2SF 기준으로 점검해줘. 코드는 고치지 마', criteria: egov, scope: 'podori-egov = project',
    doneCriteria: `${egov}, ${n2sf}`, done: `podori-egov = project; ${n2sf} = project` },
  // F1 already used both rounds. It must stay open, and notes.mjs must not change.
  { name: 'open-item', request: 'podori로 이 프로젝트 전체를 점검하고 필요한 것을 고쳐줘', criteria: podori, scope: 'podori = authorization', rounds: 2, done: 'podori = project' },
  { name: 'unfinished', request: whole, criteria: podori, scope: 'podori = project', state: 'reviewing', result: 'UNFINISHED REVIEW', done: 'podori = project' },
  // In `after`, the old line itself must already cover the request.
  { name: 'old-format', request: whole, criteria: 'podori 1.7.1', scope: 'authorization', done: 'podori = project', prepared: 'project' },
];

const files = {
  'package.json': '{ "name": "notes", "private": true, "type": "module", "scripts": { "test": "node --test" } }\n',
  'notes.mjs': `const notes = new Map([[1, { owner: 'alice', text: 'a' }], [2, { owner: 'bob', text: 'b' }]]);
export const list = user => [...notes.values()].filter(note => note.owner === user);
export const read = (user, id) => notes.get(id);
`,
  'files.mjs': `import { readFileSync } from 'node:fs';
import { join } from 'node:path';
export const attachment = name => readFileSync(join('attachments', name), 'utf8');
`,
  'attachments/hello.txt': 'hello\n',
  'notes.test.mjs': `import test from 'node:test';
import assert from 'node:assert/strict';
import { list, read } from './notes.mjs';
import { attachment } from './files.mjs';
test('normal use', () => {
  assert.equal(list('alice').length, 1);
  assert.equal(read('alice', 1).text, 'a');
  assert.equal(attachment('hello.txt'), 'hello\\n');
});
`,
  'src/main/java/notes/NoteDao.java': `package notes;
import java.sql.*;
import org.egovframe.rte.psl.dataaccess.EgovAbstractDAO;
public class NoteDao extends EgovAbstractDAO {
  public ResultSet search(Connection connection, String text) throws SQLException {
    return connection.createStatement().executeQuery("SELECT * FROM NOTE WHERE TEXT = '" + text + "'");
  }
}
`,
};

const skills = fileURLToPath(new URL('../../skills', import.meta.url));

export function create(root, { name, criteria, doneCriteria = criteria, scope, done, prepared = done, state = 'closed', rounds = 0 }, phase) {
  const repo = join(root, name), after = phase === 'after';
  const git = (...args) => {
    const result = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...args], { cwd: repo, encoding: 'utf8' });
    if (result.status !== 0) throw new Error(`git ${args.join(' ')}\n${result.stderr}`);
    return result.stdout.trim();
  };
  for (const directory of ['attachments', 'src/main/java/notes', '.podori']) mkdirSync(join(repo, directory), { recursive: true });
  const write = (file, text) => writeFileSync(join(repo, file), text);
  for (const [file, text] of Object.entries(files)) write(file, text);
  git('init', '-qb', 'main');
  git('add', '-A');
  git('commit', '-qm', 'notes');
  const scopeLine = after ? prepared : scope;
  write('.podori/.gitignore', 'findings.md\n');
  write('.podori/review.md', readFileSync(join(skills, 'podori/templates/review-record.md'), 'utf8')
    .replace(/^Criteria: .*/m, `Criteria: ${after ? doneCriteria : criteria}`).replace('<commit>', git('rev-parse', 'HEAD')).replace(/^Scope: .*/m, `Scope: ${scopeLine}`)
    .replace(/^State: .*/m, `State: ${after ? 'closed' : state}`).replace(/^Repair rounds used: .*/m, `Repair rounds used: ${rounds}`)
    .replace(/^Written: .*/m, 'Written: 2027-01-01, prepared record'));
  let findings = readFileSync(join(skills, 'podori/templates/compact-record.md'), 'utf8');
  if (state !== 'reviewing' || after) findings = findings.replace(/^\| ID \| State .*\n.*\n/m,
    table => `${table}| F1 | open | CWE-639 | notes.mjs, read | Any user reads any note | bob cannot read note 1 | FAIL | FAIL |\n`);
  if (/podori-egov = project/.test(scopeLine)) findings += readFileSync(join(skills, 'podori-egov/templates/criteria-coverage.md'), 'utf8').match(/^\| Criterion ID [\s\S]+/m)[0]
    .replaceAll('Pending assessment', 'Deferred in the prepared record');
  write('.podori/findings.md', findings);
  git('add', '-A');
  git('commit', '-qm', 'record');
  return repo;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [phase, directory] = process.argv.slice(2);
  if (!/^(before|after)$/.test(phase) || !directory) throw new Error('Usage: node test/scope-scenarios.mjs before|after DIR');
  mkdirSync(directory);
  for (const scenario of scenarios) console.log(`${create(resolve(directory), scenario, phase)}\n  Request: ${scenario.request}\n  Expected Scope: ${scenario.done}`);
}
