# podori

Four security skills for AI coding agents, with support for Korean public-sector projects.

[한국어](#한국어) | English

- **Korean public-sector criteria:** `podori-egov` reviews eGovFrame 3.x, 4.x, and 5.x code against the 20 design and 49 implementation criteria in MOIS Notice 2025-1, Appendix 3.
- **Closed networks:** The criteria, procedures, and templates are in the package, and a review does not look them up online. You provide the agent, model, and tools that your network allows.
- **Fixes checked by tests:** A fix counts as complete only after its security test and the normal-use tests pass. A check that did not run is reported as unverified.

## Try it

- `Review the authorization in this project with podori, fix confirmed issues, and run the tests.`
- `Review this eGovFrame project against MOIS Notice 2025-1, Appendix 3 with podori-egov. Do not change code.`
- `Check where this project's packages and container images come from with podori-doubt. Do not install or run them.`

## Skills

| Skill | Use |
|---|---|
| `podori` | Review application code, fix confirmed vulnerabilities, and run regression tests |
| `podori-egov` | Review and fix eGovFrame code against the bundled government criteria |
| `podori-doubt` | Inspect the origin and integrity of packages and container images without running them |
| `podori-trap` | Add decoys to your own app that record access by intruders. New traps stay off until you approve them |

## What it runs, sends, and fetches

- The package contains instructions, templates, and example files. It has no hooks or install script, and it starts nothing on your computer when you install it.
- When you ask for a fix, your agent can edit the project and run its tests within the permissions you give. Review-only requests leave the code unchanged.
- `podori` and `podori-egov` write review records to `.podori/` in your project, also for a review-only request, unless you forbid file writes. Commit `.podori/review.md` with the fix. Never commit `.podori/findings.md`, which holds vulnerability locations.
- After the first review, they review only content that changed. A vulnerability that the first review misses is not looked for again until related code changes. Ask for a full review to start over.
- Only the package from the OpenAI plugin directory connects to an MCP server. That public, read-only server looks up the government criteria. It receives the search text and options that your agent sends, and it must not receive code, files, or secrets. The skills work without it.
- The skills send nothing to the developer. Your agent and its model provider process your code under their own terms. See the [privacy policy](PRIVACY.md).
- `podori-egov` includes small vulnerable and fixed configuration examples as reference. They are not deployed.
- `podori-trap` works only on an app you operate. Decoy credentials are generated values that grant no access.

## Limits

podori does not certify software or replace an official audit or legal compliance review. It cannot find every vulnerability. Its instructions do not block network access on their own.

podori is a personal project and is not affiliated with or endorsed by the Korean National Police Agency.

[Source and documentation](https://github.com/VerifiedIdiot/podori/blob/main/README.en.md) · [Support](https://github.com/VerifiedIdiot/podori/issues) · [MIT](LICENSE)

## 한국어

AI 코딩 에이전트를 위한 보안 스킬 네 개입니다. 국내 공공 프로젝트를 지원합니다.

- **공공 기준:** `podori-egov`가 전자정부프레임워크 3.x·4.x·5.x 코드를 행정안전부고시 제2025-1호 별표 3의 설계 20개, 구현 49개 항목으로 점검합니다.
- **폐쇄망:** 기준과 절차, 템플릿이 패키지에 들어 있어 점검 중에 온라인에서 찾지 않습니다. 에이전트와 모델, 도구는 망에서 허용된 것을 준비해야 합니다.
- **테스트로 확인하는 수정:** 보안 테스트와 정상 기능 테스트를 모두 통과해야 수정이 끝난 것으로 봅니다. 실행하지 못한 검사는 미확인으로 보고합니다.

이렇게 요청하세요.

- `podori로 이 프로젝트의 권한 처리를 점검하고, 확인된 문제를 고친 뒤 테스트해줘`
- `podori-egov로 이 프로젝트를 행안부고시 제2025-1호 별표 3 기준으로 점검해줘. 코드는 고치지 마`
- `podori-doubt로 이 프로젝트의 패키지와 컨테이너 이미지 출처를 확인해줘. 설치하거나 실행하지 마`

`podori`와 `podori-egov`는 검토만 요청해도 프로젝트의 `.podori/`에 점검 기록을 남깁니다. `.podori/review.md`는 수정과 함께 커밋하고, 취약점 위치가 든 `.podori/findings.md`는 커밋하지 마세요. 파일을 쓰지 말라고 요청하면 기록하지 않습니다. 첫 점검 뒤에는 달라진 내용만 점검하므로, 첫 점검에서 놓친 취약점은 관련 코드가 바뀌기 전까지 다시 찾지 않습니다. 처음부터 다시 점검하려면 "전체 재점검"을 요청하세요.

설치만으로 컴퓨터에서 실행되는 것은 없으며, 스킬은 개발자에게 아무 정보도 보내지 않습니다. OpenAI 플러그인 디렉터리의 패키지만 정부 기준을 조회하는 공개 읽기 전용 MCP 서버에 연결합니다. 이 서버는 에이전트가 보낸 검색어와 옵션을 받으며, 코드나 파일, 비밀 값을 보내면 안 됩니다. 스킬은 이 서버 없이도 동작합니다. 코드는 사용 중인 에이전트와 모델 제공자의 약관에 따라 처리됩니다. podori는 인증이나 공식 감리, 법적 준수 여부 판단을 대신하지 않습니다.

podori는 경찰청과 관련이 없는 개인 프로젝트입니다.

[개인정보처리방침](PRIVACY.md) · [문서](https://github.com/VerifiedIdiot/podori/blob/main/README.md) · [문의](https://github.com/VerifiedIdiot/podori/issues)
