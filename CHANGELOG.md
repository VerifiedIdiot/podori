# 변경 이력

## 1.7.2

- **일부만 점검한 뒤 전체 점검을 요청하거나, `podori`로 점검한 뒤 `podori-egov`로 행정안전부 기준 점검을 요청하면 `NO CHANGED FILE`로 멈추던 문제 수정.** 이제 아직 점검하지 않은 부분만 한 번 점검함. 이미 점검한 범위를 다시 요청하면 전처럼 바로 멈추고, 수정 횟수 제한도 그대로임
- `.podori/review.md`의 `Scope`에 기준별로 점검한 범위를 기록(`podori = project; podori-egov = login` 형식). 이전 형식의 기록도 그대로 사용 가능
- 커밋이 없는 폴더에서는 점검만 하고 수정하지 못하는 이유를 처음부터 안내(`NO GIT COMMIT`). 코드를 고치려면 커밋이 하나 이상 있는 Git 저장소가 필요함
- Claude Code가 스킬에 넘긴 인자를 `SKILL.md`의 `$1`에 넣어 점검 명령 블록이 깨지던 문제 수정. 이전 버전에도 있던 문제이며, 명령 블록이 없는 Anthropic용 패키지에는 해당하지 않음
- 이미 점검한 내용이라 멈출 때는 열린 항목과 미룬 항목을 `.podori/findings.md`에서만 보고하고 소스를 다시 읽지 않음
- `podori`의 프로젝트 컨벤션 템플릿에서 깨진 링크 수정
- README를 실제 동작에 맞게 수정: 에이전트가 요청 없이 스킬을 고를 수 있는 경우와 그때의 점검 범위, N2SF 사본을 공식 파일과 대조하지 않은 사실, 모든 정부 기관과 관련이 없다는 내용, 한국어 안내에 빠져 있던 허니팟 설명과 한계
- Anthropic용 패키지: 3.x·4.x 네임스페이스 URI를 로컬 JAR의 XSD에서 확인하는 방법 안내, 5.x V54의 소유자 비교를 소유자만 수정할 수 있는 경우로 한정, 이름을 뺀 N2SF 통제 두 개를 부록에서 찾는 방법 안내
- Anthropic용 패키지의 `plugin.json`에서 `displayName`을 제외. 이 패키지에는 웹 주소가 없음
- Anthropic용 패키지: 스킬의 `description`과 README의 소개 글을 게시된 1.5.4와 같게 맞추고, 3.x·4.x의 CSRF 사례와 5.x의 소유자 전용 수정 사례를 버전별 `rules.md`에 글로 요약. N2SF 점검은 그대로이며 README에서 따로 안내. 디렉터리가 이름이나 소개 글을 이유로 1.7.2를 거절하면서 어느 글인지 알려 주지 않았고, 이 차이가 원인이라는 것은 추정임
- 행정안전부 69개·N2SF 274개 항목과 버전별 규칙 표는 그대로
- **제한:** `podori`가 나중에 바뀐 코드를 점검해 기록하면 `podori-egov`는 그 코드를 행정안전부 기준으로 점검하지 않았어도 점검한 것으로 봄. 에이전트 실행 테스트는 Claude Code에서 일곱 가지 상황을 두 번씩만 했고, 다른 에이전트와 모델에서는 하지 않음

### English

- **Fixed: a request for the whole project after a review of one part, or for the MOIS criteria with `podori-egov` after a review with `podori`, stopped with `NO CHANGED FILE`.** The review now covers the missing part, once. A repeated request for a reviewed scope still stops at once, and the limit on repair rounds does not change.
- `Scope` in `.podori/review.md` records the reviewed scope for each criteria name, such as `podori = project; podori-egov = login`. Earlier records still work.
- In a folder without a commit, the review now says from the start that it cannot fix code (`NO GIT COMMIT`). A fix needs a Git repository with at least one commit.
- Fixed: Claude Code put the arguments of a skill call in place of `$1` in `SKILL.md`, which broke the review command blocks. Earlier versions have this problem too. The Anthropic package has no command blocks, so it is not affected.
- When the review stops because the content is already reviewed, it reports the open and deferred items only from `.podori/findings.md` and does not read the source again.
- Fixed a broken link in the project conventions template of `podori`.
- The READMEs now match the actual behavior: when an agent can choose a skill without a request and what it then reviews, that the N2SF copy was not compared with the official file, and that podori is not affiliated with any government agency. The Korean text also has the honeypot description and two limits that only the English text had.
- Anthropic package: the 3.x and 4.x rules say how to find the namespace URI in the XSD of the local JAR, the owner comparison of V54 in 5.x applies only to owner-only updates, and the N2SF table says where to find the two control names that it leaves out.
- In the Anthropic package, `plugin.json` has no `displayName`. The package has no web address.
- Anthropic package: the skill descriptions and the introduction in the README are the same as in the published 1.5.4, and `rules.md` of each version describes its code case in words: CSRF in 3.x and 4.x, and owner-only updates in 5.x. The N2SF check does not change, and the README covers it separately. The directory refused 1.7.2 for its name or listing text and did not say which text, so that this difference was the cause is a guess.
- The 69 MOIS criteria, the 274 N2SF controls, and the rule tables for each version do not change.
- **Limit:** When `podori` reviews and records a later change, `podori-egov` treats that code as reviewed, although nobody checked it against the MOIS criteria. The agent tests cover seven situations, each with two requests, in Claude Code only. Other agents and models were not tested.

## 1.7.1

- Anthropic 플러그인 디렉터리가 1.7.0 업데이트를 `.py` 파일 때문에 거절해(Verified 조직만 제출 가능) Anthropic용 패키지에서 `podori-cve`와 모든 프로그램을 제외. 이 패키지에는 문서와 아이콘만 있음. **CVE 데이터 갱신과 의존성 버전 대조는 GitHub에서 설치한 플러그인과 OpenAI용 ZIP에만 있음**
- Anthropic용 패키지의 점검은 사용자가 준비한 로컬 취약점 스냅샷을 사용하고, 스냅샷이 없으면 의존성의 CVE를 "확인하지 않음"으로 보고
- Anthropic용 패키지의 `plugin.json`과 README에서 웹 주소와 링크를 모두 제외하고, `plugin.json`에 소개 페이지의 표시 이름 `Podori`를 `displayName`으로 추가. `podori-egov` README의 code block을 목록과 문장으로 변경. 1.6.2가 이 표현들 때문에 거절됨
- 디렉터리가 이름이나 소개 문구를 이유로 업데이트를 거절하면서 어느 값인지 알려 주지 않아, Anthropic용 패키지의 플러그인 `description`을 게시 중인 1.5.4와 같은 문장으로 되돌림
- Anthropic용 패키지의 5.x `rules.md`에서 주소로 읽힐 수 있는 표현을 글로 풀어 씀. 디렉터리가 거절한 표현을 알려 주지 않아 통과한 3.x·4.x 규칙과 비교해 추정함
- 행정안전부 69개·N2SF 274개 항목과 버전별 규칙 표는 그대로. GitHub에서 설치하는 플러그인의 스킬과 OpenAI용 ZIP은 버전 표기만 변경
- 패키지 테스트가 Anthropic용 패키지의 모든 파일에서 허용 형식 밖의 파일, 웹 주소, code block을 예외 없이 확인
- README를 한국어와 영어 모두 다시 정리. 설치 방법과 요청 예시를 앞에 두고, 긴 표와 세부 절차는 `docs/`의 문서(에이전트별 설치, 점검 기록과 재점검, CVE 데이터, 허니팟, 격리 방식)로 옮김
- 한국어 문서의 용어를 업계에서 쓰는 말로 통일: 함정→허니팟, 미끼→디코이, 합성 계정→테스트 계정, 추론 강도→reasoning effort 등. 전체 목록은 `docs/glossary.md`에 있음
- 배너의 "함정"을 "허니팟"으로 변경

### English

- The Anthropic plugin directory refused the 1.7.0 update for its `.py` files, which only a verified organization may submit. The Anthropic package no longer has `podori-cve` or any program, only documents and the icon. **CVE data updates and the comparison of dependency versions are only in the plugin from GitHub and the OpenAI ZIP.**
- In the Anthropic package, a review uses a local advisory snapshot that you provide. Without one, it reports the CVE status of the dependencies as unchecked.
- In the Anthropic package, `plugin.json` and the README have no web addresses or links, and `plugin.json` has the name on the listing, `Podori`, as `displayName`. The `podori-egov` READMEs have lists and sentences instead of code blocks. The directory refused 1.6.2 for them.
- In the Anthropic package, the plugin `description` is the same as in the published 1.5.4 again, because the directory refused an update for its name or listing text and did not say which value.
- In the Anthropic package, the 5.x `rules.md` describes in words what can be read as an address. The directory did not name the text that it refused, so this is a guess from a comparison with the 3.x and 4.x rules, which passed.
- The 69 MOIS criteria, the 274 N2SF controls, and the rule tables for each version do not change. The skills of the plugin from GitHub and the OpenAI ZIP change only in their version number.
- The package test checks every file of the Anthropic package for file types that are not allowed, web addresses, and code blocks, without exceptions.
- The Korean and English READMEs are reorganized. They start with the install commands and example requests. Long tables and detailed procedures moved to `docs/`: install by agent, review record, CVE data, honeypots, and isolation options.
- The Korean documents use common industry terms. The list is in `docs/glossary.md` (Korean). In English, user-facing text says "honeypot" instead of "trap".
- The banner says "허니팟" (honeypot) instead of "함정" (trap).

## 1.7.0

- 새 스킬 `podori-cve` 추가. 부르면 추가 확인 없이 OSV(npm·Maven·PyPI), CISA KEV, KISA KNVD의 공개 데이터를 받아 `~/.podori/cve`에 저장. 프로젝트에서 쓰는 생태계만 받고, 바뀌지 않은 OSV 파일은 다시 받지 않음. 코드, 패키지 이름, 버전은 보내지 않음
- 취약한 버전은 OSV(Google 운영, 형식은 OpenSSF 관리)로 찾고, CISA(미국 정부)의 실제 공격 여부와 KISA(한국 공공기관)의 공지 제목·해결 버전을 CVE 번호로 연결해 공식 근거로 표시. CISA와 KISA 자료만으로 취약하다고 판정하지 않음
- CISA나 KISA 접속이 실패해도 OSV는 갱신. 실패한 출처는 이전 데이터를 유지하고 이유와 날짜를 표시
- 폐쇄망에서도 같은 `podori-cve`로 반입 폴더의 파일을 검증해 저장. 반입용 파일은 인터넷망의 `podori-cve`로 내보냄
- `podori`·`podori-egov`·`podori-doubt`가 저장된 데이터로 의존성 버전을 대조하고 기준 시각을 항상 표시. 점검 중에는 네트워크를 쓰지 않으며, 데이터가 없거나 7일을 넘으면 점검을 계속하고 `podori-cve` 실행을 안내
- 버전 대조는 에이전트의 판단이 아니라 Python 표준 라이브러리만 쓰는 스크립트로 수행. 확인하지 못한 의존성과 생태계를 "취약점 없음"과 구분
- 새 CVE 데이터가 있어도 바뀌지 않은 코드는 다시 점검하지 않고 의존성 버전만 대조
- 두 디렉터리용 패키지에도 `podori-cve`와 대조 스크립트를 포함. 네트워크로 받는 주소와 저장 위치를 디렉터리용 README와 개인정보처리방침에 명시
- Anthropic용 패키지에서 웹 주소는 `README.md`, `plugin.json`, `skills/podori-cve/scripts/update_cves.py`에만 있음. `update_cves.py`의 주소는 OSV 세 개, CISA KEV 한 개, KISA 두 개이며, `podori-cve`가 데이터를 받는 데 필요함. 패키지 테스트가 이 여섯 개만 예외로 허용
- 샌드박스 MCP 패키지의 간접 의존성 `cross-spawn`을 7.1.2로 업데이트
- **제한:** KISA RSS에는 최근 공지만 10건씩 있어, 표시가 없어도 KISA 공지가 없다는 뜻은 아님. `pom.xml`만 있으면 간접 의존성은 확인하지 못함. npm·Maven·PyPI 외의 생태계와 컨테이너 OS 패키지는 대조하지 않음. 에이전트로 스킬을 실행하는 테스트는 하지 않음

### English

- New skill `podori-cve`. When you call it, it gets public data from OSV (npm, Maven, and PyPI), CISA KEV, and KISA KNVD without another confirmation and stores it in `~/.podori/cve`. It downloads only the ecosystems that the project uses, and does not download an unchanged OSV file again. It sends no code, package names, or versions.
- OSV (operated by Google, format maintained by the OpenSSF) finds the affected versions. By CVE number, the result adds official evidence: use in real attacks from CISA (US government), and notice titles and fixed versions from KISA (Korean public agency). CISA and KISA data alone never makes a version affected.
- If CISA or KISA fails, OSV is still updated. The failed source keeps its earlier data, and the result states the reason and the date.
- In a closed network, the same `podori-cve` checks the files in the import folder and stores them. `podori-cve` on a connected computer exports these files.
- `podori`, `podori-egov`, and `podori-doubt` compare dependency versions with the stored data and always show its date. A review uses no network for this. If there is no data, or it is more than 7 days old, the review continues and tells you to run `podori-cve`.
- A script that uses only the Python standard library compares the versions, not the judgment of the agent. Dependencies and ecosystems that were not checked are kept apart from "no vulnerabilities".
- New CVE data leads only to another comparison of dependency versions, not to another review of unchanged code.
- Both directory packages include `podori-cve` and the comparison script. The directory README and the privacy policy state the network addresses and the storage location.
- In the Anthropic package, only `README.md`, `plugin.json`, and `skills/podori-cve/scripts/update_cves.py` have web addresses. `update_cves.py` has three for OSV, one for CISA KEV, and two for KISA, which `podori-cve` needs to get the data. The package test allows only these six as exceptions.
- The indirect dependency `cross-spawn` of the sandbox MCP package is now 7.1.2.
- **Limit:** The KISA feeds hold only the 10 newest entries each, so no KISA mark does not mean that KISA has no notice. With only a `pom.xml`, indirect dependencies are not checked. Ecosystems other than npm, Maven, and PyPI, and OS packages in containers, are not compared. The skills were not tested with an agent.

## 1.6.2

- Anthropic 플러그인 디렉터리가 1.6.1 업데이트를 3.x·4.x CSRF 사례 파일 때문에 거절해("download, web address, or link") Anthropic용 패키지에서 `podori-egov`의 3.x·4.x·5.x 코드 사례를 모두 제외. **이 패키지에는 예제 코드가 없으며,** 실행할 수 있는 사례는 GitHub 저장소에 있음
- 사례 중 점검과 수정에 필요한 내용은 Anthropic용 패키지의 버전별 `rules.md`에 추가: 3.x·4.x의 `csrf` 설정 수정 방법과 토큰 시험, 5.x의 저장된 소유자·대상 기준 권한 확인과 시험
- Anthropic용 패키지의 5.x `rules.md`에서 출처를 Java 파일 이름과 줄 번호 대신 클래스 이름으로 표시
- 행정안전부 69개·N2SF 274개 항목과 버전별 규칙 표는 그대로. GitHub에서 설치하는 플러그인과 OpenAI용 ZIP은 버전 표기만 변경
- 패키지 테스트가 Java 파일 이름, 저장소 경로, DTD 표기와 주소처럼 보이는 메서드 호출도 확인

### English

- The Anthropic plugin directory refused the 1.6.1 update for the files of the 3.x and 4.x CSRF cases ("download, web address, or link"), so the Anthropic package no longer has the 3.x, 4.x, and 5.x code cases of `podori-egov`. **This package has no example code.** The cases that can run are in the GitHub repository.
- In the Anthropic package, the `rules.md` of each version now has what a review or fix needs from the cases: for 3.x and 4.x, how to correct the `csrf` setting and which tokens to test, and for 5.x, authorization against the stored owner and target, with its tests.
- In the Anthropic package, the 5.x `rules.md` names its sources by class instead of by Java file name and line numbers.
- The 69 MOIS criteria, the 274 N2SF controls, and the rule tables for each version do not change. Plugins installed from GitHub and the OpenAI ZIP change only in their version number.
- The package test now also checks for Java file names, repository paths, the term DTD, and method calls that look like addresses.

## 1.6.1

- Anthropic 플러그인 디렉터리가 1.6.0 업데이트를 웹 주소 때문에 거절해("download, web address, or link") Anthropic용 패키지에서 `README.md`와 `plugin.json`을 뺀 모든 파일의 웹 주소를 제거. 출처는 문서 이름과 발행 기관, 버전, 커밋으로 표시하며, 전체 주소는 GitHub 저장소의 같은 파일에 있음
- Anthropic용 패키지의 3.x·4.x CSRF 사례는 핵심 설정과 코드만 발췌해 제공. XML 네임스페이스 선언에 주소가 필요해 생략했으며, **이 패키지에서는 두 사례를 실행할 수 없음.** 실행할 수 있는 전체 파일은 GitHub 저장소에 있음
- Anthropic용 패키지에서 `PRIVACY.md`를 제외. `plugin.json`의 개인정보처리방침 주소는 그대로 GitHub 문서를 가리킴
- Anthropic용 패키지의 3.x·4.x `rules.md`에서 주소이거나 주소처럼 보이는 이름을 생략: eGov 네임스페이스 URI의 앞부분, 실행환경 보안 모듈의 아티팩트 ID, `EgovSessionMapping`의 Java 패키지 이름. 그룹 ID, 버전, 클래스 이름은 유지
- 행정안전부 69개·N2SF 274개 항목과 버전별 규칙 표는 그대로. GitHub에서 설치하는 플러그인과 OpenAI용 ZIP은 버전 표기만 변경
- 패키지 테스트가 웹 주소도 확인하고, 주소처럼 보이는 Java 패키지 이름에 두었던 예외를 제거

### English

- The Anthropic plugin directory refused the 1.6.0 update for web addresses ("download, web address, or link"), so the Anthropic package no longer has web addresses in any file except `README.md` and `plugin.json`. Sources are given by document name, publisher, version, and commit. The full addresses are in the same files in the GitHub repository.
- In the Anthropic package, the 3.x and 4.x CSRF cases are now excerpts of the main configuration and code. They leave out the XML namespace declarations, which need addresses, so **these two cases cannot run from this package.** The complete files are in the GitHub repository.
- The Anthropic package no longer contains `PRIVACY.md`. The privacy policy address in `plugin.json` still leads to the document on GitHub.
- In the Anthropic package, the 3.x and 4.x `rules.md` leave out names that are or look like addresses: the first part of the eGov namespace URI, the artifact ID of the runtime security module, and the Java package name of `EgovSessionMapping`. The group ID, version, and class name stay.
- The 69 MOIS criteria, the 274 N2SF controls, and the rule tables for each version do not change. Plugins installed from GitHub and the OpenAI ZIP change only in their version number.
- The package test now also checks for web addresses, and no longer has exceptions for Java package names that look like addresses.

## 1.6.0

- `podori-egov`에 국가정보원 국가 망 보안체계(N2SF) 보안 가이드라인 1.0의 보안통제 점검을 추가. 부록 1의 274개 중 코드·설정에서 확인할 수 있는 39개와 일부만 확인할 수 있는 92개의 점검 방법과 검증 기준을 제공하고, 나머지 143개는 코드로 확인할 수 없는 항목으로 구분
- 요청했거나 프로젝트에 근거가 있을 때만 N2SF 기준을 읽음. C/S/O 등급을 추정하지 않으며, 등급이 없으면 등급에 따라 달라지는 판정은 확인하지 못함으로 둠
- 행정안전부 기준과 겹치는 항목을 연결하고 같은 결함은 한 번만 보고
- Anthropic용 패키지는 디렉터리가 거절할 수 있는 말("다운로드", "설치")이 든 통제 항목 이름 두 개(`N2SF-MD-1`, `N2SF-IN-12`)를 빼고 번호와 페이지만 표시
- **제한:** 국가사이버안보센터의 공식 파일과 대조하지 못한 사본으로 작성. 에이전트로 실행해 테스트하지 않음. 점검 결과는 인증이나 국가정보원 보안성 검토를 대신하지 않음
- `podori-sandbox`에 찾은 권한 우회·입력 검증 취약점을 샌드박스 안의 앱에 실제 요청을 보내 확인하는 절차 추가. 고치기 전에 공격이 통하는지, 고친 뒤 같은 요청이 막히고 정상 요청은 성공하는지 같은 승인으로 확인
- 실행할 수 있는 예제 `examples/attack-check` 추가. 앱이 뜨지 않은 경우와 수정 전에 공격이 통하지 않은 경우를 수정 성공과 구분하며, 샌드박스 CI가 `runc`·gVisor·Kata에서 실행
- MCP 안내서에 데이터베이스가 필요한 앱에서 되는 것과 안 되는 것을 추가. MCP 도구와 격리 통제는 그대로

### English

- `podori-egov` can now check security controls of the National Intelligence Service N2SF (National Network Security Framework) Security Guideline 1.0. Of the 274 controls in Appendix 1, it gives checks and verification targets for 39 that code and configuration can show and 92 that they show in part. It lists the other 143 as not visible in code.
- The skill reads the N2SF criteria only on request or with evidence in the project. It never estimates a C/S/O grade. Without a grade, every result that depends on it stays unverified.
- Controls that overlap with the MOIS criteria are linked, and one defect is reported once.
- The Anthropic package leaves out the names of two controls (`N2SF-MD-1`, `N2SF-IN-12`) that contain words its directory can refuse ("다운로드", download, and "설치", install), and shows only their ID and page.
- **Limit:** The criteria come from a copy that we could not compare with the official file of the National Cyber Security Center. No agent run has tested them. A result does not replace a certification or the security review of the National Intelligence Service.
- `podori-sandbox` has a procedure that confirms a found authorization bypass or input-validation vulnerability with real requests to the app inside the sandbox. With one approval, it checks that the attack works before the fix, and that the same request is refused and normal requests work after it.
- Added the runnable example `examples/attack-check`. It separates a successful fix from an app that did not start and from an attack that did not work before the fix. The sandbox CI runs it with `runc`, gVisor, and Kata.
- The MCP guide now says what works and what does not for apps that need a database. The MCP tools and isolation controls do not change.

## 1.5.4

- Anthropic 플러그인 디렉터리의 자동 심사가 1.5.3도 거절해("Files with commands or web addresses") Anthropic용 패키지에서 `JDK`라는 말을 모두 "Java"로 변경. 지적된 5개 파일에 공통으로 있고 심사 목록에서 그보다 앞선 스킬 파일에는 없는 말이 `JDK`뿐이어서 원인으로 추정했으며, 심사 결과로 확인된 것은 아님
- GitHub에서 설치하는 플러그인과 OpenAI용 ZIP에서도 `versions.md`와 디렉터리용 README의 같은 표현을 변경. 사례 README의 명령은 그대로
- 패키지 테스트가 `JDK`, `SDK` 같은 개발 도구 이름을 확인

### English

- The automated review of the Anthropic plugin directory also refused 1.5.3 ("Files with commands or web addresses"), so the Anthropic package now says "Java" everywhere instead of `JDK`. We assume that `JDK` was the cause: it is the only word that all five reported files share and that no skill file before them in the review list has. The review has not confirmed this.
- The same wording changes in `versions.md` and the directory README also apply to plugins installed from GitHub and to the OpenAI ZIP. The commands in the case READMEs do not change.
- The package test checks for names of development tools such as `JDK` and `SDK`.

## 1.5.3

- Anthropic 플러그인 디렉터리의 자동 심사가 1.5.2의 문구를 거절해("Commands in the plugin's text") Anthropic용 패키지에서 셸 블록, 명령, 변수, 패키지 매니저 이름, 설정·자격 증명 파일 이름을 제거
- Anthropic용 패키지의 `podori`·`podori-egov`는 Start·Repair·Close를 셸 블록 대신 글로 쓴 절차로 제공하며, 에이전트가 직접 Git으로 비교. 바뀐 파일만 점검, 수정 최대 2회, 비교 실패 보고, `.podori/review.md` 형식은 그대로
- GitHub에서 설치하는 플러그인과 OpenAI용 ZIP은 셸 블록을 계속 사용. 그 밖의 문서는 뜻을 유지하며 표현만 수정
- `podori`·`podori-egov`의 Start·Repair·Close 셸 블록이 Git 비교나 해시 계산에 실패했을 때 `NO CHANGED FILE`을 출력할 수 있던 문제 수정. 이제 `COMPARISON FAILED`를 출력하고 0이 아닌 코드로 종료
- **제한:** 글로 쓴 절차는 `podori`를 Claude Code(Sonnet 5.6)로 5회만 테스트함. 비교 실패 시 코드를 고치지 말라는 문장은 그 뒤에 추가해 테스트하지 않음. 셸 블록과 달리 에이전트가 단계를 빠뜨리거나 해시를 잘못 적을 수 있음
- 디렉터리용 README에 에이전트가 Git으로 비교하고 `.podori/`에 기록하는 동작을 명시. 개인정보처리방침은 표현만 수정
- `scripts/package-skills.sh`가 `listing/anthropic/`의 절차를 `plugin` 브랜치에만 넣고, 바꿀 원문을 찾지 못하면 실패
- 패키지 테스트가 디렉터리의 문구 규칙을 확인. 공식 단어 목록이 없어 공개된 종류와 예시로 작성

### English

- The automated review of the Anthropic plugin directory refused text in 1.5.2 ("Commands in the plugin's text"). The Anthropic package no longer has shell blocks, commands, variables, package manager names, or names of settings and credentials files.
- In the Anthropic package, `podori` and `podori-egov` describe Start, Repair, and Close in words instead of shell blocks, and the agent compares the files with Git itself. They still review only changed files, make at most two repair rounds, report a failed comparison, and use the same `.podori/review.md` format.
- Plugins installed from GitHub and the OpenAI ZIP keep the shell blocks. Other documents change only in wording, not in meaning.
- Fixed the Start, Repair, and Close shell blocks of `podori` and `podori-egov`, which could print `NO CHANGED FILE` when a Git comparison or hash calculation failed. They now print `COMPARISON FAILED` and exit with a nonzero code.
- **Limit:** The written procedure has had only five test runs, with `podori` in Claude Code (Sonnet 5.6). The rule not to edit code after a failed comparison was added later and is not tested. Unlike with the shell blocks, an agent can skip a step or record a wrong hash.
- The directory README now says that the agent compares files with Git and writes to `.podori/`. The privacy policy changes only in wording.
- `scripts/package-skills.sh` puts the procedure from `listing/anthropic/` only into the `plugin` branch, and fails if it does not find the text to replace.
- The package test checks the text rules of the directory. There is no official word list, so the test uses the published kinds and examples.

## 1.5.2

- Anthropic 플러그인 디렉터리의 자동 심사가 1.5.1의 아이콘을 거절해 Anthropic용 패키지의 구성을 변경: 아이콘을 `.claude-plugin/icon.png`에 두고 루트 `plugin.json`을 제외. 심사 결과에 아이콘을 가리키는 파일이 나오지 않아 정확한 원인은 확인하지 못함
- GitHub에서 설치하는 플러그인과 OpenAI용 ZIP의 구성은 그대로. 스킬 내용도 버전 표기 외에는 그대로
- `scripts/package-skills.sh`의 ZIP은 OpenAI용, 브랜치는 Anthropic용으로 구분
- 패키지 테스트가 Anthropic용 패키지의 이미지가 아이콘 하나뿐인지, `.claude-plugin/plugin.json`의 `icon` 외에 이미지나 폰트 파일명을 적은 곳이 없는지 확인

### English

- The automated review of the Anthropic plugin directory refused the icon in 1.5.1, so the Anthropic package has a new layout: the icon is at `.claude-plugin/icon.png`, and the root `plugin.json` is left out. The review did not say which file points to the icon, so the exact cause is not confirmed.
- Plugins installed from GitHub and the OpenAI ZIP keep their layout. The skills change only in their version number.
- `scripts/package-skills.sh` now builds the ZIP for OpenAI and the branch for Anthropic.
- The package test checks that the icon is the only image in the Anthropic package and that nothing except `icon` in `.claude-plugin/plugin.json` names an image or font file.

## 1.5.1

- Anthropic 플러그인 디렉터리가 허용하지 않는 Java·XML 파일을 패키지에서 제거: `podori-egov`의 3.x·4.x CSRF, 5.x 소유권 사례 코드를 각 사례의 `code.md`에 코드 블록으로 제공. 코드 내용은 그대로
- 사례를 실행하려면 코드 블록을 임시 디렉터리에 파일로 저장한 뒤 README의 명령을 실행
- `podori`·`podori-egov`의 시작 명령이 `SKILL.md`를 셸에 넘기지 않음. 에이전트가 문서의 Start·Repair·Close 블록을 읽고 그대로 실행. 수정 최대 2회와 기록 파일 형식은 그대로
- Start 블록은 파일을 바꾸지 않으므로 `read` 모드를 대신함. 중단된 수정의 횟수는 Start가 아니라 Repair 블록이 저장
- 비교 명령이 중간에 실패하면 `NO CHANGED FILE` 대신 `COMPARISON FAILED`를 출력
- **제한:** Codex `gpt-6-luna` medium에서 끝까지 완료하는 비율이 1.5.0보다 낮음. high 권장. 결과는 README에 기재
- 패키지 테스트가 디렉터리의 파일 규칙을 확인: 확장자와 파일 이름, `#!`, 텍스트 인코딩, JSON 키, 이미지를 뺀 합계 500 KiB, 문서가 패키지 파일을 셸이나 인터프리터에 넘기는 명령

### English

- The package no longer contains Java and XML files, which the Anthropic plugin directory does not accept. The `podori-egov` case code for 3.x and 4.x CSRF and 5.x ownership is now in code blocks in the `code.md` of each case. The code itself is unchanged.
- To run a case, save its code blocks as files in a temporary directory, then run the commands in its README.
- The start command of `podori` and `podori-egov` no longer passes `SKILL.md` to a shell. The agent reads the Start, Repair, and Close blocks in the document and runs them as written. The limit of two repair rounds and the record file format do not change.
- The Start block changes no file, so it replaces the `read` mode. The Repair block, not Start, saves the round of an interrupted repair.
- If the comparison fails partway, the result is `COMPARISON FAILED`, not `NO CHANGED FILE`.
- **Limit:** with Codex `gpt-6-luna` at medium effort, fewer runs finish than with 1.5.0. Use high. The README has the results.
- The package test checks the directory's file rules: extensions and file names, `#!`, text encoding, JSON keys, a 500 KiB total without images, and commands in documents that pass a package file to a shell or interpreter.

## 1.5.0

- `podori`·`podori-egov`가 자기 수정 결과를 계속 다시 점검하던 문제 수정: 점검한 파일의 내용 해시를 대상 저장소의 `.podori/review.md`에 남기고, 내용이 달라진 파일만 점검
- 새 문제는 변경마다 한 번만 찾고, 고친 뒤에는 고친 항목만 확인. 수정은 최대 두 번이며 횟수는 세션이나 에이전트가 바뀌어도 이어짐
- 점검·재개·중단을 `SKILL.md`의 시작 명령 하나가 출력하는 결과로 결정. 비교하지 못했으면 점검했다고 하지 않으며, 코드가 그대로인 재시작은 수정 횟수에 넣지 않음
- `.podori/review.md`는 수정과 함께 커밋하고, 취약점 위치가 든 `.podori/findings.md`는 커밋하지 않음
- 변경과 관련 없는 기존 문제는 고치지 않고 결과 맨 위에 알림
- 자동 호출을 보안 관련 변경으로 한정. podori의 수정, 포맷만 바꾼 변경, 이미 기록된 내용에는 호출하지 않음
- **제한:** 첫 점검에서 놓친 취약점은 관련 코드가 바뀌기 전까지 다시 찾지 않음. 처음부터 다시 점검하려면 "전체 재점검"을 요청
- `project-security-rules.md`를 프로젝트에 복사해 쓰고 있다면 새 내용으로 교체 필요
- `podori-egov`의 권고 출처에 KNVD 추가
- 플러그인 설명과 다섯 스킬의 문구를 명확하게 수정: 방어 목적, 함정 위치를 사용자에게 알리는 규칙, 에이전트 설정을 바꾸지 않는 규칙, 의도적으로 취약한 예시 표시
- `podori-sandbox`의 완료 규칙이 승인된 프로젝트 실행을 빠뜨리던 모순 수정
- Anthropic·OpenAI 플러그인 디렉터리용 등록 정보와 아이콘, 개인정보처리방침 추가
- `scripts/package-skills.sh`가 디렉터리용 ZIP과 브랜치를 같은 내용으로 생성. 별도 MCP가 필요한 `podori-sandbox`는 제외하며, GitHub에서 설치하면 그대로 포함

### English

- `podori` and `podori-egov` no longer keep reviewing their own fixes. They store content hashes of the reviewed files in `.podori/review.md` in the target repository and review only the files whose content differs.
- A review searches for new findings once per change. After a fix, it checks only that fix. It makes at most two repair rounds, and the count continues across sessions and agents.
- One start command in `SKILL.md` prints whether to review, resume, or stop. Content that it did not compare is never called reviewed, and a restart without a code change does not use up a repair round.
- Commit `.podori/review.md` with the fix. Never commit `.podori/findings.md`, which holds vulnerability locations.
- An existing problem that the change did not cause is reported at the top of the result, not fixed.
- Automatic invocation is limited to security-related changes. It excludes podori's own fixes, formatting-only changes, and content that is already recorded.
- **Limit:** a vulnerability that the first review misses is not looked for again until related code changes. Ask for a full review to start over.
- If you copied `project-security-rules.md` into your project, replace it with the new text.
- `podori-egov` adds KNVD to its advisory sources.
- The plugin description and the text of the five skills are clearer: the defensive purpose, a rule to tell the user where every decoy is, a rule not to change AI agent settings, and labels on intentionally vulnerable examples.
- The completion rules of `podori-sandbox` no longer omit approved project runs.
- Listing details, an icon, and a privacy policy are ready for the Anthropic and OpenAI plugin directories.
- `scripts/package-skills.sh` builds the directory ZIP and a branch with the same content. It leaves out `podori-sandbox`, which needs the separate MCP server. Installs from GitHub still include it.

## 1.4.0

- 개방형 규격 Agent Plugins 1.0을 따르는 플러그인으로 배포: 다섯 스킬을 한 번에 설치하고 각 에이전트의 플러그인 업데이트로 새 버전을 받음
- 루트 `plugin.json`이 기준이며 Antigravity는 이 파일을 그대로 읽음. Claude Code·Codex·GitHub Copilot CLI용 `.claude-plugin/`과 Gemini CLI용 `gemini-extension.json`은 같은 `skills/`를 가리키는 메타데이터만 포함
- 스킬 폴더를 직접 복사하는 방식과 기존 호출 이름은 그대로 유지
- 플러그인은 MCP 서버를 포함하지 않음. `podori-sandbox`의 로컬 MCP 설정과 실행 승인 절차는 그대로 유지
- 스킬만 담은 ZIP을 만드는 `scripts/package-skills.sh` 추가
- 선택형 MCP의 의존성 업데이트: MCP SDK 2.6.0, TypeScript 7.1.2

### English

- podori is now a plugin that follows the open Agent Plugins 1.0 specification. One install adds all five skills, and the plugin update of each agent brings new versions.
- The root `plugin.json` is the source, and Antigravity reads it directly. `.claude-plugin/` for Claude Code, Codex, and GitHub Copilot CLI and `gemini-extension.json` for Gemini CLI hold only metadata and use the same `skills/`.
- Copied skill folders and their names still work as before.
- The plugin does not include the MCP server. The local MCP setup and execution approval for `podori-sandbox` do not change.
- `scripts/package-skills.sh` builds a skills-only ZIP.
- The optional MCP uses MCP SDK 2.6.0 and TypeScript 7.1.2.

## 1.3.0

- `podori-sandbox`에 프로젝트 실행 추가: 운영자가 승인한 프로젝트 폴더를 읽기 전용으로 마운트하고, 승인한 이미지에서 승인한 명령을 실행
- 운영자 명령 `approve-project`와 MCP 도구 `sandbox_project_create`·`sandbox_project_run`·`sandbox_project_status`·`sandbox_project_cancel` 추가
- 프로젝트 실행의 한도는 승인 때 지정(메모리 4 GiB, CPU 4, 1800초 이내). 기존 샘플 앱 실행과 도구는 그대로 유지
- README의 미끼 키·키 금고 표기를 허니토큰·시크릿 저장소로 통일

### English

- `podori-sandbox` adds project runs: mount an operator-approved project directory read-only and run an approved command in an approved image.
- The operator command `approve-project` and the MCP tools `sandbox_project_create`, `sandbox_project_run`, `sandbox_project_status`, and `sandbox_project_cancel` are new.
- The operator sets project run limits in the approval, within 4 GiB memory, 4 CPUs, and 1800 seconds. The sample app runs and their tools do not change.

## 1.2.0

- `podori-trap`에 저장소·설정 파일·시크릿 저장소의 허니토큰 규칙 추가: 배치마다 다른 값, 지문만 등록, 잘못된 키와 같은 응답, secret scanner 유지
- `podori-trap`에 AI 에이전트 범위 미끼 규칙 추가: 허가 범위 밖 배치, 운영자 알림, 미끼 안 에이전트 지시문 금지
- 기존 보안 제품에 꺼져 있는 미끼 기능을 보고
- 함정의 이름·경로·응답 모양을 이 패키지의 예제가 아닌 대상 프로젝트에서 도출
- 함정 예제에 허니토큰 등록부와 HTTP 테스트 6개 추가(전체 28개)

### English

- `podori-trap` adds rules for decoy keys in repositories, configuration files, and secret stores: one value per placement, fingerprint-only registration, the invalid-key response, and enabled secret scanners.
- `podori-trap` adds rules for AI agent scope decoys: placement outside the approved scope, operator alerts, and no agent instructions in decoys.
- The procedure reports disabled deception features of existing security products.
- Trap names, paths, and response shapes come from the target project, not from the examples of this package.
- The trap example adds a decoy key registry and six HTTP tests (28 in total).

## 1.1.0

- `podori-wreck`을 `podori-sandbox`로 이름 변경. 기존 설치는 새 폴더로 다시 복사하고 `/podori-sandbox`로 호출
- `podori`의 기본 기록을 고정 양식의 간결한 기록으로 축소. 전체 보고서와 완료 규칙은 의존 항목·재시도·권고 관문·정식 보고서 요구 시에만 사용
- 대상 코드의 호스트 실행 조건 명시(`podori`, `podori-egov`). 그 밖에는 승인된 샌드박스에서만 실행
- 대상 프로젝트가 없거나 모호하면 읽기·쓰기 전에 중단
- 권고 조회를 로컬 스냅샷 전용으로 변경, 갱신은 작업 밖의 별도 유지보수로 분리
- 실제 악용 근거로 CISA KEV 추가
- 선택형 Kata(`kata`) 런타임 추가, 게스트 통제와 호스트의 KVM 프로세스 확인
- MCP 안내서에 운영체제별 권장 런타임 추가
- `sandbox_environment`에 Docker 데몬의 rootless·userns 여부 기록

### English

- `podori-wreck` is now `podori-sandbox`. Copy the new folder again and invoke `/podori-sandbox`.
- `podori` keeps a compact fixed-format record by default. The full report and completion rules apply only to dependent items, retries, advisory gates, or a required formal report.
- `podori` and `podori-egov` state the conditions for host execution of target code. Other execution requires an approved sandbox.
- An absent or ambiguous target project stops the task before any read or write.
- Advisory checks use only the approved local snapshot. Refresh is separate maintenance outside the task.
- CISA KEV supplies known-exploitation evidence.
- Optional Kata (`kata`) runtime with guest controls and bound host KVM evidence.
- The MCP guide lists the recommended runtime for each operating system.
- `sandbox_environment` records the Docker daemon rootless and userns state.

## 1.0.0

- 다섯 독립 스킬과 선택형 MCP의 1.x 호환 범위 명시
- MCP 원본 입력 검증으로 추가 필드·null·잘못된 자료형 차단
- 필수 테스트 ID와 실제 테스트러너 결과의 대조 강화
- 전체 스킬 패키지의 구성·내부 참조·판본 정합 회귀 검사
- 기업 소스 발췌와 합성 Next.js 샘플에 대한 읽기 전용 모델 평가 결과를 README에 공개

### English

- The five independent skills and optional MCP define their 1.x compatibility contracts.
- Raw MCP input validation rejects extra fields, null, and invalid types before tool actions.
- Required test identities match actual native test results.
- Regression tests verify every skill package, internal reference, and version marker.
- The README publishes read-only model evaluations on an enterprise source excerpt and a synthetic Next.js sample.

## 0.9.0

- 보안·전자정부 보안·함정 스킬의 실제 프로젝트 테스트 기반 검증
- 필수 테스트·assertion·명령·입력 식별자 고정과 실제 실행 결과에 따른 판정
- 필수 테스트 누락·건너뜀·미실행·시간 초과·오래된 근거의 통과 처리 금지
- 변경 관련 테스트 우선 실행, 최종 후보의 필수 검증, 유효한 결과만 재사용
- 중복 검토 지침 축소와 조건부 참조, 기존 승인·격리·작업 한도 유지
- 의심 스킬의 읽기 전용 범위와 샌드박스의 승인된 합성 앱 실행 범위 유지

### English

- The security, eGovFrame, and trap skills use actual project tests for verification.
- Required tests, assertions, commands, and input identities remain fixed before changes.
- Missing, skipped, or unexecuted required tests, timeouts, and stale evidence cannot pass.
- Affected tests precede broader checks, and the final candidate requires every mandatory check.
- Concise conditional references preserve approvals, isolation, and existing work limits.
- Doubt remains read-only, and sandbox execution remains limited to the approved synthetic app.

## 0.8.0

- 다섯 독립 스킬의 조건부 참조와 일반 기능 개발·보안 점검 절차 분리
- 작업 전체 수정·재검토 최대 두 차례, 회귀·위임·재개 시 동일 예산 유지
- 정상 동작과 보안 조건의 동시 검증, 통과 후 즉시 종료와 필수 결함 미해결 시 중단
- 승인된 공식 API·제품 공급자 공지의 사전 조회와 검토 근거 고정
- 폐쇄망 반입 근거, 조회 실패·오래된 자료·미완전 범위의 명시
- 특정 에이전트·추가 MCP 의존 없이 조건부 문서 로딩과 실행환경 격리 구분

### English

- Conditional references and separate feature-development and security-assessment procedures across five independent skills.
- At most two task-wide repair/review rounds with shared budgets across regressions, delegation, and resumption.
- Security and normal-use checks remain together, with immediate completion or an explicit unresolved blocker.
- Approved official API and vendor advisory preparation precedes the frozen review evidence.
- Imported offline evidence retains explicit query failures, stale records, and coverage gaps.
- Conditional document loads remain separate from context isolation and host enforcement without a mandatory agent or additional MCP.

## 0.7.0

- CVSS v4.0 심각도 분류, 점수 근거와 미평가 상태 기록
- 선택형 gVisor(`runsc`) 런타임과 Linux ARM64·AMD64 네이티브 플랫폼 선택
- 런타임 등록 설정·플랫폼·이미지·fixture를 연결한 policy·승인·증거
- gVisor 게스트 관측과 호스트 cgroup·프로세스 통제의 구분, 기존 자원 한도 유지
- 전체 스킬과 선택형 MCP의 폐쇄망·외부망 공통 원칙 명시
- Agent Skills 규격 메타데이터, 독립 설치 전제와 네트워크 경계 안내
- policy·승인 schema 2 적용, 이전 상태의 자동 변환 없이 새 준비와 승인 요구

### English

- CVSS v4.0 severity, score evidence, and an explicit unrated state.
- Optional gVisor (`runsc`) with native Linux ARM64 and AMD64 platform selection.
- Policies, approvals, and evidence bind runtime registration, platform, image, and fixture identity.
- gVisor guest observations remain separate from host cgroup and process controls.
- Existing resource limits remain unchanged.
- Every skill and the optional MCP share the connected and isolated operation principle.
- Agent Skills metadata and explicit prerequisites for standalone packages and network boundaries.
- Policy and approval schema 2 requires new preparation and approval without automatic migration.

## 0.6.0

- 기본 작업 예산 30분·필수 항목별 최초 포함 최대 2회, 보고서 갱신·위임·재개 시 예산 유지
- 동일 실패의 근거 없는 반복과 이전 실패 상태로 돌아가는 수정 순환 중단
- 보안 조건·정상 동작 동시 검증, 유효한 기존 근거 재사용과 변경 영향 범위 재검증
- 소스와 연결된 의존성·빌드·설치·실행 경로로 읽기 전용 조사 범위 고정
- 보고서에 시도·입력 식별자·검증 결과·중단 이유·실측 예산 기록
- 지침 수준 예산과 호스트의 강제 제어 구분, 미측정 토큰 절감량 주장 금지
- 다섯 스킬과 선택적 MCP의 버전 통일, 태그 기준 전체 폴더 갱신 안내

### English

- Default work budget: 30 minutes and two attempts per required item, inclusive of the first attempt.
- Shared budgets persist across report updates, delegation, and task resumption.
- Repeated failures without new evidence and recurring failure states stop the task.
- Security and normal-use criteria remain fixed together.
- Valid evidence is reusable only while relevant inputs, authority, and validity remain unchanged.
- Read-only investigations stay within source-linked dependency, build, install, and runtime paths.
- Reports record attempts, input identities, actual results, stop reasons, and measured budgets.
- Instruction limits remain distinct from host enforcement and unmeasured token savings.
- Five skills and the optional MCP share one version and tag-based update guidance.

## 0.5.0

- 수정 전에 보고서의 확정 항목·완료 기준·필수 검증을 고정하는 종료 계약
- 최초 발견과 수정 후 검증 분리, 필수 항목이 모두 검증되면 즉시 완료 반환
- 기존 항목의 수정 미흡과 이번 변경의 회귀만 현재 작업에 포함
- 별개 결함·선택적 개선은 후속 목록으로 분리, 승인·검증이 막히면 미완료 결과 반환
- 읽기 전용 평가·함정 구현·샌드박스 검증의 완료 의미와 권한 경계 구분
- 한영 README의 소개 이미지를 최상단에 유지하고 샌드박스 검증 기능 통합

### 샌드박스 검증

- `podori-wreck`: 취약점 보고서 기반 샌드박스 재현·수정 전후 비교·정상 기능 회귀 검증
- 승인된 복제본과 합성 데이터, 외부 통신 차단, 격리·자원 제한을 실행 조건으로 지정
- 운영·외부 대상 시험, 자율 탐색·연쇄 확대, 임의 명령 실행, 코드 실행 취약점 실증, 파괴·자원 고갈 시험 제외
- 실행 조건 미충족 시 실행 거절, 제외·실패 항목의 미검증 판정 유지
- [MCP 안내](mcp/README.md)와 한영 README에 범위·완료 조건 반영

선택적 TypeScript stdio MCP와 `podori-wreck`의 첫 구현 대상은 동봉한 합성 HTTP 앱으로 제한합니다. 기존 네 스킬은 MCP 없이 독립적으로 사용합니다. 문서 검사와 실제 실행 검증은 구분합니다.

## 0.3.0

- 독립 스킬 `podori-egov`: 기존 보안 절차와 eGovFrame 버전별 규칙·코드 사례
- 공통 기준과 3.x·4.x·5.x 자료 분리, 실행환경·공통컴포넌트·의존성별 적용 조건
- 출처 링크를 열지 않아도 수행할 수 있는 검사·수정·검증 지침
- 기존 보안 절차의 중복 문장 축소, 승인·독립 검증·보고서·컨벤션 조건 유지
- 네 독립 스킬 버전 통일, 한영 README 갱신

## 0.2.0

- 보안 보고서와 프로젝트 컨벤션을 먼저 정리한 뒤, 확정된 항목에 연결해 수정하는 절차
- 코드·설정·문서에 근거한 컨벤션 추출, 예외 기록, 수정 후 컨벤션 검증
- 독립 검증, 미검토 영역 추적, 확정·추가 검증·기각 판정
- 수정 전후 보안 회귀 테스트와 정상 기능 검증, 익숙하지 않은 코드의 격리 실행 기준
- 보고서·컨벤션 템플릿, 한영 README 갱신, 세 독립 스킬 버전 통일

## 0.1.0

- 독립 스킬 3종: 보안 `podori`, 의심 `podori-doubt`, 함정 `podori-trap`
- 공격 경로 중심의 코드 보안 → 의존성 검증 → 선택형 함정 순으로 안내. 선행 실행·자동 호출 없이 개별 사용
- 반복 지시 축소, 기능별 로컬 참조, 필수 외부 조회·다운로드 제거
- 오프라인 근거와 미검증 판정, 의심 아티팩트 비실행, 승인 범위 내 레지스트리·클러스터 추적
- 숨겨진 미끼 이벤트·즉시 관찰 등록·정상 동작 보호·운영 예산
- 한영 README와 소개 이미지, 함정 요청 처리 흐름도

버전은 지침 패키지 기준이며 실제 앱의 배포나 보안 효과를 뜻하지 않습니다.
