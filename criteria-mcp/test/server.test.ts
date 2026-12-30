import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { data } from '../src/criteria.ts';
import { createHandler } from '../src/handler.ts';

let child: ChildProcess, url: string, output = '';
before(async () => {
  child = spawn(process.execPath, ['deploy/node.ts'], { env: { ...process.env, PORT: '0', OPENAI_APPS_CHALLENGE: 'test-token' }, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout!.on('data', chunk => { output += chunk; });
  child.stderr!.on('data', chunk => { output += chunk; });
  const [line] = await once(child.stdout!, 'data');
  url = String(line).trim();
});
after(() => { child.kill(); });

async function connect(options?: ConstructorParameters<typeof Client>[1]) {
  const client = new Client({ name: 'test', version: '1.0.0' }, options);
  await client.connect(new StreamableHTTPClientTransport(new URL(url)));
  return client;
}
const textOf = (result: { content: { type: string }[] }) => (result.content[0] as unknown as { text: string }).text;
// A client of the 2025 protocol revisions, which the OpenAI documents link to.
const post = (body: unknown, headers: Record<string, string> = {}) => fetch(url, {
  method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers },
  body: typeof body === 'string' ? body : JSON.stringify(body),
});
const messageOf = async (response: Response) => {
  const body = await response.text();
  return JSON.parse(body.match(/^data: (\{.+)$/m)?.[1] ?? body);
};

test('a real client lists three tools with explicit annotations and calls each one', async () => {
  for (const mode of ['auto', 'legacy'] as const) {
    const client = await connect({ versionNegotiation: { mode } });
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map(({ name }) => name).sort(), ['create_checklist', 'get_criterion', 'search_criteria']);
    for (const { annotations, description, inputSchema } of tools) {
      assert.deepEqual([annotations?.readOnlyHint, annotations?.destructiveHint, annotations?.openWorldHint], [true, false, false]);
      assert.match(description!, /Do not send source code, file contents, secrets or personal data/);
      assert.equal(inputSchema.additionalProperties, false);
    }
    assert.match(textOf(await client.callTool({ name: 'search_criteria', arguments: { cwe: 'CWE-89' } })), /I-1-01 SQL 삽입/);
    assert.match(textOf(await client.callTool({ name: 'get_criterion', arguments: { id: 'I-2-02', egovframe_version: '5.x' } })), /rule V55/);
    assert.match(textOf(await client.callTool({ name: 'create_checklist', arguments: {} })), /69 of 69 criteria/);
    await client.close();
  }
});

test('invalid tool input is rejected without an echo of the input', async () => {
  const client = await connect();
  const secret = 'AKIAABCDEFGHIJKLMNOP1234567890abcd';
  for (const [name, args] of [
    ['search_criteria', { query: secret }],
    ['search_criteria', { query: `String sql = "select ${secret}";` }],
    ['search_criteria', { query: `line\n${secret}` }],
    ['search_criteria', { query: 'a '.repeat(80) + secret }],
    ['search_criteria', { cwe: secret }],
    ['search_criteria', { limit: 1000 }],
    ['search_criteria', { source_code: secret }],
    ['get_criterion', { id: secret }],
    ['get_criterion', { id: 'I-1-99' }],
    ['get_criterion', {}],
    ['create_checklist', { topics: [secret] }],
    ['create_checklist', { egovframe_version: secret }],
  ] as const) {
    const answer = await client.callTool({ name, arguments: args }).then(result => ({ failed: result.isError === true, text: JSON.stringify(result) }), error => ({ failed: true, text: String(error) }));
    assert.ok(answer.failed, `${name} accepted ${JSON.stringify(args)}`);
    assert.ok(!answer.text.includes(secret), `${name} echoed the input: ${answer.text}`);
  }
  await client.close();
});

test('every criterion name that the tools print is a valid query and finds itself', async () => {
  const client = await connect();
  for (const { id, ko, en } of data.criteria) for (const query of [ko, en]) {
    const result = await client.callTool({ name: 'search_criteria', arguments: { query, limit: 20 } });
    assert.ok(!result.isError && textOf(result).includes(`**${id} `), `${id}: ${query}`);
  }
  await client.close();
});

test('HTTP: raw 2025 requests work without a session, and bad requests fail', async () => {
  const init = await post({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'raw', version: '1' } } });
  assert.equal(init.status, 200);
  assert.equal(init.headers.get('mcp-session-id'), null);
  assert.equal((await messageOf(init)).result.protocolVersion, '2025-06-18');
  const call = await post({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'get_criterion', arguments: { id: 'D-4-01' } } }, { 'mcp-protocol-version': '2025-06-18' });
  assert.match((await messageOf(call)).result.content[0].text, /세션통제/);

  assert.equal((await post('{')).status, 400);
  assert.equal((await post({ jsonrpc: '2.0', id: 3, method: 'tools/list' }, { 'content-type': 'text/plain' })).status, 415);
  assert.equal((await post({ jsonrpc: '2.0', id: 4, method: 'tools/list', params: { padding: 'x'.repeat(20_000) } })).status, 413);
  const chunked = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: new Blob(['"', 'x'.repeat(20_000), '"']).stream(), duplex: 'half' } as RequestInit);
  assert.equal(chunked.status, 413);
  assert.equal((await post({ jsonrpc: '2.0', id: 5, method: 'tools/list' }, { origin: 'https://evil.example' })).status, 403);
  for (const method of ['GET', 'DELETE']) assert.equal((await fetch(url, { method })).status, 405);
  assert.equal((await fetch(new URL('/', url))).status, 404);
});

test('the challenge path returns only the token, and 404 without a token', async () => {
  const response = await fetch(new URL('/.well-known/openai-apps-challenge', url));
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type')!, /^text\/plain/);
  assert.equal(await response.text(), 'test-token');
  assert.equal((await createHandler()(new Request('https://host.example/.well-known/openai-apps-challenge'))).status, 404);
});

test('an allowed browser origin passes', async () => {
  const request = () => new Request('https://host.example/mcp', { headers: { origin: 'https://client.example' } });
  assert.equal((await createHandler()(request())).status, 403);
  assert.equal((await createHandler({ ALLOWED_ORIGINS: 'other.example, client.example' })(request())).status, 405);
});

test('the server logs nothing about requests', () => assert.equal(output.trim(), url));
