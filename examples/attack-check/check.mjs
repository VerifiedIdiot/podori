// Start the app on loopback, send normal and attack requests, and print one JSON line.
// The approved command is the same before and after the fix, so this reports what happened, not pass or fail.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { setTimeout as pause } from 'node:timers/promises';

// Exit codes. Any other code, such as 1 from a crash or 137 from a kill, is not a result.
const EXIT = { 'not-reproduced': 0, reproduced: 10, unverified: 20 };
const START_MS = 10_000, REQUEST_MS = 5_000;

// Change these for your app. `normal` is true if permitted use works. `attack` names a result only
// from data that proves it. Everything else, such as a 404 or 500, returns undefined and stays unverified.
const items = {
  authorization: {
    async normal(send) {
      const alice = await send('alice', 'GET', '/notes/1');
      // Bob reads the attacked note, so a refusal for alice is not a missing note.
      const bob = await send('bob', 'GET', '/notes/2');
      return alice.status === 200 && alice.body.text === 'note of alice' && bob.status === 200 && bob.body.text === 'note of bob';
    },
    async attack(send) {
      const { status, body } = await send('alice', 'GET', '/notes/2');
      if (status === 200 && body.text === 'note of bob') return 'reproduced';
      if (status === 403 && !JSON.stringify(body).includes('note of bob')) return 'not-reproduced';
    },
  },
  'input-validation': {
    async normal(send) {
      const saved = await send('alice', 'POST', '/cart', { quantity: 2 });
      return saved.status === 200 && (await send('alice', 'GET', '/cart')).body.quantity === 2;
    },
    async attack(send) {
      const { status } = await send('alice', 'POST', '/cart', { quantity: -1 });
      const { body } = await send('alice', 'GET', '/cart');
      if (status === 200 && body.quantity === -1) return 'reproduced';
      if (status === 400 && body.quantity === 2) return 'not-reproduced';
    },
  },
};

async function freePort() {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise(resolve => server.close(resolve));
  return port;
}

const origin = `http://127.0.0.1:${await freePort()}`;
const app = spawn(process.execPath, ['app.mjs'], { cwd: import.meta.dirname,
  env: { ...process.env, PORT: new URL(origin).port }, stdio: ['ignore', 'pipe', 'pipe'] });
let appLog = '';
for (const stream of [app.stdout, app.stderr]) stream.on('data', chunk => { appLog = (appLog + chunk).slice(-500); });
const running = () => app.exitCode === null && app.signalCode === null;

async function started() {
  for (const end = Date.now() + START_MS; Date.now() < end && running(); await pause(50)) {
    try {
      await fetch(origin, { redirect: 'manual', signal: AbortSignal.timeout(1000) });
      return running();
    } catch { /* The app does not listen yet. */ }
  }
  return false;
}

async function check({ normal, attack }) {
  const requests = [];
  const unverified = reason => ({ result: 'unverified', reason, requests });
  const send = async (user, method, path, body) => {
    const entry = { user, method, path, body };
    requests.push(entry);
    const response = await fetch(origin + path, { method, redirect: 'manual', signal: AbortSignal.timeout(REQUEST_MS),
      headers: { authorization: `Bearer synthetic-${user}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const text = await response.text();
    // Only the last 8 KiB of output return from the sandbox.
    Object.assign(entry, { status: response.status, response: text.slice(0, 120) });
    return { status: response.status, body: JSON.parse(text) };
  };
  try {
    if (!await normal(send)) return unverified('normal-request-failed');
    const result = await attack(send);
    if (!result) return unverified('unexpected-response');
    if (!await normal(send)) return unverified('normal-request-failed-after-attack');
    return { result, requests };
  } catch { return unverified('request-failed'); }
}

const results = {};
try {
  const ready = await started();
  for (const [id, item] of Object.entries(items))
    results[id] = ready ? await check(item) : { result: 'unverified', reason: 'app-not-started', requests: [] };
} finally { app.kill('SIGKILL'); }

const all = Object.values(results).map(item => item.result);
process.exitCode = EXIT[['unverified', 'reproduced'].find(result => all.includes(result)) ?? 'not-reproduced'];
// The hash shows that both runs used the same requests and the same criteria.
const checkHash = createHash('sha256').update(readFileSync(import.meta.filename)).digest('hex');
console.log(JSON.stringify({ checkHash, results, ...(all.includes('unverified') && { appLog }) }));
