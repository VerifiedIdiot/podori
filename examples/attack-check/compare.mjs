// Compare the run before the fix with the run after it. Usage: node compare.mjs before.json after.json
// Each file holds one entry of `runs` from sandbox_project_status.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const EXIT = { 0: ['not-reproduced'], 10: ['reproduced', 'not-reproduced'] };

function read(run) {
  try {
    const report = JSON.parse(run.outputTail.trim().split('\n').at(-1));
    const found = Object.values(report.results).map(item => item.result);
    // The exit code must agree with the report. This also refuses a crash, a timeout, and an unverified run.
    const agrees = run.state === 'exited' && found.length > 0 && found.every(result => EXIT[run.exitCode]?.includes(result)) &&
      (run.exitCode === 10) === found.includes('reproduced');
    return agrees && report.checkHash ? report : null;
  } catch { return null; }
}

export function compare(before, after) {
  const [first, second] = [read(before), read(after)];
  if (!first || !second) return { fixed: false, reason: 'unverified-run' };
  const ids = Object.keys(first.results);
  if (first.checkHash !== second.checkHash || ids.join() !== Object.keys(second.results).join()) return { fixed: false, reason: 'different-check' };
  const items = Object.fromEntries(ids.map(id => [id,
    first.results[id].result !== 'reproduced' ? 'not-reproduced-before-fix' :
    second.results[id].result === 'reproduced' ? 'still-reproduced' : 'fixed']));
  return { fixed: Object.values(items).every(item => item === 'fixed'), items };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [before, after] = process.argv.slice(2).map(file => JSON.parse(readFileSync(file, 'utf8')));
  const result = compare(before, after);
  console.log(JSON.stringify(result));
  process.exitCode = result.fixed ? 0 : 1;
}
