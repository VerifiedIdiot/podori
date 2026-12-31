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

  const start = git(['show', 'HEAD:listing/anthropic/start.md']);
  for (const name of ['podori', 'podori-egov']) {
    edit(`skills/${name}/SKILL.md`, [
      // From step 1 to the end of the last shell block. The table and the rules after it stay.
      [/^1\. Before anything else, run the \*\*Start\*\* block[\s\S]+^```\n(?=\n {3}\| `RESULT`)/gm, () => start],
      ['Each line above it is a hash and a file that is not reviewed.', 'Each file that you listed is not reviewed.'],
      ['The Repair block counts the round.', 'The Repair procedure counts the round.'],
      ['keep the hashes, and run the block again.', 'keep the hashes, and compare again.'],
      ['without the `RESULT` line of a block.', 'without a comparison that you completed in this turn and its `RESULT` line.'],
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
  ]);
  edit(`${egov}/versions.md`, [
    ['Each profile contains local code cases.', 'The 5.x profile contains a local code case. The 3.x and 4.x profiles contain excerpts of a case, which cannot run.'],
    ['fetch source links', 'fetch sources'],
  ]);

  // The paths of the runtime files hold a package name that looks like an address, so give the file name only.
  const revisions = [
    [/\]\(https:\/\/github\.com\/eGovFramework\/([\w-]+)\/blob\/([\da-f]{40})\/[^)#]*?([\w-]+\.\w+)(?:#L(\d+)-L(\d+))?\)/g,
      (_, repository, commit, file, first, last) => `]: eGovFramework \`${repository}\`, commit \`${commit}\`, \`${file}\`${first ? `, lines ${first}-${last}` : ''}`],
    [/^- \[([^\]]+)\]: /gm, '- $1: '],
  ];
  edit(`${egov}/versions/5.x/rules.md`, revisions);
  const omitted = 'The full URI is in the same file in the podori GitHub repository.';
  const sessionMapping = ['such as `egovframework.com.sec.security.common.EgovSessionMapping`', 'of the common components, such as `EgovSessionMapping`'];
  edit(`${egov}/versions/3.x/rules.md`, [...revisions, sessionMapping,
    ['declares `egovframework.rte:egovframework.rte.fdl.security:3.10.0` and', 'has the group ID `egovframework.rte` and version `3.10.0`. It declares'],
    [/Its eGov namespace is `http:[^`]+`\./g, `Its eGov namespace URI ends in \`/schema/egov-security\`. ${omitted}`]]);
  edit(`${egov}/versions/4.x/rules.md`, [...revisions, sessionMapping,
    ['declares `org.egovframe.rte:org.egovframe.rte.fdl.security:4.0.0` and', 'has the group ID `org.egovframe.rte` and version `4.0.0`. It declares'],
    [/Its eGov namespace remains `http:[^`]+`\./g, `Its eGov namespace URI is the same as in 3.x and ends in \`/schema/egov-security\`. ${omitted}`]]);

  // The CSRF cases cannot run without the namespace URIs, so the package has excerpts of them.
  const excerpt = git(['show', 'HEAD:listing/anthropic/csrf-code.md']);
  for (const version of ['3.x', '4.x']) {
    const path = `${egov}/versions/${version}/cases/csrf`;
    edit(`${path}/code.md`, [[/^# \d\.x CSRF configuration case code\n[\s\S]+$/g, () => excerpt.replaceAll('VERSION', version)]]);
    edit(`${path}/README.en.md`, [
      ['Seven configuration assertions cover', 'In the complete case, seven configuration assertions cover'],
      [/^Use an existing JDK 17[\s\S]+?^```sh\n[\s\S]+?^```$/gm, () =>
        `The [case code](code.md) in this package holds only excerpts, without the namespace declarations and most of the test.
Do not compile or run them, and do not report a test result for them.
The complete files and the commands are in \`skills/podori-egov/references/versions/${version}/cases/csrf\` in the podori GitHub repository.`],
      ['Expected: vulnerable RED', 'Expected result of the complete case: vulnerable RED'],
    ]);
    edit(`${path}/README.md`, [
      ['7개 설정 검증 항목으로', '전체 사례는 7개 설정 검증 항목으로'],
      [/^이미 설치한 JDK 17[\s\S]+?^```sh\n[\s\S]+?^```$/gm, () =>
        `이 패키지의 [사례 코드](code.md)는 네임스페이스 선언과 테스트 대부분을 생략한 발췌본입니다.
컴파일하거나 실행하지 말고, 테스트 결과로 보고하지도 마세요.
전체 파일과 실행 명령은 podori GitHub 저장소의 \`skills/podori-egov/references/versions/${version}/cases/csrf\`에 있습니다.`],
      ['기대 결과: 취약본은', '전체 사례의 기대 결과: 취약본은'],
    ]);
  }

  const ownership = `${egov}/versions/5.x/cases/ownership`;
  edit(`${ownership}/README.en.md`, [[/^Use an existing JDK 17[\s\S]+?^```sh\n[\s\S]+?^```$/gm, () =>
    `Use Java 17 or later, with its compiler, that is already on the host.
Create the directory \`5.x\` in an approved temporary directory outside the project. Save each code block of the [case code](code.md) there, unchanged, in a file named after its heading.
In that directory, compile \`OwnershipCase.java\` and \`OwnershipTest.java\` for Java 17 as UTF-8, with all compiler warnings on and treated as errors.
Then run the class \`OwnershipTest\` there twice with a heap limit of 64 MB: first with the argument \`vulnerable\`, then with \`fixed\`.`]]);
  edit(`${ownership}/README.md`, [[/^이미 설치한 JDK 17[\s\S]+?^```sh\n[\s\S]+?^```$/gm, () =>
    `호스트에 이미 있는 Java 17 이상과 그 컴파일러를 사용합니다.
프로젝트 밖의 승인된 임시 디렉터리에 \`5.x\` 디렉터리를 만들고, [사례 코드](code.md)의 각 코드 블록을 제목과 같은 이름의 파일로 저장합니다. 코드는 수정하지 않습니다.
그 디렉터리에서 \`OwnershipCase.java\`, \`OwnershipTest.java\` 파일을 Java 17, UTF-8 기준으로 컴파일합니다. 컴파일러 경고를 모두 켜고 경고를 오류로 처리합니다.
이어서 힙을 64MB로 제한하고 \`OwnershipTest\` 클래스를 두 번 실행합니다. 첫 실행의 인자는 \`vulnerable\`, 두 번째 실행의 인자는 \`fixed\`입니다.`]]);

  // The branch has no PRIVACY.md. The manifest's privacyPolicyUrl leads to the one on GitHub.
  edit('README.md', [
    ['See the [privacy policy](PRIVACY.md).', 'See the privacy policy in the GitHub repository.'],
    ['Your agent can compile and run them with', 'The 3.x and 4.x examples are excerpts that do not run. Your agent can compile and run the 5.x example with'],
    ['[Source and documentation](', 'The skill documents name their sources without web addresses. The full addresses are in the same files in the GitHub repository.\n\n[Source and documentation]('],
    ['`podori-egov`의 예제 코드는 승인한', '`podori-egov`의 3.x·4.x 예제는 발췌본이라 실행할 수 없습니다. 5.x 예제 코드는 승인한'],
    ['[개인정보처리방침](PRIVACY.md) · [문서](', '스킬 문서에는 출처의 웹 주소 없이 이름만 적었습니다. 전체 주소는 GitHub 저장소의 같은 파일에 있습니다. 개인정보처리방침도 GitHub 저장소에 있습니다.\n\n[문서]('],
  ]);
  console.log(git(['write-tree']).trim());
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
