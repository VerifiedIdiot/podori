import raw from './criteria.json' with { type: 'json' };
import type { Criterion, Data } from '../build.ts';

export const data = raw as Data;
export const STAGES = ['design', 'implementation'] as const;
export const VERSIONS = ['3.x', '4.x', '5.x'] as const;
export const LANGUAGES = ['java', 'csharp', 'javascript', 'python', 'c_cpp', 'other'] as const;
export const TOPICS = ['database', 'xml', 'ldap', 'files', 'commands', 'web_output', 'web_requests', 'outbound_requests', 'authentication',
  'authorization', 'sessions', 'cryptography', 'sensitive_data', 'third_party_code', 'deserialization', 'concurrency', 'native_code'] as const;

type Stage = typeof STAGES[number];
type Version = typeof VERSIONS[number];
type Language = typeof LANGUAGES[number];
type Topic = typeof TOPICS[number];

const RULES_URL = 'https://github.com/VerifiedIdiot/podori/tree/main/skills/podori-egov/references/versions';
const NATIVE_NOTE = 'Usually native code only. Check native dependencies such as JNI before you call it not applicable.';
const FOOTER = `Source: MOIS Notice 2025-1, Appendix 3 (${data.notice}) and the KISA Software Development Security Guide 2021.11 (${data.guide}). `
  + 'The English text, CWE mapping and topics are podori\'s own, not an official translation. A result from this tool is not certification or an audit.';

const rulesFor = (criterion: Criterion, version?: Version) =>
  data.rules.filter(rule => criterion.rules.includes(rule.id) && (!version || rule.versions.includes(version)));
const cwes = (criterion: Criterion) => criterion.cwe.map(id => `CWE-${id}`).join(', ');
const nativeNote = (criterion: Criterion, language?: Language) => criterion.native && language && language !== 'c_cpp' ? NATIVE_NOTE : '';

const STOP_WORDS = new Set(['the', 'and', 'for', 'with', 'not', 'can', 'how', 'from', 'that', 'are', 'was', 'user', 'code', 'data', 'check', 'security', '보안', '취약점', '문제', '코드', '사용', '확인', '점검', '기준']);
const normalize = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const compact = (text: string) => text.replaceAll(' ', '');
const index = new Map(data.criteria.map(criterion => [criterion.id, {
  terms: [...criterion.terms, criterion.ko, criterion.en].map(normalize),
  text: ` ${normalize([criterion.id, criterion.category, criterion.appliesTo, criterion.check, criterion.verify].join(' '))}`,
}]));

// Korean terms match anywhere, because particles follow them. Latin terms match from the start of a word.
function score(criterion: Criterion, query: string) {
  const { terms, text } = index.get(criterion.id)!;
  let total = 0;
  for (const term of terms)
    if (/[^\x00-\x7f]/.test(term) ? compact(query).includes(compact(term)) : ` ${query}`.includes(` ${term}`)) total += 5;
  for (const word of new Set(query.split(' '))) {
    if (word.length < 2 || STOP_WORDS.has(word)) continue;
    if (terms.some(term => ` ${term}`.includes(/[^\x00-\x7f]/.test(word) ? word : ` ${word}`))) total += 3;
    else if (word.length > 2 && text.includes(` ${word}`)) total += 1;
  }
  return total;
}

export interface Search { query?: string | undefined; cwe?: string | undefined; stage?: Stage | undefined; programming_language?: Language | undefined; egovframe_version?: Version | undefined; limit: number }

export function search({ query, cwe = query?.match(/\bcwe[- ]?(\d{1,4})\b/i)?.[1], stage, programming_language: language, egovframe_version: version, limit }: Search) {
  let found = data.criteria.filter(criterion => !stage || criterion.stage === stage).map(criterion => ({ criterion, points: 0 }));
  if (cwe) {
    const id = Number(cwe.replace(/^CWE-/i, ''));
    found = found.filter(({ criterion }) => criterion.cwe.includes(id));
  }
  if (query && !/^\s*cwe[- ]?\d+\s*$/i.test(query)) {
    const text = normalize(query);
    found = found.map(({ criterion }) => ({ criterion, points: score(criterion, text) }));
    const best = Math.max(0, ...found.map(({ points }) => points));
    found = found.filter(({ points }) => points > 0 && points >= best / 3);
  }
  if (version && !query && !cwe) found = found.filter(({ criterion }) => rulesFor(criterion, version).length);
  const rank = ({ native }: Criterion) => native && language ? (language === 'c_cpp' ? -1 : 1) : 0;
  found.sort((a, b) => b.points - a.points || rank(a.criterion) - rank(b.criterion));
  if (!found.length)
    return `No criterion matched. This does not show that the weakness is absent or outside the notice. Try a shorter symptom, a weakness name, or another CWE ID, or use create_checklist for the whole list.\n\n${FOOTER}`;
  const lines = found.slice(0, limit).map(({ criterion }) => {
    const rules = version ? rulesFor(criterion, version).map(({ id }) => id).join(', ') : '';
    return [`- **${criterion.id} ${criterion.ko}** (${criterion.en})`, `${criterion.stage}, ${cwes(criterion)}`, `Applies to: ${criterion.appliesTo}`,
      rules && `eGovFrame ${version} rules: ${rules}`, nativeNote(criterion, language)].filter(Boolean).join('. ');
  });
  return `${found.length} matched, ${lines.length} shown. Use get_criterion with an ID for the check and the tests.\n\n${lines.join('\n')}\n\n${FOOTER}`;
}

export function get(id: string, version?: Version) {
  const criterion = data.criteria.find(candidate => candidate.id === id);
  if (!criterion) return;
  const rules = rulesFor(criterion, version);
  const name = (target: string) => `${target} ${data.criteria.find(candidate => candidate.id === target)!.ko}`;
  return [
    `# ${criterion.id} ${criterion.ko}`,
    `${criterion.en}. ${criterion.stage === 'design' ? 'Design' : 'Implementation'} stage, category: ${criterion.category}.`,
    `- Applies to: ${criterion.appliesTo}\n- CWE: ${cwes(criterion)}\n- KISA guide: section ${criterion.section}, printed page ${criterion.page}`
      + (criterion.related.length ? `\n- Related ${criterion.stage === 'design' ? 'implementation' : 'design'} criteria: ${criterion.related.map(name).join('; ')}` : ''),
    `## What to check\n${criterion.check}`,
    `## What to test\n${criterion.verify}`,
    criterion.native && NATIVE_NOTE,
    ...rules.map(rule => `## eGovFrame ${rule.versions.join(', ')} rule ${rule.id}\n- Inspect: ${rule.inspect}\n- Test: ${rule.tests}`),
    version && !rules.length && `podori has no eGovFrame ${version} rule for this criterion. The criterion still applies.`,
    rules.length && `Rules come from these inspected versions, not every release: ${VERSIONS.filter(v => rules.some(rule => rule.versions.includes(v))).map(v => `${v}: ${data.baselines[v]}`).join('; ')}. Check them against the real configuration. Details: ${RULES_URL}`,
    'Look for an existing equivalent control before you report a defect. Mark the result satisfied only with evidence from the project.',
    FOOTER,
  ].filter(Boolean).join('\n\n');
}

export interface Scope { stage?: Stage | undefined; topics?: Topic[] | undefined; programming_languages?: Language[] | undefined; egovframe_version?: Version | undefined }

export function checklist({ stage, topics, programming_languages: languages, egovframe_version: version }: Scope) {
  const inStage = data.criteria.filter(criterion => !stage || criterion.stage === stage);
  const wanted: string[] = topics?.length ? ['common', ...topics, ...languages?.includes('c_cpp') ? ['native_code'] : []] : [];
  const picked = inStage.filter(criterion => !wanted.length || criterion.topics.some(topic => wanted.includes(topic)));
  const rest = inStage.filter(criterion => !picked.includes(criterion));
  const nativeOnly = languages?.length && !languages.includes('c_cpp') ? picked.filter(({ native }) => native) : [];
  const rows = picked.map(criterion => {
    const rules = version ? rulesFor(criterion, version).map(({ id }) => id).join(', ') : '';
    return `| ${criterion.id} ${criterion.ko}${rules && ` (${rules})`} | ${criterion.appliesTo} | ${criterion.check} | ${criterion.verify} | needs_validation | |`;
  });
  const rules = version ? data.rules.filter(rule => rule.versions.includes(version) && picked.some(criterion => criterion.rules.includes(rule.id))) : [];
  return [
    `# Secure development checklist: ${picked.length} of ${inStage.length} criteria`,
    `Scope: ${stage ?? 'design and implementation'}; topics: ${topics?.length ? `${topics.join(', ')}, plus criteria common to all code` : 'all'}; languages: ${languages?.join(', ') || 'not given'}; eGovFrame: ${version ?? 'not given'}.`,
    `| Criterion | Applies to | Check | Test | Result | Evidence |\n|---|---|---|---|---|---|\n${rows.join('\n')}`,
    rules.length && `## eGovFrame ${version} rules\nInspected baseline: ${data.baselines[version!]}.\n\n${rules.map(rule => `- **${rule.id}** Inspect: ${rule.inspect} Test: ${rule.tests}`).join('\n')}`,
    nativeOnly.length && `${nativeOnly.map(({ id }) => id).join(', ')}: ${NATIVE_NOTE}`,
    rest.length && `## Not selected by the topics\n${rest.map(({ id, ko }) => `${id} ${ko}`).join('; ')}\n\nA full assessment covers these too. Record why each one does not apply.`,
    'Results: satisfied, confirmed (a defect), needs_validation, not_applicable, out_of_scope. Every row starts as needs_validation. Change it only with evidence from the project.',
    FOOTER,
  ].filter(Boolean).join('\n\n');
}
