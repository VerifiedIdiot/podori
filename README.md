# podori

Four security skills for AI coding agents, with support for Korean public-sector projects.

English first. 한국어 안내는 아래에 있습니다.

- **Korean public-sector criteria:** `podori-egov` reviews eGovFrame 3.x, 4.x, and 5.x code against the 20 design and 49 implementation criteria in MOIS Notice 2025-1, Appendix 3.
- **Closed networks:** The criteria, procedures, and templates are in the package, and a review does not look them up online. You provide the agent, model, and tools that your network allows.
- **Fixes checked by tests:** A fix counts as complete only after its security test and the normal-use tests pass. A check that did not run is reported as unverified.

## Try it

- `Review the authorization in this project with podori, fix confirmed issues, and run the tests.`
- `Review this eGovFrame project against MOIS Notice 2025-1, Appendix 3 with podori-egov. Do not change code.`
- `Check this project against N2SF with podori-egov. The institution classified this system as grade S. Do not change code.`
- `Check where this project's packages and container images come from with podori-doubt. Do not add or run them.`

## Skills

| Skill | Use |
|---|---|
| `podori` | Review application code, fix confirmed vulnerabilities, and run regression tests |
| `podori-egov` | Review and fix eGovFrame code against the bundled government criteria |
| `podori-doubt` | Inspect the origin and integrity of packages and container images without running them |
| `podori-trap` | Add decoys to your own app that record access by intruders. New traps stay off until you approve them |

On request, `podori-egov` also checks the security controls of the National Intelligence Service (NIS) N2SF Security Guideline 1.0 that code and configuration can show. Name the skill in the request, as in the example above. The copy of the guideline behind these checks was not compared with the official file of the National Cyber Security Center.

## What it runs, sends, and fetches

- The package contains instructions and templates. Adding the plugin runs nothing on your computer.
- Your agent can also choose `podori` or `podori-egov` without your request, when a change affects authentication, authorization, input handling, secrets, external requests, dependencies, or security configuration. It then reviews only the files of the current task. It also writes `.podori/` in this case, unless you forbid file writes. It can choose `podori-doubt` when packages or images need a trust check.
- When `podori` or `podori-egov` runs, your agent uses Git in your project. It compares your files with a base commit and with the content hashes in `.podori/review.md` to find the files to review. The comparison itself changes no file and makes no commit.
- When you ask for a fix, your agent can edit the project and run its tests within the permissions you give. Review-only requests leave the code unchanged.
- `podori` and `podori-egov` write the base commit, the reviewed scope, content hashes, number of repair rounds, and findings to `.podori/` in your project, also for a review-only request, unless you forbid file writes. Commit `.podori/review.md` with the fix. Never commit `.podori/findings.md`, which holds vulnerability locations.
- A fix needs a Git repository with at least one commit. Without one, they only report the result of the review.
- After the first review, they review only content that changed and parts that you ask for and that were not reviewed yet. A vulnerability that the first review misses is not looked for again until related code changes. Ask for a full review to start over.
- Advisory checks use a local snapshot that you provide. Without one, the CVE status of the dependencies is reported as unchecked. CVE data updates are only in the version in the GitHub repository.
- `podori-doubt` can read from a registry or a cluster, but only from the ones that you approve.
- This package has no MCP server.
- The skills send nothing to the developer. Your agent and its model provider process your code under their own terms. For the privacy policy, see the link on the listing page of the directory.
- `podori-trap` works only on an app you operate. Decoy passwords, keys, and tokens are generated values that grant no access.

## Limits

podori does not certify software or replace an official audit, an NIS security review, or a legal compliance review. It cannot find every vulnerability. Its instructions do not block network access on their own.

podori is a personal project. It is not affiliated with or endorsed by any government agency, including the Korean Ministry of the Interior and Safety (MOIS), National Intelligence Service (NIS), Korea Internet & Security Agency (KISA), and National Police Agency.

The skill documents name their sources without web addresses.

Source, documentation, and support: VerifiedIdiot/podori on GitHub. License: MIT.

## 한국어

AI 코딩 에이전트를 위한 보안 스킬 네 개입니다. 국내 공공 프로젝트를 지원합니다.

- **공공 기준:** `podori-egov`가 전자정부프레임워크 3.x·4.x·5.x 코드를 행정안전부고시 제2025-1호 별표 3의 설계 20개, 구현 49개 항목으로 점검합니다.
- **폐쇄망:** 기준과 절차, 템플릿이 패키지에 들어 있어 점검 중에 온라인에서 찾지 않습니다. 에이전트와 모델, 도구는 망에서 허용된 것을 준비해야 합니다.
- **테스트로 확인하는 수정:** 보안 테스트와 정상 기능 테스트를 모두 통과해야 수정이 끝난 것으로 봅니다. 실행하지 못한 검사는 미확인으로 보고합니다.

이렇게 요청하세요.

- `podori로 이 프로젝트의 권한 처리를 점검하고, 확인된 문제를 고친 뒤 테스트해줘`
- `podori-egov로 이 프로젝트를 행안부고시 제2025-1호 별표 3 기준으로 점검해줘. 코드는 고치지 마`
- `podori-egov로 이 프로젝트를 N2SF 기준으로 점검해줘. 이 시스템은 기관에서 S등급으로 분류했어. 코드는 고치지 마`
- `podori-doubt로 이 프로젝트의 패키지와 컨테이너 이미지 출처를 확인해줘. 추가하거나 실행하지 마`

요청하면 `podori-egov`가 국가정보원 N2SF 보안 가이드라인 1.0의 보안통제 중 코드와 설정에서 확인할 수 있는 항목도 점검합니다. 위 예시처럼 스킬 이름을 넣어 요청하세요. N2SF 기준은 국가사이버안보센터의 공식 파일과 대조하지 않은 사본으로 만들었습니다.

요청하지 않아도 에이전트가 인증, 권한, 입력 처리, 비밀 값, 외부 요청, 의존성, 보안 설정을 바꾸는 작업에서 `podori`나 `podori-egov`를 스스로 고를 수 있습니다. 이때는 지금 작업의 파일만 점검하며, 파일을 쓰지 말라고 하지 않았으면 `.podori/`에도 기록합니다. 패키지나 이미지를 믿을 수 있는지 확인해야 할 때는 `podori-doubt`를 고를 수 있습니다.

`podori`나 `podori-egov`가 동작하면 에이전트가 프로젝트에서 Git을 사용합니다. 기준 커밋과 `.podori/review.md`의 내용 해시를 현재 파일과 비교해 점검할 파일을 찾습니다. 비교만으로 파일을 바꾸거나 커밋하지는 않습니다. 검토만 요청해도 프로젝트의 `.podori/`에 기준 커밋, 점검한 범위, 내용 해시, 수정 횟수, 점검 결과를 남깁니다. `.podori/review.md`는 수정과 함께 커밋하고, 취약점 위치가 든 `.podori/findings.md`는 커밋하지 마세요. 파일을 쓰지 말라고 요청하면 기록하지 않습니다. 코드를 고치려면 커밋이 하나 이상 있는 Git 저장소가 필요하며, 없으면 점검 결과만 알려 줍니다. 첫 점검 뒤에는 달라진 내용과 요청한 범위 중 아직 점검하지 않은 부분만 점검하므로, 첫 점검에서 놓친 취약점은 관련 코드가 바뀌기 전까지 다시 찾지 않습니다. 처음부터 다시 점검하려면 "전체 재점검"을 요청하세요.

수정을 요청하면 에이전트가 허용된 권한 안에서 코드를 고치고 테스트를 실행합니다. 취약점 권고는 사용자가 준비한 로컬 스냅샷으로 확인하고, 스냅샷이 없으면 의존성의 CVE를 "확인하지 않음"으로 보고합니다. CVE 데이터 갱신은 GitHub 저장소 버전에만 있습니다. `podori-doubt`는 레지스트리나 클러스터를 조회할 수 있지만 승인한 곳만 조회합니다.

`podori-trap`은 직접 운영하는 앱에 침입자의 접근을 기록하는 허니팟을 추가합니다. 새 허니팟은 승인하기 전까지 꺼 둡니다. 디코이에 넣는 비밀번호, 키, 토큰은 새로 만든 값이며 실제 권한이 없습니다.

패키지에는 지침과 템플릿만 있으며, 플러그인을 추가하는 것만으로 컴퓨터에서 실행되는 것은 없습니다. 스킬은 개발자에게 아무 정보도 보내지 않습니다. 이 패키지에는 MCP 서버가 없습니다. 코드는 사용 중인 에이전트와 모델 제공자의 약관에 따라 처리됩니다. podori는 인증이나 공식 감리, 국가정보원 보안성 검토, 법적 준수 여부 판단을 대신하지 않습니다. 모든 취약점을 찾지는 못하며, podori의 지침만으로 네트워크가 차단되지는 않습니다.

podori는 행정안전부, 국가정보원, 한국인터넷진흥원(KISA), 경찰청을 포함한 모든 정부 기관과 관련이 없는 개인 프로젝트입니다.

스킬 문서에는 출처의 웹 주소 없이 이름만 적었습니다. 개인정보처리방침은 디렉터리 소개 페이지의 링크에서 볼 수 있습니다.

문서와 문의: GitHub의 VerifiedIdiot/podori. 라이선스: MIT.
