![podori: 취약점을 샅샅이 뒤지고 의심하고, 허니팟을 설치합니다](podori.png?rev=d4e3bb1349eb)

# podori

AI 코딩 에이전트가 앱과 웹의 보안 문제를 찾아 고치고 테스트까지 하게 하는 스킬 모음입니다. 전자정부프레임워크 프로젝트와 폐쇄망도 지원합니다.

한국어 | [English](README.en.md) · 최신 버전 `1.7.2`

Claude 플러그인 디렉터리에 등록되어 있습니다. 디렉터리에 게시된 버전은 1.5.4이고, 최신 버전은 GitHub에서 설치할 수 있습니다.

## 설치

쓰는 에이전트에 맞는 명령을 터미널에서 실행하고 새 세션을 시작하세요.

| 에이전트 | 명령 |
|---|---|
| Antigravity CLI | `agy plugin install https://github.com/VerifiedIdiot/podori` |
| Claude Code | `claude plugin marketplace add VerifiedIdiot/podori`<br>`claude plugin install podori@podori` |
| Codex CLI | `codex plugin marketplace add VerifiedIdiot/podori`<br>`codex plugin add podori@podori` |
| Cursor | 팀 마켓플레이스에 저장소 URL 등록, 개인은 [스킬 폴더 복사](docs/agents.md#스킬-폴더-직접-복사) |
| Gemini CLI | `gemini extensions install https://github.com/VerifiedIdiot/podori` |
| GitHub Copilot CLI | `copilot plugin marketplace add VerifiedIdiot/podori`<br>`copilot plugin install podori@podori` |

설치하면 스킬 여섯 개가 함께 들어옵니다. 스킬 폴더만 복사해서 쓰려면 릴리스 태그 `v1.7.2`에서 받으세요. 업데이트 방법과 에이전트별 확인 범위는 [에이전트 안내](docs/agents.md)에 있습니다.

## 이렇게 요청하세요

점검할 프로젝트를 열고 에이전트에게 말하면 됩니다.

```text
podori로 이 프로젝트의 권한 처리를 점검하고, 확인된 문제를 고친 뒤 테스트해줘
```

```text
podori-egov로 이 프로젝트를 행안부고시 제2025-1호 별표 3 기준으로 점검해줘. 코드는 고치지 마
```

```text
podori-cve로 CVE 데이터를 갱신해줘
```

에이전트가 스스로 podori를 쓸 때도 있습니다. 인증, 권한, 입력 처리, 비밀 값, 외부 요청, 의존성, 보안 설정을 바꾸는 작업이면 `podori`나 `podori-egov`를 고를 수 있습니다. 이때는 지금 작업의 파일만 점검하고, 파일을 쓰지 말라고 하지 않았으면 `.podori/`에 기록을 남깁니다.

## 할 수 있는 일

### 앱·웹 보안 점검과 수정

권한 검사나 입력 검증이 빠진 곳을 찾고, 확인된 문제를 프로젝트 컨벤션에 맞춰 고칩니다. 고치기 전에는 실패하고 고친 뒤에는 통과하는 테스트를 만들고, 기존 기능도 다시 테스트합니다. 다음 점검에서는 [바뀐 파일과 아직 점검하지 않은 범위만 봅니다](docs/review-record.md). 코드를 고치려면 커밋이 하나 이상 있는 Git 저장소가 필요합니다.

### 전자정부프레임워크와 정부 보안 기준

전자정부프레임워크 3.x·4.x·5.x 코드를 행정안전부고시 제2025-1호 별표 3의 설계 20개, 구현 49개 항목으로 점검합니다. 요청하면 국가정보원 N2SF 보안 가이드라인 1.0의 보안통제도 코드와 설정에서 확인할 수 있는 만큼 점검합니다. [기준과 범위](skills/podori-egov/README.md)

### 최신 CVE 대조

`podori-cve`가 공개 CVE 데이터를 받고, 점검 스킬이 그 데이터로 의존성 버전을 대조합니다. 취약한 버전은 OSV로 찾고, 실제 공격에 쓰였는지(CISA)와 국내 공지(KISA)를 근거로 표시합니다. 이때 코드와 패키지 이름은 보내지 않습니다. [CVE 데이터 안내](docs/cve.md)

### 패키지와 이미지 출처 확인

`podori-doubt`는 새로 쓰려는 패키지나 컨테이너 이미지를 실행하지 않고, 어디서 만들었는지와 내용이 바뀌지 않았는지를 살펴봅니다.

### 허니팟

`podori-trap`은 정상 사용자가 갈 일 없는 가짜 API와 디코이를 앱에 만들고, 접근한 기록을 남깁니다. 꺼진 상태로 만들며 언제 켤지는 직접 정합니다. 알림이나 차단도 요청할 수 있습니다. [허니팟 안내](docs/honeypot.md)

### 샌드박스에서 공격 확인

`podori-sandbox`는 네트워크를 끊은 컨테이너에서 앱에 공격 요청을 보내, 고치기 전에 통하던 요청이 고친 뒤에 막히는지 확인합니다. 기본은 `runc` 컨테이너이고, Linux에서는 시스템 콜을 대신 처리하는 gVisor나 전용 커널을 띄우는 Kata를 고를 수 있습니다. [로컬 MCP 서버](mcp/README.md)를 따로 준비해야 합니다. [격리 방식 비교](docs/isolation.md)

## 결과 예시

저장소에 있는 [예제 앱](examples/attack-check/README.md)에 고치기 전과 후로 같은 요청을 보낸 결과입니다.

| 요청 | 수정 전 | 수정 후 |
|---|---|---|
| alice가 bob의 메모 조회 | 200, bob의 메모가 보임 | 403 |
| 수량을 -1로 저장 | 200, -1로 저장됨 | 400, 수량은 그대로 2 |
| alice가 자기 메모 조회 | 200 | 200 |
| 수량을 2로 저장 | 200 | 200 |

실제 프로젝트를 점검하면 취약점마다 위치, 원인과 수정 내용, 테스트의 수정 전후 결과를 `.podori/findings.md`에 적습니다. 확인하지 못한 항목은 따로 모읍니다.

## 스킬

| 스킬 | 용도 |
|---|---|
| [podori](skills/podori/SKILL.md) | 앱·웹 보안 점검, 수정, 테스트 |
| [podori-egov](skills/podori-egov/README.md) | 전자정부프레임워크와 정부 보안 기준 점검, 수정 |
| [podori-cve](skills/podori-cve/SKILL.md) | CVE 데이터 갱신, 폐쇄망 반입 |
| [podori-doubt](skills/podori-doubt/SKILL.md) | 패키지와 컨테이너 이미지의 출처, 위험 확인 |
| [podori-trap](skills/podori-trap/SKILL.md) | 앱에 맞는 허니팟과 대응 구현 |
| [podori-sandbox](skills/podori-sandbox/SKILL.md) | 격리된 컨테이너에서 테스트와 공격 확인. MCP 서버 필요 |

스킬은 서로 독립적이라 필요한 것만 불러도 됩니다.

## 지원하는 에이전트와 환경

- **에이전트:** Claude Code, Codex CLI, Gemini CLI는 macOS에서 설치와 업데이트를 테스트했습니다. Antigravity CLI, Cursor, GitHub Copilot CLI는 문서만 확인했습니다. Codex에서는 reasoning effort를 high로 두세요. 1.5.1 테스트에서 medium은 끝까지 마치지 못한 경우가 절반이 넘었습니다. [테스트 결과](docs/review-record.md#151-테스트-결과)
- **CVE 대조:** Python 3.9 이상이 필요하고, 데이터를 갱신할 때는 `curl`도 씁니다. npm, Maven, PyPI 의존성을 대조합니다.
- **샌드박스:** Docker와 Node.js 24 이상 26 미만이 필요합니다. Linux와 macOS에서 쓸 수 있고, gVisor와 Kata는 Linux에서만 됩니다. Windows는 WSL2가 필요하며 아직 확인하지 않았습니다.

## 폐쇄망에서 쓰기

점검 기준과 절차가 스킬 안에 들어 있어 점검 중에 인터넷에서 찾지 않습니다. 에이전트와 모델, 도구는 망에서 허용된 것을 준비해야 합니다. CVE 데이터는 인터넷망에서 내보낸 파일을 [반입해서](docs/cve.md#폐쇄망으로-가져가기) 씁니다.

## 한계

- 모든 취약점을 찾지는 못합니다. 첫 점검에서 놓친 취약점은 관련 코드가 바뀌거나 전체 재점검을 요청하기 전까지 다시 찾지 않습니다. 릴리스 전에는 `podori로 전체 재점검해줘`라고 요청하세요.
- 보안 인증, 공식 감리, 국가정보원 보안성 검토를 대신하지 않습니다.
- N2SF는 보안통제 274개 중 131개만 다루고, 그중 92개는 일부만 확인합니다. 나머지 143개는 운영·장비·조직 통제라 점검하지 않습니다. 기준은 국가사이버안보센터의 공식 파일과 대조하지 못한 사본으로 만들었습니다. [N2SF 점검 범위](skills/podori-egov/README.md#국가정보원-n2sf-점검)
- Go, Rust 등 다른 생태계와 컨테이너 이미지의 OS 패키지는 CVE를 대조하지 않습니다.
- podori의 지침만으로 에이전트의 네트워크가 차단되지는 않습니다. 코드는 사용 중인 에이전트와 모델 제공자의 약관에 따라 처리됩니다. [개인정보처리방침](PRIVACY.md)

## 라이선스

[MIT](LICENSE). podori는 행정안전부, 국가정보원, 한국인터넷진흥원(KISA), 경찰청을 포함한 모든 정부 기관과 관련이 없는 개인 프로젝트입니다.

[변경 이력](CHANGELOG.md) · [이용약관](TERMS.md) · [용어 표](docs/glossary.md) · [문의](https://github.com/VerifiedIdiot/podori/issues)
