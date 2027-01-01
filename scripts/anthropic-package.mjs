// Prints the tree for the Anthropic package: the given tree with the text that its directory refuses replaced.
// package-skills.sh runs it. main and the OpenAI ZIP keep the original text.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const tree = process.argv[2];
const scratch = mkdtempSync(join(tmpdir(), 'podori-index-'));
const git = (args, input) => execFileSync('git', args, { input, encoding: 'utf8', env: { ...process.env, GIT_INDEX_FILE: join(scratch, 'index') } });

const show = path => git(['show', `${tree}:${path}`]);
function put(path, text) {
  const blob = git(['hash-object', '-w', '--stdin'], text).trim();
  git(['update-index', '--cacheinfo', `100644,${blob},${path}`]);
}

// A string must occur exactly once, and a pattern at least once. Otherwise the original text changed and the build fails.
function edit(path, replacements) {
  let text = show(path);
  for (const [from, to] of replacements) {
    const count = typeof from === 'string' ? text.split(from).length - 1 : [...text.matchAll(from)].length;
    if (typeof from === 'string' ? count !== 1 : count === 0) throw new Error(`${path}: found ${count} times: ${from}`);
    text = typeof from === 'string' ? text.replace(from, () => to) : text.replace(from, to);
  }
  put(path, text);
}

try {
  git(['read-tree', tree]);

  // The directory refused the CSRF cases for file names, repository paths and code in them. rules.md of each version describes its case in words.
  git(['rm', '-r', '-q', '-f', '--cached', '--', ...['3.x', '4.x', '5.x'].map(version => `skills/podori-egov/references/versions/${version}/cases`)]);

  // Only a verified organization may submit programs, so podori-cve and the comparison program stay in the GitHub version and the OpenAI ZIP.
  git(['rm', '-r', '-q', '-f', '--cached', '--', 'skills/podori-cve', ...['podori', 'podori-egov', 'podori-doubt'].map(name => `skills/${name}/scripts`)]);

  // The directory refused 1.7.2 (eb731ae) for "Names a new web address". The only address in that package was author.url.
  // That this field was the cause is a guess. So the manifest has no address, and the author is only a name.
  const { name, version, description, author, license, icon } = JSON.parse(show('.claude-plugin/plugin.json'));
  // The directory refused a name or listing text without naming it, so keep the description of the published 1.5.4. The README covers N2SF.
  // For the same reason, podori-egov below has its description from 1.5.4. That this difference was the cause is a guess.
  const published = 'Security skills for AI coding agents: eGovFrame and MOIS Notice 2025-1 criteria, app code review, tested fixes, and decoys for your own app.';
  put('.claude-plugin/plugin.json', `${JSON.stringify({ name, version, description: published, author: { name: author.name }, license, icon }, null, 2)}\n`);
  edit('.claude-plugin/marketplace.json', [[description, published]]);
  put('README.md', git(['show', 'HEAD:listing/anthropic/README.md']));

  // Without the CVE data of podori-cve, a review uses an advisory snapshot that the user provides, as in 1.6.2, which passed the checks of these files.
  const preflight = git(['show', 'HEAD:listing/anthropic/advisory-preflight.md']);
  for (const skill of ['podori', 'podori-egov', 'podori-doubt', 'podori-trap']) put(`skills/${skill}/references/advisory-preflight.md`, preflight);
  const snapshot = ['Use only the stored CVE data for advisories, without network access. Always report its date.',
    'Use the approved local advisory snapshot without task-time advisory network access. Without a snapshot, report the CVE status of the dependencies as unchecked.'];
  const unnamed = [/^ {2}author: .+\n/gm, ''];
  const row = [/CVE data date(?:, last source check, SHA-256,)? and comparison result:/g, 'Advisory snapshot date and match result, or unchecked:'];
  edit('skills/podori-doubt/SKILL.md', [unnamed, snapshot, ['For the vulnerabilities of dependencies, read', 'For required current advisory evidence, read']]);
  edit('skills/podori-trap/SKILL.md', [unnamed, snapshot, ['help, and the stored CVE data.', 'help, and approved advisory snapshots.']]);
  for (const path of ['podori/templates/compact-record.md', 'podori/templates/security-report.md', 'podori-egov/templates/security-report.md', 'podori-doubt/templates/assessment.md']) edit(`skills/${path}`, [row]);

  const start = git(['show', 'HEAD:listing/anthropic/start.md']);
  for (const name of ['podori', 'podori-egov']) {
    edit(`skills/${name}/SKILL.md`, [unnamed,
      // From step 1 to the end of the last shell block. The table and the rules after it stay.
      [/^1\. Before anything else, run the \*\*Start\*\* block[\s\S]+^```\n(?=\n {3}\| `RESULT`)/gm, () => start],
      ['Each line above it is a hash and a file that is not reviewed.', 'Each file that you listed is not reviewed.'],
      ['The Repair block counts the round.', 'The Repair procedure counts the round.'],
      ['keep the hashes, and run the block again.', 'keep the hashes, and compare again.'],
      ['without the `RESULT` line of a block.', 'without a comparison that you completed in this turn and its `RESULT` line.'],
      snapshot,
      [/^ {3}Whatever the `RESULT` of Start is, also compare .+$/gm, '   An advisory check continues after `NO CHANGED FILE`.'],
      ['| Every review, and required advisory evidence |', '| Required current advisory evidence |'],
      ...(name === 'podori-egov' ? [
        [' Also use for a requested check against N2SF (국가 망 보안체계).', ''],
        ['local target evidence, and the stored CVE data.', 'local target evidence, and approved advisory snapshots.'],
      ] : []),
    ]);
    edit(`skills/${name}/references/review-record.md`, [
      [/^Start step 1 of `SKILL\.md` has three blocks\.[\s\S]+?Do not replace a block with your own comparison\.$/gm,
        'Start step 1 of `SKILL.md` has three procedures. Start reads this record, compares the content, gives a `RESULT`, and changes no file. Repair saves a repair round. Close saves the reviewed hashes.\nDo every step of the comparison as written. If one fails, nothing was compared.'],
      ['Each line before it is a hash and a file whose content is not reviewed yet.', 'Each file that you listed has content that is not reviewed yet.'],
      ['If a block cannot run, edit `review.md` in the same way, and check', 'If you cannot compare the content, say so, do not edit code, and check'],
      ["set `R` to a copy of the target branch's record, outside the project.", "use a copy of the target branch's record, outside the project, in place of `.podori/review.md`."],
      [/\b([Tt]he) (Start|Repair|Close) block\b/g, '$1 $2 procedure'],
    ]);
  }

  // These rows are also the source of criteria-mcp/src/criteria.json, so main keeps their text.
  const egov = 'skills/podori-egov/references';
  edit(`${egov}/government-design.md`, [['File uploads and downloads / 80', 'File uploads and retrieval / 80']]);
  edit(`${egov}/government-implementation.md`, [
    ['Reject untrusted shell syntax', 'Reject untrusted command syntax'],
    ['automatically supplied credentials', 'automatically supplied authentication data'],
    ['Identify embedded credentials and keys.', 'Identify embedded authentication secrets and keys.'],
    ['Code downloads without integrity checks / 270', 'Code retrieval without integrity checks / 270'],
    ['without automatic downloads.', 'without automatic retrieval.'],
  ]);
  // The directory refuses these words. A Korean control name is official text, so leave it out instead of changing it.
  edit(`${egov}/n2sf-controls.md`, [
    ['It is not an official translation.\n', 'It is not an official translation.\nThis package leaves out two Korean control names, of `N2SF-MD-1` and `N2SF-IN-12`. Find them by ID in Appendix 1.\n'],
    ['모바일 코드 다운로드 및 실행 금지 / 93', '(name in Appendix 1) / 93'],
    ['신뢰성이 보장된 구성요소 설치 / 100', '(name in Appendix 1) / 100'],
  ]);
  edit(`${egov}/n2sf-baseline.md`, [['names the National Security Research Institute (국가보안기술연구소) as author.', 'credits the National Security Research Institute (국가보안기술연구소).']]);
  edit(`${egov}/versions/xml-security.md`, [['authentication service and stored credentials.', 'authentication service and stored authentication secrets.']]);

  // The directory refuses web addresses in an update, so sources keep only their name, publisher, version and date.
  const link = /\[([^\]]+)\]\(https:[^)\s]+\)/g;
  for (const name of ['podori', 'podori-egov']) {
    edit(`skills/${name}/references/lifecycle-and-cve.md`, [
      [/\[OWASP REST security\]\(https:[^)]+\)/g, 'The OWASP REST Security Cheat Sheet'],
      ['compare the dependencies with the stored CVE data through the [advisory preflight](advisory-preflight.md).', 'use the approved [advisory preflight](advisory-preflight.md) when current component evidence is required.'],
      ['keep the data fixed', 'keep the selected snapshot fixed'],
      ['Record the source, SHA-256, and dates of the stored CVE data, and what it does not cover.', 'Record approved snapshot origin, integrity, publication/import dates, and coverage.'],
      ['Only `podori-cve`, which the user starts, updates the data. It is not a step within the active review.', 'Perform any refresh as separate approved maintenance, not a step within the active review.'],
      ['advisory identifiers, data dates', 'advisory identifiers, snapshot dates'],
      ['Compare the new data with', 'Compare the new snapshot with'],
      ...(name === 'podori-egov' ? [
        ['documentation of other audit tools', 'documentation of audit tools'],
        ['For other maintenance, require', 'For maintenance, require'],
        ['Do not change the stored CVE data during review.', 'Do not change the active snapshot during review.'],
      ] : []),
    ]);
    edit(`skills/${name}/references/security-validation.md`, [[link, '$1']]);
  }
  edit('skills/podori-doubt/references/artifact-inspection.md', [
    [/\[OCI image manifests\]\(https:[^)]+\)/g, 'OCI Image Format Specification, image manifests'],
    [/\[Sigstore offline verification\]\(https:[^)]+\)/g, 'Sigstore, sigstore-python documentation, offline verification'],
    [link, '$1'],
    ['These links provide background', 'These documents provide background'],
  ]);
  edit('skills/podori-trap/references/seed-and-decoys.md', [
    [/\[HKDF: RFC 5869\]\(https:[^)]+\)/g, 'HKDF: IETF RFC 5869, May 2010'],
    ['These links provide background', 'These documents provide background'],
  ]);
  edit(`${egov}/common.md`, [
    [/\[(OWASP [^\]]+)\]\(https:[^)]+\)/g, '$1 Cheat Sheet'],
    [link, '$1'],
    ['Links identify provenance', 'These names identify provenance'],
  ]);
  edit(`${egov}/source-baseline.json`, [[/^ *"(?:attachment_)?url": "https:.+",\n/gm, '']]);
  edit(`${egov}/government-baseline.md`, [
    ['document versions, source URLs, attachment hashes', 'document versions, attachment hashes'],
    ['Source URLs establish provenance and support separate maintenance.', 'The source record in the podori GitHub repository also has the source URLs, for provenance and separate maintenance.'],
    ['Neither these overlays nor the bundled cases replace', 'These overlays do not replace'],
  ]);
  edit(`${egov}/versions.md`, [
    [/^Each profile contains local code cases\.\n.+\n.+ for optional case tests\.$/gm, `Each profile describes a code case in words: the vulnerable form, the fix, and the tests.
Treat a case as an example, not proof of the target application's behavior.
The podori GitHub repository has the code of the cases.`],
    ['fetch source links', 'fetch sources'],
  ]);

  edit(`${egov}/offline-execution.md`, [
    ['version profiles, templates, and illustrative cases.', 'version profiles, and templates.'],
    ['compare the dependencies with the stored CVE data through the [advisory preflight](advisory-preflight.md).', 'use approved [advisory preparation](advisory-preflight.md) when current component evidence is required.'],
    ['Connected and isolated hosts use the same data format, with its dates and coverage.', 'Use the same approved local snapshot on connected and isolated hosts, with its dates and coverage.'],
    ['existing logs, and the stored CVE data.', 'existing logs, and approved local advisory snapshots.'],
    ['| Stored CVE data absent, old, or incomplete | Mark affected current-vulnerability conclusions unknown, and tell the user to run `podori-cve`. Continue', '| Advisory snapshot absent, stale, or incomplete | Mark affected current-vulnerability conclusions unknown. Preserve'],
    ['Treat source refresh, tool setup, and model changes as separate approved maintenance tasks. The user updates or imports CVE data with `podori-cve`, also as a separate task.', 'Treat source refresh, advisory import, tool setup, and model changes as separate approved maintenance tasks.'],
  ]);
  // The directory refuses code blocks.
  edit('skills/podori-egov/README.en.md', [
    ['[한국어 안내](README.md) | English', 'The Korean guide is in the same folder.'],
    ['version-specific rules and code examples.', 'version-specific rules.'],
    ['Additional checks and local code cases for actual versions', 'Additional checks for actual versions'],
    ['\nBundled case tests do not replace target-project verification.', ''],
    ['For agents with slash-command support, invoke the skill in the target project:\n\n```text\n/podori-egov\n```\n',
      'Open the target project and ask your agent to review it with the `podori-egov` skill. If your agent supports slash commands, you can also choose `podori-egov` from its list.\n'],
    [/```text\n(Check this project against N2SF .+)\n```/g, '- $1'],
    ['Both compare dependencies with stored CVE data in the same format.', 'Advisory checks use the same local snapshot on both.'],
    ['The user updates or imports CVE data separately with `podori-cve`. Other maintenance requires', 'Maintenance requires'],
  ]);
  edit('skills/podori-egov/README.md', [
    ['한국어 안내 | [English](README.en.md)', '영문 안내는 같은 폴더에 있습니다.'],
    ['버전별 규칙과 코드 사례도 함께 제공합니다.', '버전별 규칙도 함께 제공합니다.'],
    ['추가 점검과 로컬 코드 사례 |', '추가 점검 |'],
    [' 동봉한 사례의 테스트도 실제 프로젝트 검증을 대신하지 않습니다.', ''],
    ['슬래시 호출을 지원하는 에이전트에서는 대상 프로젝트에서 다음과 같이 호출합니다.\n\n```text\n/podori-egov\n```\n',
      '대상 프로젝트를 열고 에이전트에게 `podori-egov` 스킬로 점검해 달라고 요청합니다. 슬래시 호출을 지원하는 에이전트에서는 목록에서 `podori-egov`를 골라도 됩니다.\n'],
    [/```text\n(podori-egov로 .+ N2SF .+)\n```/g, '- $1'],
    ['의존성도 두 망에서 같은 형식의 저장된 CVE 데이터로 대조합니다.', '보안 권고도 두 망에서 같은 로컬 스냅샷으로 대조합니다.'],
    ['CVE 데이터는 사용자가 `podori-cve`로 따로 갱신하거나 반입하고, 그 밖의 갱신은 승인된', '갱신은 승인된'],
  ]);

  // The paths of the runtime files hold a package name that looks like an address, so give the file name only, and the class name for Java.
  const revisions = [
    [/\]\(https:\/\/github\.com\/eGovFramework\/([\w-]+)\/blob\/([\da-f]{40})\/[^)#]*?([\w-]+\.\w+)(?:#[^)]*)?\)/g,
      (_, repository, commit, file) => `]: eGovFramework \`${repository}\`, commit \`${commit}\`, ${file.endsWith('.java') ? `class \`${file.slice(0, -5)}\`` : `\`${file}\``}`],
    [/^- \[([^\]]+)\]: /gm, '- $1: '],
  ];
  edit(`${egov}/versions/5.x/rules.md`, [...revisions,
    ['Read [local cases](cases/ownership/README.en.md).\n', ''],
    // The directory refused this file in 1.6.2 for "download, web address, or link", but not the 3.x and 4.x rules. It did not name the text. Only this file had a name that ends in .properties, a name with -com-, a word after @, and name=value.
    ['Trace the effective `egov-security-config.properties`, overrides', 'Trace the effective `egov-security-config` properties file, overrides'],
    [', `egov-security-config.properties`\n', ', the `egov-security-config` properties file\n'],
    [', `egov-com-loginaop.xml`\n', ', the Spring MVC configuration file of the login aspect\n'],
    ['For `@RequireAdmin`, verify', 'For the `RequireAdmin` annotation, verify'],
    ['The common configuration sets `csrf=true`', 'The common configuration sets `csrf` to `true`'],
    ['\n## Sources\n', `
## Code case: owner-only update

This case applies to owner-only updates whose stored owner is a unique ID (V54).

- **Vulnerable:** The update compares the unique ID of the user with the owner that the request claims, and lets every administrator pass. It writes to the target ID and attachment ID from the request.
- **Fixed:** The update loads the stored record and compares its owner with the unique ID of the authenticated user, without an exception for administrators. It writes only to that record and keeps the stored owner and attachment. An owner, write target, or attachment ID from the request never replaces a stored value.
- **Test denials, without a write:** a forged owner in the request, another user, an administrator who is not the owner, a missing user or record, a missing or blank ID or stored owner, and a stored ID that differs from the requested one.
- **Test allowed updates:** the owner, and an owner who is also an administrator. With a forged write target or attachment ID in the request, only the stored record changes, and its attachment stays.
- **Test in the project:** the authenticated user, the helper calls, HTTP denials, the IDs that reach the database, transactions, and concurrent updates. The case is a policy model and proves none of these.

## Sources
`],
  ]);
  const csrf = [[' and [local cases](cases/csrf/README.en.md).', '.'], ['\n## Sources\n', `
## Code case: CSRF configuration

This case applies to changes that a session or cookie authenticates, without an equivalent CSRF protection elsewhere (X01).

- **Vulnerable:** The eGov security configuration element has its \`csrf\` attribute set to \`false\`.
- **Fixed:** The attribute is \`true\`. Every other attribute stays as it is, such as the denial page, the matcher type, the XSS protection, and the session mapping class.
- **Test the configuration:** There is one such element in the eGov namespace, the schema locations are those of this baseline, the other attributes did not change, and \`csrf\` is \`true\`. The parser of the test must reject document type declarations and external entities.
- **Test in the project:** requests with a missing, a forged, and a valid token, sessions, login and logout, AJAX, and multipart requests. The configuration test does not prove that the filter chain works.

## Sources
`]];
  const omitted = 'Take the full URI from the `targetNamespace` of the XSD in the local runtime JAR. If the JAR is absent, mark X04 unverified.';
  const sessionMapping = ['such as `egovframework.com.sec.security.common.EgovSessionMapping`', 'of the common components, such as `EgovSessionMapping`'];
  edit(`${egov}/versions/3.x/rules.md`, [...revisions, sessionMapping, ...csrf,
    ['declares `egovframework.rte:egovframework.rte.fdl.security:3.10.0` and', 'has the group ID `egovframework.rte` and version `3.10.0`. It declares'],
    [/Its eGov namespace is `http:[^`]+`\./g, `Its eGov namespace URI ends in \`/schema/egov-security\`. ${omitted}`]]);
  edit(`${egov}/versions/4.x/rules.md`, [...revisions, sessionMapping, ...csrf,
    ['declares `org.egovframe.rte:org.egovframe.rte.fdl.security:4.0.0` and', 'has the group ID `org.egovframe.rte` and version `4.0.0`. It declares'],
    [/Its eGov namespace remains `http:[^`]+`\./g, `Its eGov namespace URI is the same as in 3.x and ends in \`/schema/egov-security\`. ${omitted}`]]);
  console.log(git(['write-tree']).trim());
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
