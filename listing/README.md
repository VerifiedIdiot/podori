# podori

Five security skills for AI coding agents, with support for Korean public-sector projects.

[한국어](#한국어) | English

- **Korean public-sector criteria:** `podori-egov` reviews eGovFrame 3.x, 4.x, and 5.x code against the 20 design and 49 implementation criteria in MOIS Notice 2025-1, Appendix 3. On request, it also checks the security controls of the National Intelligence Service (NIS) N2SF Security Guideline 1.0 that code and configuration can show. The copy of the guideline behind these checks was not compared with the official file of the National Cyber Security Center.
- **Closed networks:** The criteria, procedures, and templates are in the package, and a review does not look them up online. CVE data that you carry in works like data from the network. You provide the agent, model, and tools that your network allows.
- **Fixes checked by tests:** A fix counts as complete only after its security test and the normal-use tests pass. A check that did not run is reported as unverified.

## Try it

- `Review the authorization in this project with podori, fix confirmed issues, and run the tests.`
- `Review this eGovFrame project against MOIS Notice 2025-1, Appendix 3 with podori-egov. Do not change code.`
- `Check where this project's packages and container images come from with podori-doubt. Do not add or run them.`

## Skills

| Skill | Use |
|---|---|
| `podori` | Review application code, fix confirmed vulnerabilities, and run regression tests |
| `podori-egov` | Review and fix eGovFrame code against the bundled government criteria |
| `podori-doubt` | Inspect the origin and integrity of packages and container images without running them |
| `podori-trap` | Add decoys to your own app that record access by intruders. New honeypots stay off until you approve them |
| `podori-cve` | Update the public CVE data that the reviews compare dependencies with. Runs only when you call it |

## What it runs, sends, and fetches

- The package contains instructions, templates, example files, and two readable Python programs. Adding the plugin runs nothing on your computer.
- Your agent can also choose `podori` or `podori-egov` without your request, when a change affects authentication, authorization, input handling, secrets, external requests, dependencies, or security configuration. It then reviews only the files of the current task. It also writes `.podori/` in this case, unless you forbid file writes. It can choose `podori-doubt` when packages or images need a trust check.
- When `podori` or `podori-egov` runs, your agent uses Git in your project. It compares your files with a base commit and with the content hashes in `.podori/review.md` to find the files to review. The comparison itself changes no file and makes no commit.
- When you ask for a fix, your agent can edit the project and run its tests within the permissions you give. Review-only requests leave the code unchanged.
- `podori` and `podori-egov` write the base commit, the reviewed scope, content hashes, number of repair rounds, and findings to `.podori/` in your project, also for a review-only request, unless you forbid file writes. Commit `.podori/review.md` with the fix. Never commit `.podori/findings.md`, which holds vulnerability locations.
- A fix needs a Git repository with at least one commit. Without one, they only report the result of the review.
- After the first review, they review only content that changed and parts that you ask for and that were not reviewed yet. A vulnerability that the first review misses is not looked for again until related code changes. Ask for a full review to start over.
- **CVE update, uses the network:** When you call `podori-cve`, your agent runs `update_cves.py` of that skill with Python 3. It uses `curl` to get public vulnerability files over the network from three sources, and from no other address:
  - https://osv-vulnerabilities.storage.googleapis.com/ (OSV, operated by Google): one complete export each for JavaScript, Java, and Python packages, only for the kinds that your project uses. All three are about 280 MB.
  - https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json (CISA KEV, US government), about 2 MB.
  - https://knvd.krcert.or.kr/rss/security/notice and https://knvd.krcert.or.kr/rss/security/info (KISA KNVD, Korean public agency), less than 0.1 MB.
- **What the data is for:** OSV finds the affected versions, and the comparison runs only on your computer. CISA adds which of them are used in real attacks, and KISA adds its notices, both by CVE number. The KISA feeds hold only the newest notices, so no KISA mark does not mean that there is no notice.
- The update sends no code, package names, versions, or paths. The sources see your IP address and which of these files were requested. It stores the files in `.podori/cve` in your home folder, or in the folder that the variable `PODORI_CVE_DIR` names, and it replaces earlier files there only after it has checked the new ones. If CISA or KISA fails, the earlier data of that source stays. If OSV cannot be reached, it reads the files that you put into `.podori/cve/import`. It can also copy the stored files to a folder that you name, for a closed network.
- **CVE comparison, uses no network:** `podori`, `podori-egov`, `podori-doubt`, and `podori-cve` run `check_cves.py` with Python 3. It reads the files in your project that list dependencies, compares their versions with the stored data on your computer, and changes no file. Every result states the date of the data and what was not checked.
- Neither program adds software, starts other programs except `curl`, or runs in the background.
- `podori-doubt` can read from a registry or a cluster, but only from the ones that you approve.
- Only the package from the OpenAI plugin directory connects to an MCP server. That public, read-only server looks up only the MOIS Notice 2025-1 criteria, not the N2SF controls. It receives the search text and options that your agent sends, and it must not receive code, files, or secrets. The skills work without it.
- The skills send nothing to the developer. Your agent and its model provider process your code under their own terms. See the [privacy policy](PRIVACY.md).
- `podori-egov` includes small vulnerable and fixed code examples as reference. They are not deployed. Your agent can compile and run them with the Java compiler and runtime already on your computer, in a temporary directory outside the project that you approve.
- `podori-trap` works only on an app you operate. Decoy passwords, keys, and tokens are generated values that grant no access.

## Limits

podori does not certify software or replace an official audit, an NIS security review, or a legal compliance review. It cannot find every vulnerability. Its instructions do not block network access on their own.

podori is a personal project. It is not affiliated with or endorsed by any government agency, including the Korean Ministry of the Interior and Safety (MOIS), National Intelligence Service (NIS), Korea Internet & Security Agency (KISA), and National Police Agency.

[Source and documentation](https://github.com/VerifiedIdiot/podori/blob/main/README.en.md) · [Support](https://github.com/VerifiedIdiot/podori/issues) · [MIT](LICENSE)

## 한국어

AI 코딩 에이전트를 위한 보안 스킬 다섯 개입니다. 국내 공공 프로젝트를 지원합니다.

- **공공 기준:** `podori-egov`가 전자정부프레임워크 3.x·4.x·5.x 코드를 행정안전부고시 제2025-1호 별표 3의 설계 20개, 구현 49개 항목으로 점검합니다. 요청하면 국가정보원 N2SF 보안 가이드라인 1.0의 보안통제 중 코드와 설정에서 확인할 수 있는 항목도 점검합니다. N2SF 기준은 국가사이버안보센터의 공식 파일과 대조하지 않은 사본으로 만들었습니다.
- **폐쇄망:** 기준과 절차, 템플릿이 패키지에 들어 있어 점검 중에 온라인에서 찾지 않습니다. 에이전트와 모델, 도구는 망에서 허용된 것을 준비해야 합니다. 반입한 CVE 데이터도 네트워크로 받은 데이터와 똑같이 사용합니다.
- **테스트로 확인하는 수정:** 보안 테스트와 정상 기능 테스트를 모두 통과해야 수정이 끝난 것으로 봅니다. 실행하지 못한 검사는 미확인으로 보고합니다.

이렇게 요청하세요.

- `podori로 이 프로젝트의 권한 처리를 점검하고, 확인된 문제를 고친 뒤 테스트해줘`
- `podori-egov로 이 프로젝트를 행안부고시 제2025-1호 별표 3 기준으로 점검해줘. 코드는 고치지 마`
- `podori-doubt로 이 프로젝트의 패키지와 컨테이너 이미지 출처를 확인해줘. 추가하거나 실행하지 마`

요청하지 않아도 에이전트가 인증, 권한, 입력 처리, 비밀 값, 외부 요청, 의존성, 보안 설정을 바꾸는 작업에서 `podori`나 `podori-egov`를 스스로 고를 수 있습니다. 이때는 지금 작업의 파일만 점검하며, 파일을 쓰지 말라고 하지 않았으면 `.podori/`에도 기록합니다. 패키지나 이미지를 믿을 수 있는지 확인해야 할 때는 `podori-doubt`를 고를 수 있습니다.

`podori`나 `podori-egov`가 동작하면 에이전트가 프로젝트에서 Git을 사용합니다. 기준 커밋과 `.podori/review.md`의 내용 해시를 현재 파일과 비교해 점검할 파일을 찾습니다. 비교만으로 파일을 바꾸거나 커밋하지는 않습니다. 검토만 요청해도 프로젝트의 `.podori/`에 기준 커밋, 점검한 범위, 내용 해시, 수정 횟수, 점검 결과를 남깁니다. `.podori/review.md`는 수정과 함께 커밋하고, 취약점 위치가 든 `.podori/findings.md`는 커밋하지 마세요. 파일을 쓰지 말라고 요청하면 기록하지 않습니다. 코드를 고치려면 커밋이 하나 이상 있는 Git 저장소가 필요하며, 없으면 점검 결과만 알려 줍니다. 첫 점검 뒤에는 달라진 내용과 요청한 범위 중 아직 점검하지 않은 부분만 점검하므로, 첫 점검에서 놓친 취약점은 관련 코드가 바뀌기 전까지 다시 찾지 않습니다. 처음부터 다시 점검하려면 "전체 재점검"을 요청하세요.

수정을 요청하면 에이전트가 허용된 권한 안에서 코드를 고치고 테스트를 실행합니다. `podori-egov`의 예제 코드는 승인한 프로젝트 밖 임시 디렉터리에서 컴퓨터에 이미 있는 Java로 컴파일하고 실행할 수 있습니다. `podori-doubt`는 레지스트리나 클러스터를 조회할 수 있지만 승인한 곳만 조회합니다.

`podori-trap`은 직접 운영하는 앱에 침입자의 접근을 기록하는 허니팟을 추가합니다. 새 허니팟은 승인하기 전까지 꺼 둡니다. 디코이에 넣는 비밀번호, 키, 토큰은 새로 만든 값이며 실제 권한이 없습니다.

`podori-cve`를 호출하면 에이전트가 이 스킬의 `update_cves.py`를 Python 3로 실행합니다. 이 프로그램은 `curl`을 사용해 다음 세 곳의 주소에서만 공개 취약점 파일을 네트워크로 받습니다.

- https://osv-vulnerabilities.storage.googleapis.com/ (OSV, Google 운영): JavaScript, Java, Python 패키지의 전체 취약점 파일. 프로젝트에서 쓰는 종류만 받으며, 모두 받으면 약 280MB입니다.
- https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json (CISA KEV, 미국 정부): 약 2MB입니다.
- https://knvd.krcert.or.kr/rss/security/notice, https://knvd.krcert.or.kr/rss/security/info (KISA KNVD, 한국 공공기관): 0.1MB보다 작습니다.

취약한 버전은 OSV 데이터로 찾으며, 대조는 컴퓨터 안에서만 합니다. 찾은 항목에는 CVE 번호를 기준으로 실제 공격에 쓰였는지(CISA)와 KISA 공지를 공식 근거로 붙입니다. KISA 자료에는 최근 공지만 있으므로 표시가 없다고 해서 KISA 공지가 없다는 뜻은 아닙니다.

코드, 패키지 이름, 버전, 경로는 보내지 않습니다. 각 운영 기관에는 접속 IP와 어떤 파일을 요청했는지가 보입니다. 받은 파일은 홈 폴더의 `.podori/cve`나 `PODORI_CVE_DIR` 변수로 정한 폴더에 저장하고, 새 파일을 검증한 뒤에만 이전 파일을 교체합니다. CISA나 KISA 접속이 실패하면 그 출처는 이전 데이터를 유지합니다. OSV에 접속하지 못하면 사용자가 `.podori/cve/import`에 넣은 파일을 읽습니다. 폐쇄망으로 옮길 수 있게 저장된 파일을 지정한 폴더에 복사할 수도 있습니다.

`podori`, `podori-egov`, `podori-doubt`, `podori-cve`는 `check_cves.py`를 Python 3로 실행해 프로젝트의 의존성 목록 파일을 읽고, 저장된 데이터와 버전을 컴퓨터 안에서 대조합니다. 이 프로그램은 네트워크를 쓰지 않고 파일을 바꾸지 않습니다. 결과에는 데이터의 기준 시각과 확인하지 못한 항목을 항상 적습니다. 두 프로그램 모두 소프트웨어를 추가하거나 백그라운드에서 실행되지 않습니다.

패키지에는 지침과 템플릿, 예제, 위의 Python 프로그램 두 개만 있으며, 플러그인을 추가하는 것만으로 컴퓨터에서 실행되는 것은 없습니다. 스킬은 개발자에게 아무 정보도 보내지 않습니다. OpenAI 플러그인 디렉터리의 패키지만 행정안전부고시 제2025-1호 기준을 조회하는 공개 읽기 전용 MCP 서버에 연결합니다. N2SF 보안통제는 조회하지 않습니다. 이 서버는 에이전트가 보낸 검색어와 옵션을 받으며, 코드나 파일, 비밀 값을 보내면 안 됩니다. 스킬은 이 서버 없이도 동작합니다. 코드는 사용 중인 에이전트와 모델 제공자의 약관에 따라 처리됩니다. podori는 인증이나 공식 감리, 국가정보원 보안성 검토, 법적 준수 여부 판단을 대신하지 않습니다. 모든 취약점을 찾지는 못하며, podori의 지침만으로 네트워크가 차단되지는 않습니다.

podori는 행정안전부, 국가정보원, 한국인터넷진흥원(KISA), 경찰청을 포함한 모든 정부 기관과 관련이 없는 개인 프로젝트입니다.

[개인정보처리방침](PRIVACY.md) · [문서](https://github.com/VerifiedIdiot/podori/blob/main/README.md) · [문의](https://github.com/VerifiedIdiot/podori/issues)
