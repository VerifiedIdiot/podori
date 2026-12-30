import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { checklist, get, search } from '../src/criteria.ts';

const run = (command: string, args: string[], cwd: string) => spawnSync(command, args, { cwd, encoding: 'utf8', maxBuffer: 2 ** 26 });

test('only the OpenAI package has the MCP server, and it needs a real server URL', () => {
  const root = mkdtempSync(join(tmpdir(), 'podori-openai-'));
  try {
    const ok = (command: string, ...args: string[]) => {
      const result = run(command, args, root);
      assert.equal(result.status, 0, result.stderr);
      return result.stdout;
    };
    ok('git', 'clone', '-q', resolve('..'), 'repo');
    const script = join(root, 'repo/scripts/package-skills.sh');
    for (const url of ['', 'nonsense', 'http://podori.workers.dev/mcp', 'https://podori.workers.dev', 'https://podori.workers.dev/mcp?x=1', 'https://localhost/mcp',
      'https://127.0.0.1/mcp', 'https://example.com/mcp', 'https://mcp.example.com/mcp', 'https://podori.invalid/mcp', 'https://<HOST>/mcp']) {
      const result = run(script, ['--openai', url, join(root, 'bad.zip')], root);
      assert.notEqual(result.status, 0, `Accepted ${url}`);
      assert.ok(!existsSync(join(root, 'bad.zip')), `Wrote a ZIP for ${url}`);
    }
    assert.notEqual(run(script, ['--openai'], root).status, 0);
    // A syntactically valid URL that the test never contacts.
    const url = 'https://podori-package-test.workers.dev/mcp';
    assert.notEqual(run(script, ['--openai', url, 'openai.zip', 'plugin'], root).status, 0, 'The branch must not get the MCP server');

    ok(script, 'skills.zip');
    ok(script, '--openai', url, 'openai.zip');
    const files = (zip: string) => ok('unzip', '-Z1', zip).split('\n').filter(name => name && !name.endsWith('/')).sort();
    assert.deepEqual(files('openai.zip'), [...files('skills.zip'), 'mcp.json'].sort());
    ok('unzip', '-q', 'skills.zip', '-d', 'skills');
    ok('unzip', '-q', 'openai.zip', '-d', 'openai');
    const changed = files('skills.zip').filter(name => !readFileSync(join(root, 'skills', name)).equals(readFileSync(join(root, 'openai', name))));
    assert.deepEqual(changed, ['plugin.json']);

    const json = (name: string) => JSON.parse(readFileSync(join(root, 'openai', name), 'utf8'));
    assert.deepEqual(json('mcp.json').mcpServers, { 'podori-criteria': { type: 'streamable-http', url, extensions: { 'com.openai': { auth: { type: 'none' } } } } });
    const { interface: listing, review, publication } = json('plugin.json').extensions['com.openai'];
    for (const key of ['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL']) assert.match(listing[key], /^https:\/\//);
    assert.ok(listing.longDescription.length <= 4000 && publication.translations['ko-KR'].description.length <= 4000);
    assert.ok(publication.release_notes);
    assert.equal(review.test_cases.positive.length, 5);
    assert.equal(review.test_cases.negative.length, 3);
    for (const { description, prompt, tools_triggered, expected_behavior } of review.test_cases.positive) {
      assert.ok(description && prompt && expected_behavior);
      assert.match(tools_triggered, /^(search_criteria|get_criterion|create_checklist)$/);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('the tools return what the review cases promise', () => {
  const symptom = search({ query: '다른 사용자의 게시글이 수정되는 문제', limit: 8 });
  assert.match(symptom, /I-2-02 부적절한 인가/);
  assert.match(symptom, /D-2-04 중요자원 접근통제/);
  assert.match(search({ cwe: 'CWE-89', limit: 8 }), /^2 matched/);
  const csrf = get('I-1-11', '3.x')!;
  assert.match(csrf, /page 188[^]*rule X01/);
  assert.doesNotMatch(csrf, /V51/);
  const list = checklist({ stage: 'implementation', topics: ['database', 'files', 'authorization'], programming_languages: ['java'], egovframe_version: '5.x' });
  for (const id of ['I-1-01', 'I-1-06', 'I-2-02']) assert.match(list, new RegExp(`^\\| ${id} `, 'm'));
  const rules = search({ egovframe_version: '4.x', limit: 20 });
  for (const part of ['I-1-08', 'I-1-11', 'X01', 'X02', 'X03', 'X04']) assert.ok(rules.includes(part), part);
});
