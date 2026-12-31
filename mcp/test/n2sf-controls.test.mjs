import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(`../skills/podori-egov/references/${name}`, 'utf8');
const rows = text => text.split('\n').filter(line => line.startsWith('| ')).map(line => line.split('|').slice(1, -1).map(cell => cell.trim()));

test('N2SF01: the N2SF tables hold all 274 controls once, with valid rows and links to existing MOIS criteria', () => {
  const controls = read('n2sf-controls.md'), baseline = read('n2sf-baseline.md');
  const id = /N2SF-[A-Z]{2}-M?\d+(?:\(\d+\))?/g;
  const checked = rows(controls).filter(row => row[0].startsWith('N2SF-'));
  const outside = rows(controls).filter(row => row[1]?.startsWith('N2SF-')).flatMap(row => row[1].match(id));
  const all = [...checked.map(row => row[0]), ...outside];
  assert.equal(all.length, 274);
  assert.equal(new Set(all).size, 274);

  const criteria = new Set(['government-design.md', 'government-implementation.md'].flatMap(name => rows(read(name)).map(row => row[0])));
  for (const row of checked) {
    assert.ok(row.length === 8 && row.every(Boolean), `Unexpected row ${row[0]}`);
    const page = Number(row[1].match(/^.+ \/ (\d+)$/)?.[1]);
    assert.ok(page >= 25 && page <= 100, `Page of ${row[0]}`);
    assert.match(row[2], /^(C|C S|C S O)$/, `Marks of ${row[0]}`);
    assert.match(row[3], /^(full|partial)$/, `Code scope of ${row[0]}`);
    if (row[7] !== '-') for (const target of row[7].split(', ')) assert.ok(criteria.has(target), `${row[0]} links to ${target}`);
  }
  const count = scope => checked.filter(row => row[3] === scope).length;
  for (const [label, number] of [['`full`', count('full')], ['`partial`', count('partial')], ['Not visible in code', outside.length]])
    assert.equal(Number(rows(baseline).find(row => row[0] === label)[2]), number, `Count of ${label}`);
});
