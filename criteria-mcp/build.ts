// Builds src/criteria.json from the podori-egov references, which stay the only copy of the criteria text.
// data/search-terms.json adds only what those files do not have: Korean names, CWE IDs, topics and search terms.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export interface Rule { id: string; versions: string[]; inspect: string; tests: string }
export interface Criterion {
  id: string; stage: 'design' | 'implementation'; category: string; en: string; ko: string; page: number; section: string;
  appliesTo: string; check: string; verify: string; cwe: number[]; topics: string[]; terms: string[]; related: string[];
  native: boolean; rules: string[];
}
export interface Data { profile: string; notice: string; guide: string; baselines: Record<string, string>; rules: Rule[]; criteria: Criterion[] }
interface Extra { ko: string; cwe?: number[]; topics?: string[]; terms?: string[]; related?: string[] }

const references = new URL('../skills/podori-egov/references/', import.meta.url);
const readReference = (name: string) => readFileSync(new URL(name, references), 'utf8').replaceAll('\r', '');

const check: (ok: unknown, message: string) => asserts ok = (ok, message) => { if (!ok) throw new Error(message); };
const cells = (line: string) => line.split('|').slice(1, -1).map(cell => cell.trim());
const rows = (text: string, id: RegExp) => text.split('\n').filter(line => line.startsWith('|')).map(cells).filter(row => id.test(row[0] ?? ''));
const unique = <T>(values: T[]) => [...new Set(values)];

export function build(read = readReference, extras: Record<string, Extra> = JSON.parse(readFileSync(new URL('data/search-terms.json', import.meta.url), 'utf8'))): Data {
  const source = JSON.parse(read('source-baseline.json'));

  const versionFiles = { '3.x': 'versions/3.x/rules.md', '4.x': 'versions/4.x/rules.md', '5.x': 'versions/5.x/rules.md' };
  const baselines = Object.fromEntries(Object.entries(versionFiles).map(([version, file]) => {
    const line = read(file).match(/^Source baseline: (.+)\.$/m)?.[1];
    check(line, `${file} has no source baseline`);
    return [version, line.replaceAll('`', '')];
  }));
  const toRule = (versions: string[]) => (row: string[]): Rule => {
    check(row.length === 3 && row.every(Boolean), `Unexpected rule row ${row[0]}`);
    return { id: row[0]!, versions, inspect: row[1]!, tests: row[2]! };
  };
  const rules = [
    ...rows(read('versions/xml-security.md'), /^X\d\d$/).map(toRule(['3.x', '4.x'])),
    ...rows(read(versionFiles['5.x']), /^V\d\d$/).map(toRule(['5.x'])),
  ];
  const overlay: Record<string, string[]> = {};
  for (const [ids, targets] of rows(read('government-baseline.md'), /^`[XV]\d\d`/))
    for (const [rule] of ids!.matchAll(/[XV]\d\d/g))
      for (const [id] of targets!.matchAll(/[DI]-\d-\d\d/g)) (overlay[id] ??= []).push(rule);
  for (const { id } of rules) check(Object.values(overlay).flat().includes(id), `Rule ${id} maps to no criterion`);
  for (const id of unique(Object.values(overlay).flat())) check(rules.some(rule => rule.id === id), `Unknown rule ${id}`);

  const criteria: Criterion[] = [];
  for (const [stage, file, prefix] of [['design', 'government-design.md', 'D'], ['implementation', 'government-implementation.md', 'I']] as const) {
    const text = read(file);
    const categories = Object.fromEntries([...text.matchAll(/^## (\d)\. (.+)$/gm)].map(match => [match[1], match[2]]));
    const found = rows(text, new RegExp(`^${prefix}-\\d-\\d\\d$`));
    for (const [category, count] of Object.entries(source[`${stage}_category_counts`]))
      check(found.filter(row => row[0]!.startsWith(`${prefix}-${category}-`)).length === count, `${file} category ${category} must have ${count} criteria`);
    check(found.length === source[`${stage}_count`], `${file} must have ${source[`${stage}_count`]} criteria`);
    for (const row of found) {
      const [id, title, appliesTo, localCheck, verify] = row as [string, string, string, string, string];
      const named = title?.match(/^(.+) \/ (\d+)$/), extra = extras[id], category = categories[id[2]!];
      check(row.length === 5 && row.every(Boolean) && named && category, `Unexpected row ${id}`);
      check(extra, `data/search-terms.json has no ${id}`);
      const related = extra.related ?? Object.keys(extras).filter(key => extras[key]!.related?.includes(id));
      // A design criterion takes the CWE IDs, topics and terms of its implementation criteria.
      const inherit = <K extends 'cwe' | 'topics' | 'terms'>(key: K) => {
        const values = extra[key] ?? extra.related?.flatMap(target => (extras[target]?.[key] ?? []) as unknown[]) as Extra[K];
        check(values?.length, `${id} has no ${key}`);
        return unique(values as unknown[]) as NonNullable<Extra[K]>;
      };
      criteria.push({
        id, stage, category, en: named[1]!, ko: extra.ko, page: Number(named[2]),
        section: `${stage === 'design' ? '3.3' : '4'}.${id[2]}.${Number(id.slice(4))}`,
        appliesTo, check: localCheck, verify, cwe: inherit('cwe'), topics: inherit('topics'), terms: inherit('terms'), related,
        native: /\bnative\b/i.test(appliesTo), rules: overlay[id] ?? [],
      });
    }
  }
  const ids = criteria.map(({ id }) => id);
  check(unique(ids).length === source.criterion_count, `Expected ${source.criterion_count} unique criteria`);
  for (const id of [...Object.keys(extras), ...Object.keys(overlay), ...criteria.flatMap(({ related }) => related)]) check(ids.includes(id), `Unknown criterion ${id}`);
  return { profile: source.profile_id, notice: source.notice.url, guide: source.guide.url, baselines, rules, criteria };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  writeFileSync(new URL('src/criteria.json', import.meta.url), JSON.stringify(build()));
