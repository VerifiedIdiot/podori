import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from '../build.ts';
import { checklist, data, get, search, TOPICS } from '../src/criteria.ts';

const ids = (text: string) => [...text.matchAll(/\*\*([DI]-\d-\d\d) /g)].map(match => match[1]);
const reference = (name: string) => readFileSync(new URL(`../../skills/podori-egov/references/${name}`, import.meta.url), 'utf8');

test('the data is a complete, current copy of the podori-egov references', () => {
  assert.deepEqual(data, build());
  assert.equal(data.criteria.filter(({ stage }) => stage === 'design').length, 20);
  assert.equal(data.criteria.filter(({ stage }) => stage === 'implementation').length, 49);
  for (const { id, en, page, appliesTo, check, verify } of data.criteria)
    assert.ok(reference(`government-${id[0] === 'D' ? 'design' : 'implementation'}.md`).includes(`| ${id} | ${en} / ${page} | ${appliesTo} | ${check} | ${verify} |`), id);
  assert.deepEqual([...new Set(data.criteria.flatMap(({ topics }) => topics))].sort(), ['common', ...TOPICS].sort());
});

test('the build fails when a reference loses a criterion, a rule or a baseline', () => {
  const without = (file: string, pattern: RegExp) => () => build(name => name === file ? reference(name).replace(pattern, '') : reference(name));
  assert.throws(without('government-implementation.md', /^\| I-1-11 .*\n/m), /category 1 must have 17/);
  assert.throws(without('versions/5.x/rules.md', /^\| V54 .*\n/m), /Unknown rule V54/);
  assert.throws(without('versions/4.x/rules.md', /^Source baseline.*\n/m), /no source baseline/);
  assert.throws(() => build(reference, {}), /has no D-1-01/);
});

test('search finds the criterion for a symptom, a weakness name and a CWE ID', () => {
  for (const [query, id] of Object.entries({
    '다른 사용자의 글이 수정된다': 'I-2-02', '게시판에 스크립트가 실행됨': 'I-1-04', '로그인 시도 횟수 제한이 없다': 'I-2-16',
    'path traversal': 'I-1-03', '비밀번호가 소스에 하드코딩됨': 'I-2-06', 'stack trace shown on the error page': 'I-4-01',
    'Runtime.exec': 'I-1-05', 'ＳＳＲＦ': 'I-1-12', ['업로드한 jsp 파일이 실행된다'.normalize('NFD')]: 'I-1-06', 'CWE-787': 'I-1-16',
  })) assert.ok(ids(search({ query, limit: 4 })).includes(id), `${query}: ${ids(search({ query, limit: 4 }))}`);
  assert.deepEqual(ids(search({ cwe: 'CWE-89', limit: 20 })), ['D-1-01', 'I-1-01']);
  assert.deepEqual(ids(search({ cwe: '89', stage: 'design', limit: 20 })), ['D-1-01']);
  assert.match(search({ query: 'kubernetes ingress', limit: 5 }), /does not show that the weakness is absent/);
  assert.match(search({ cwe: '9999', limit: 5 }), /No criterion matched/);
});

test('the version and the language narrow, order and annotate without hiding criteria', () => {
  assert.deepEqual(ids(search({ egovframe_version: '3.x', stage: 'implementation', limit: 20 })), data.criteria.filter(({ id, rules }) => id[0] === 'I' && rules.some(rule => rule[0] === 'X')).map(({ id }) => id));
  assert.deepEqual(ids(search({ query: 'sql injection', egovframe_version: '5.x', limit: 1 })), ['I-1-01']);
  assert.match(search({ cwe: '787', programming_language: 'java', limit: 5 }), /Check native dependencies/);
  assert.doesNotMatch(search({ cwe: '787', programming_language: 'c_cpp', limit: 5 }), /Check native dependencies/);
  assert.equal(ids(search({ programming_language: 'c_cpp', limit: 20 }))[0], 'D-1-08');
});

test('a criterion shows its check, tests and only the rules of the requested version', () => {
  const text = get('I-1-11', '3.x')!;
  for (const part of ['크로스사이트 요청 위조', 'CWE-352', 'section 4.1.11, printed page 188', 'D-1-06', 'rule X01']) assert.ok(text.includes(part), part);
  assert.doesNotMatch(text, /rule V51/);
  assert.match(get('I-1-01', '4.x')!, /no eGovFrame 4\.x rule/);
  assert.equal(get('I-1-99'), undefined);
});

test('a checklist accounts for every criterion in its stage', () => {
  const all = (text: string) => new Set(text.match(/\b[DI]-\d-\d\d\b/g)).size;
  assert.equal(all(checklist({})), 69);
  const scoped = checklist({ stage: 'implementation', topics: ['database'], programming_languages: ['java'], egovframe_version: '5.x' });
  assert.equal(all(scoped), 49);
  assert.match(scoped, /^\| I-1-01 SQL 삽입 \|/m);
  assert.match(scoped, /Not selected by the topics\n.*I-1-04/);
  assert.match(checklist({ topics: ['database'], programming_languages: ['c_cpp'] }), /^\| I-1-16 /m);
  for (const line of checklist({}).split('\n').filter(line => line.startsWith('|'))) assert.equal(line.split('|').length, 8, line);
});
