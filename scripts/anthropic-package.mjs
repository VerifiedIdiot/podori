// Prints the tree for the Anthropic package: the given tree with the text that its directory refuses replaced.
// package-skills.sh runs it. main and the OpenAI ZIP keep the original text.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const tree = process.argv[2];
const scratch = mkdtempSync(join(tmpdir(), 'podori-index-'));
const git = (args, input) => execFileSync('git', args, { input, encoding: 'utf8', env: { ...process.env, GIT_INDEX_FILE: join(scratch, 'index') } });

// A string must occur exactly once, and a pattern at least once. Otherwise the original text changed and the build fails.
function edit(path, replacements) {
  let text = git(['show', `${tree}:${path}`]);
  for (const [from, to] of replacements) {
    const count = typeof from === 'string' ? text.split(from).length - 1 : [...text.matchAll(from)].length;
    if (typeof from === 'string' ? count !== 1 : count === 0) throw new Error(`${path}: found ${count} times: ${from}`);
    text = typeof from === 'string' ? text.replace(from, () => to) : text.replace(from, to);
  }
  const blob = git(['hash-object', '-w', '--stdin'], text).trim();
  git(['update-index', '--cacheinfo', `100644,${blob},${path}`]);
}

try {
  git(['read-tree', tree]);

  // The directory refused the CSRF cases for file names, repository paths and code in them. rules.md keeps what a review needs from the cases.
  git(['rm', '-r', '-q', '-f', '--cached', '--', ...['3.x', '4.x', '5.x'].map(version => `skills/podori-egov/references/versions/${version}/cases`)]);

  const start = git(['show', 'HEAD:listing/anthropic/start.md']);
  for (const name of ['podori', 'podori-egov']) {
    edit(`skills/${name}/SKILL.md`, [
      // From step 1 to the end of the last shell block. The table and the rules after it stay.
      [/^1\. Before anything else, run the \*\*Start\*\* block[\s\S]+^```\n(?=\n {3}\| `RESULT`)/gm, () => start],
      ['Each line above it is a hash and a file that is not reviewed.', 'Each file that you listed is not reviewed.'],
      ['The Repair block counts the round.', 'The Repair procedure counts the round.'],
      ['keep the hashes, and run the block again.', 'keep the hashes, and compare again.'],
      ['without the `RESULT` line of a block.', 'without a comparison that you completed in this turn and its `RESULT` line.'],
      ...(name === 'podori-egov' ? [['Apply version-specific security rules and code cases.', 'Apply version-specific security rules.']] : []),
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
    ['모바일 코드 다운로드 및 실행 금지 / 93', '(name in Appendix 1) / 93'],
    ['신뢰성이 보장된 구성요소 설치 / 100', '(name in Appendix 1) / 100'],
  ]);
  edit(`${egov}/versions/xml-security.md`, [['authentication service and stored credentials.', 'authentication service and stored authentication secrets.']]);

  // The directory refuses web addresses in an update, so sources keep only their name, publisher, version and date.
  const link = /\[([^\]]+)\]\(https:[^)\s]+\)/g;
  const sources = [
    [/^- CVE record format: https:.+$/gm, '- CVE record format: CVE Program, CVE Services documentation'],
    [/^- NVD API: https:.+$/gm, '- NVD API: NIST National Vulnerability Database, vulnerability API documentation'],
    [/^- OSV data exports: https:.+$/gm, '- OSV data exports: OSV project, data documentation'],
    [/^- CISA KEV catalog: https:.+$/gm, '- CISA KEV catalog: CISA, Known Exploited Vulnerabilities Catalog'],
    [/^- Ubuntu security data: https:.+$/gm, '- Ubuntu security data: Canonical, Ubuntu CVE reports'],
    ['These links identify maintenance sources', 'These names identify maintenance sources'],
  ];
  for (const name of ['podori', 'podori-doubt', 'podori-trap', 'podori-egov']) edit(`skills/${name}/references/advisory-preflight.md`,
    name === 'podori-egov' ? [...sources, [/^- KNVD feeds: https:.+$/gm, '- KNVD feeds: KISA, KNVD vulnerability feeds']] : sources);
  for (const name of ['podori', 'podori-egov']) {
    edit(`skills/${name}/references/lifecycle-and-cve.md`, [[/\[OWASP REST security\]\(https:[^)]+\)/g, 'The OWASP REST Security Cheat Sheet']]);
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
    [/^Each profile contains local code cases\.\n.+\n.+ for optional case tests\.$/gm, 'This package has no code cases. The podori GitHub repository has cases that can run.'],
    ['fetch source links', 'fetch sources'],
  ]);

  edit(`${egov}/offline-execution.md`, [['version profiles, templates, and illustrative cases.', 'version profiles, and templates.']]);
  edit('skills/podori-egov/README.en.md', [
    ['version-specific rules and code examples.', 'version-specific rules.'],
    ['Additional checks and local code cases for actual versions', 'Additional checks for actual versions'],
    ['\nBundled case tests do not replace target-project verification.', ''],
  ]);
  edit('skills/podori-egov/README.md', [
    ['버전별 규칙과 코드 사례도 함께 제공합니다.', '버전별 규칙도 함께 제공합니다.'],
    ['추가 점검과 로컬 코드 사례 |', '추가 점검 |'],
    [' 동봉한 사례의 테스트도 실제 프로젝트 검증을 대신하지 않습니다.', ''],
  ]);

  // The paths of the runtime files hold a package name that looks like an address, so give the file name only, and the class name for Java.
  const revisions = [
    [/\]\(https:\/\/github\.com\/eGovFramework\/([\w-]+)\/blob\/([\da-f]{40})\/[^)#]*?([\w-]+\.\w+)(?:#[^)]*)?\)/g,
      (_, repository, commit, file) => `]: eGovFramework \`${repository}\`, commit \`${commit}\`, ${file.endsWith('.java') ? `class \`${file.slice(0, -5)}\`` : `\`${file}\``}`],
    [/^- \[([^\]]+)\]: /gm, '- $1: '],
  ];
  edit(`${egov}/versions/5.x/rules.md`, [...revisions,
    ['Read [local cases](cases/ownership/README.en.md).\n', ''],
    ['\nThe common configuration sets `csrf=true`', `
For V54, compare the unique ID of the authenticated user with the owner in the stored record.
Write to that record only. Do not use an owner, write target, or attachment ID from the request in place of the stored value.
Test both the denials and a normal owner update in the project, through its real authentication, HTTP, and database layers.

The common configuration sets \`csrf=true\``],
  ]);
  const csrf = [' and [local cases](cases/csrf/README.en.md).', `.

For a confirmed X01 defect, set the \`csrf\` attribute of the eGov security configuration element to \`true\`. Keep every other attribute as it is.
A parser that a test uses to read the configuration must reject document type declarations and external entities.
Test requests with a missing, a forged, and a valid token in the project.`];
  const omitted = 'The full URI is in the same file in the podori GitHub repository.';
  const sessionMapping = ['such as `egovframework.com.sec.security.common.EgovSessionMapping`', 'of the common components, such as `EgovSessionMapping`'];
  edit(`${egov}/versions/3.x/rules.md`, [...revisions, sessionMapping, csrf,
    ['declares `egovframework.rte:egovframework.rte.fdl.security:3.10.0` and', 'has the group ID `egovframework.rte` and version `3.10.0`. It declares'],
    [/Its eGov namespace is `http:[^`]+`\./g, `Its eGov namespace URI ends in \`/schema/egov-security\`. ${omitted}`]]);
  edit(`${egov}/versions/4.x/rules.md`, [...revisions, sessionMapping, csrf,
    ['declares `org.egovframe.rte:org.egovframe.rte.fdl.security:4.0.0` and', 'has the group ID `org.egovframe.rte` and version `4.0.0`. It declares'],
    [/Its eGov namespace remains `http:[^`]+`\./g, `Its eGov namespace URI is the same as in 3.x and ends in \`/schema/egov-security\`. ${omitted}`]]);

  // The branch has no PRIVACY.md. The manifest's privacyPolicyUrl leads to the one on GitHub.
  edit('README.md', [
    ['See the [privacy policy](PRIVACY.md).', 'See the privacy policy in the GitHub repository.'],
    ['instructions, templates, example files, and two', 'instructions, templates, and two'],
    [/^- `podori-egov` includes small vulnerable and fixed code examples .+\n/gm, ''],
    ['[Source and documentation](', 'The skill documents name their sources without web addresses. The full addresses are in the same files in the GitHub repository.\n\n[Source and documentation]('],
    [/ `podori-egov`의 예제 코드는 .+? 실행할 수 있습니다\./g, ''],
    ['지침과 템플릿, 예제, 위의', '지침과 템플릿, 위의'],
    ['[개인정보처리방침](PRIVACY.md) · [문서](', '스킬 문서에는 출처의 웹 주소 없이 이름만 적었습니다. 전체 주소는 GitHub 저장소의 같은 파일에 있습니다. 개인정보처리방침도 GitHub 저장소에 있습니다.\n\n[문서]('],
  ]);
  console.log(git(['write-tree']).trim());
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
