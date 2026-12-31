import { mkdtempSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { canRead, validQuantity } from './rules.mjs';

// Synthetic users and data. The database file is in /tmp, the only writable path of the sandbox.
const users = { 'Bearer synthetic-alice': 'alice', 'Bearer synthetic-bob': 'bob' };
const db = new DatabaseSync(join(mkdtempSync(join(tmpdir(), 'attack-check-')), 'app.db'));
db.exec(`CREATE TABLE notes (id TEXT PRIMARY KEY, owner TEXT, text TEXT);
CREATE TABLE carts (owner TEXT PRIMARY KEY, quantity);
INSERT INTO notes VALUES ('1', 'alice', 'note of alice'), ('2', 'bob', 'note of bob');
INSERT INTO carts VALUES ('alice', 1), ('bob', 1);`);

createServer(async (req, res) => {
  const reply = (status, body) => {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  };
  try {
    const user = users[req.headers.authorization];
    if (!user) return reply(401, { error: 'unauthorized' });
    const id = /^\/notes\/(\d+)$/.exec(req.url)?.[1];
    if (req.method === 'GET' && id) {
      const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(id);
      if (!note) return reply(404, { error: 'not-found' });
      return canRead(note, user) ? reply(200, note) : reply(403, { error: 'not-owner' });
    }
    if (req.url === '/cart' && req.method === 'POST') {
      let text = '';
      for await (const chunk of req) if ((text += chunk).length > 256) return reply(413, { error: 'input-limit' });
      const { quantity } = JSON.parse(text);
      if (!validQuantity(quantity)) return reply(400, { error: 'invalid-quantity' });
      db.prepare('UPDATE carts SET quantity = ? WHERE owner = ?').run(quantity, user);
    }
    if (req.url === '/cart') return reply(200, db.prepare('SELECT quantity FROM carts WHERE owner = ?').get(user));
    reply(404, { error: 'not-found' });
  } catch { reply(500, { error: 'failed' }); }
}).listen(Number(process.env.PORT), '127.0.0.1');
