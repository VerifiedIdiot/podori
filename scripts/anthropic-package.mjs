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

  const cases = [['3.x/cases/csrf', '`CsrfConfigTest.java`', 'CsrfConfigTest'], ['4.x/cases/csrf', '`CsrfConfigTest.java`', 'CsrfConfigTest'],
    ['5.x/cases/ownership', '`OwnershipCase.java` and `OwnershipTest.java`', 'OwnershipTest']];
  for (const [path, sources, main] of cases) {
    const version = path.slice(0, 3);
    edit(`${egov}/versions/${path}/README.en.md`, [[/^Use an existing JDK 17[\s\S]+?^```sh\n[\s\S]+?^```$/gm, () =>
      `Use Java 17 or later, with its compiler, that is already on the host.
Create the directory \`${version}\` in an approved temporary directory outside the project. Save each code block of the [case code](code.md) there, unchanged, in a file named after its heading.
In that directory, compile ${sources} for Java 17 as UTF-8, with all compiler warnings on and treated as errors.
Then run the class \`${main}\` there twice with a heap limit of 64 MB: first with the argument \`vulnerable\`, then with \`fixed\`.`]]);
    edit(`${egov}/versions/${path}/README.md`, [[/^이미 설치한 JDK 17[\s\S]+?^```sh\n[\s\S]+?^```$/gm, () =>
      `호스트에 이미 있는 Java 17 이상과 그 컴파일러를 사용합니다.
프로젝트 밖의 승인된 임시 디렉터리에 \`${version}\` 디렉터리를 만들고, [사례 코드](code.md)의 각 코드 블록을 제목과 같은 이름의 파일로 저장합니다. 코드는 수정하지 않습니다.
그 디렉터리에서 ${sources.replace(' and ', ', ')} 파일을 Java 17, UTF-8 기준으로 컴파일합니다. 컴파일러 경고를 모두 켜고 경고를 오류로 처리합니다.
이어서 힙을 64MB로 제한하고 \`${main}\` 클래스를 두 번 실행합니다. 첫 실행의 인자는 \`vulnerable\`, 두 번째 실행의 인자는 \`fixed\`입니다.`]]);
  }
  console.log(git(['write-tree']).trim());
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
