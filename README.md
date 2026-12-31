![podori: 취약점을 샅샅이 뒤지고 의심하고 함정을 설치합니다](podori.png?rev=6b3a03a5d6ee)

# podori

**함정부터 격리 검증까지, 쓰던 AI 에이전트로.**

한국어 안내 | [English](README.en.md) · `1.7.0`

podori(포돌이)는 평소 쓰는 AI 코딩 에이전트에 보안 점검과 수정, 테스트를 맡기는 스킬 모음입니다. 앱에 맞는 함정을 구현하고, 컨테이너·gVisor·Kata 중에서 고른 격리 환경에서 실행 검증을 돕습니다.

[내 프로젝트에서 시작하기](#내-프로젝트에서-시작하기) · [실행 예제 살펴보기](examples/trap/README.md)

## 문제를 찾고 고친 뒤, 정상 동작까지

권한 검사와 입력 검증의 허점을 살펴보고, 근거가 확인된 문제를 프로젝트 컨벤션에 맞춰 고칩니다. 고치기 전에 실패하는 테스트를 먼저 만들고, 고친 뒤 같은 테스트가 통과하는지와 기존 기능이 그대로인지를 함께 확인합니다.

결과는 정해진 양식의 기록으로 남습니다. 어떤 경계를 살폈는지, 무엇을 고쳤는지, 테스트가 수정 전후에 어떻게 달라졌는지가 매번 같은 자리에 있습니다.

코드를 바꾸지 않는 점검만 맡길 수도 있습니다.

### 점검과 수정이 끝없이 반복되지 않게

`podori`와 `podori-egov`는 점검한 파일의 내용 해시를 대상 저장소의 `.podori/review.md`에 남깁니다. 다시 호출하면 기록과 내용이 달라진 파일만 점검하고, 달라진 파일이 없으면 바로 끝냅니다. 고친 뒤에는 고친 항목만 확인하며, 두 번 고쳐도 해결되지 않은 항목은 `open`으로 남기고 멈춥니다. 다른 세션이나 다른 에이전트도 같은 기록을 이어서 씁니다.

변경과 관련 없는 기존 문제를 발견하면 고치지 않고 결과 맨 위에 알립니다. 그 문제를 고쳐달라고 따로 요청하면 고칩니다.

| 파일 | 내용 | 커밋 |
|---|---|---|
| `.podori/review.md` | 점검한 내용의 해시와 수정 횟수 | 수정한 코드와 함께 커밋 |
| `.podori/findings.md` | 취약점 위치와 상태, 확인하지 못한 범위 | 커밋하지 않음(`.podori/.gitignore`에 등록) |

**첫 점검에서 놓친 취약점은 관련 코드가 바뀌기 전까지 다시 찾지 않습니다.** 처음부터 다시 점검하려면 이렇게 요청하세요.

```text
podori로 전체 재점검해줘
```

릴리스 전처럼 중요한 시점에는 전체 재점검을 권합니다. 비교에는 Git을 사용합니다. Git 명령을 실행할 수 없으면 기록된 항목과 지정한 파일만 한 번 확인합니다.

**1.5.1 테스트 결과.** 작은 샘플 앱에서 `podori`를 직접 호출해, 다섯 상황(첫 점검, 수정 직후, 다른 worktree, 중단된 수정, 삭제된 권한 검사)에서 의도한 단계까지 끝낸 횟수입니다.

| 에이전트와 모델 | 추론 강도 | 끝까지 완료 |
|---|---|---|
| Codex, `gpt-6-luna` | medium | 30회 중 14회 |
| Codex, `gpt-6-luna` | high | 15회 중 14회 |
| Claude Code, `claude-opus-5-6` | 기본값 | 5회 중 5회 |

**Codex에서는 추론 강도를 high로 설정하세요.** medium은 같은 날 60회 중 41회를 끝낸 1.5.0보다 낮습니다. 1.5.1부터 에이전트가 문서의 명령 블록을 직접 옮겨 실행하는 영향으로 보입니다. medium에서 끝내지 못한 16회 중 10회는 고치기 전에 멈췄고, 4회는 고쳤지만 기록을 끝내지 못했습니다. 1회는 관리자의 조회까지 막았고, 1회는 시작 명령을 실행하지 않았습니다. 비교하지 않고 점검할 것이 없다고 답한 경우는 없었습니다. 결과의 "점검한 범위"를 확인하고, 수정이 끝나지 않았으면 이어서 진행하도록 요청하세요.

## 최신 CVE 데이터로 의존성 대조

`podori-cve`를 부르면 공개 CVE 데이터를 바로 갱신합니다. 플러그인 업데이트와는 다른 기능이며, 다른 스킬이 자동으로 부르지 않습니다.

```text
podori-cve로 CVE 갱신해줘
```

`podori`, `podori-egov`, `podori-doubt`는 네트워크를 쓰지 않고 저장된 데이터로 의존성 버전을 대조합니다. 결과에는 데이터의 기준 시각과 확인하지 못한 의존성을 항상 적습니다. 데이터가 없거나 마지막 확인이 7일을 넘으면 점검은 계속하고 `podori-cve` 실행을 안내합니다. 기준 일수는 환경 변수 `PODORI_CVE_MAX_AGE_DAYS`로 바꿉니다.

| 항목 | 내용 |
|---|---|
| 취약한 버전 찾기 | [OSV](https://google.github.io/osv.dev/data/)의 npm·Maven·PyPI 전체 파일(`https://osv-vulnerabilities.storage.googleapis.com/`). Google이 운영하고 데이터 형식은 OpenSSF가 관리 |
| 공식 근거 | [CISA KEV](https://www.cisa.gov/known-exploited-vulnerabilities-catalog)(미국 정부, `https://www.cisa.gov/`)의 실제 공격 여부, [KISA KNVD](https://knvd.krcert.or.kr/footer/rss)(한국 공공기관, `https://knvd.krcert.or.kr/`) RSS 두 개의 공지 제목과 해결 버전. CVE 번호로 연결하며, 이 자료만으로 취약하다고 판정하지 않음 |
| 크기 | npm 226MB, PyPI 39MB, Maven 11MB, KEV 2MB, KISA 0.1MB 미만(2026-12-31 측정). 프로젝트에서 쓰는 생태계만 받고, 바뀌지 않은 OSV 파일은 다시 받지 않음 |
| 저장 위치 | 홈 디렉터리의 `.podori/cve`. 환경 변수 `PODORI_CVE_DIR`로 변경 |
| 보내는 정보 | 코드, 패키지 이름, 버전은 보내지 않음. 전체 파일을 받아 컴퓨터 안에서만 대조. 접속 IP와 요청한 생태계는 받는 곳에 보임 |
| 필요한 도구 | Python 3.9 이상, 갱신할 때는 `curl`. podori가 설치하지 않음 |

KISA RSS에는 최근 공지만 10건씩 있습니다. 결과에 KISA 표시가 없어도 KISA 공지가 없다는 뜻은 아니므로, 필요하면 CVE 번호를 KNVD에서 확인하세요. CISA나 KISA 접속이 실패하면 그 출처만 이전 데이터를 유지하고, 실패한 이유와 데이터 날짜를 결과에 표시합니다.

버전은 `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `gradle.lockfile`, `pom.xml`, `poetry.lock`, `uv.lock`, `pdm.lock`, `Pipfile.lock`, `requirements.txt`에서 읽습니다. `pom.xml`만으로는 간접 의존성을 알 수 없어 확인하지 못한 항목으로 적습니다. `mvn dependency:list`의 결과 파일이 있으면 그 목록으로 대조합니다. Go, Rust 등 다른 생태계와 컨테이너 이미지의 OS 패키지는 대조하지 않습니다.

### 폐쇄망으로 가져가기

1. 인터넷망의 컴퓨터에서 프로젝트 밖의 디렉터리를 열고 `podori-cve`를 부릅니다. 모든 생태계의 데이터를 받습니다.
2. `podori-cve로 CVE 데이터를 cve-export 폴더에 내보내줘`라고 요청하고, 출력된 `manifest.json`의 SHA-256을 적어 둡니다.
3. 폴더 안의 파일을 모두 승인된 방법으로 옮겨 폐쇄망 컴퓨터의 홈 디렉터리 아래 `.podori/cve/import`에 넣습니다.
4. 폐쇄망에서 `podori-cve`를 부릅니다. 파일을 검증해 같은 위치에 저장하며, 이후의 대조 방법과 결과 형식은 인터넷망과 같습니다.

네트워크 연결을 아예 시도하지 않게 하려면 환경 변수 `PODORI_CVE_OFFLINE=1`을 설정합니다.

## 수상한 접근을 찾아, 필요한 대응으로

정상 사용자는 찾을 일이 없는 가짜 API와 미끼 정보. `podori-trap`은 앱 구조에 맞는 함정을 만들고, 그곳에서 확인한 접근을 기록하도록 안내합니다.

기록에 이어, 앱의 운영 정책에 맞춘 대응까지 구현하도록 요청할 수 있습니다.

| 활용 | 구현할 수 있는 기능 |
|---|---|
| 미끼 API의 반복 접근 확인 | 관찰 목록과 접근 기록 |
| 확인된 탐지 이벤트 전달 | 운영자 알림 연동 |
| 근거가 확인된 접근 제한 | 일시 차단 |
| 차단 사유와 기간 관리 | 블랙리스트·만료·수동 해제 |
| 저장소·설정 파일·시크릿 저장소에 둔 허니토큰의 사용 확인 | 배치별 미끼 등록과 탐지 기록 |
| AI 에이전트의 허가 범위 이탈 확인 | 범위 밖 미끼와 운영자 알림 |

함정은 꺼진 상태로 만들어 두고, 켜는 시점은 직접 정합니다. 차단은 요청 주체를 확인할 근거와 승인한 정책이 있을 때 적용합니다.

## 실행 검증은 세 가지 격리 중 하나로

검증 코드를 어디서 돌릴지는 호스트에 맞춰 고릅니다. 표에서 아래로 갈수록 앱에 노출되는 호스트 커널의 범위가 줄어듭니다.

| 런타임 | 격리 방식 | 호스트 |
|---|---|---|
| `runc` | 컨테이너. 호스트 커널을 공유하고 namespace·cgroup·seccomp로 가둡니다 | Linux, macOS |
| `runsc` (gVisor) | 커널 가상화. 앱의 시스템 콜을 사용자 공간 커널이 대신 처리합니다 | Linux |
| `kata` (Kata Containers) | 하드웨어 가상화. 실험마다 전용 게스트 커널을 가진 microVM을 띄웁니다 | KVM을 쓰는 Linux |

세 런타임 모두 네트워크 차단, non-root, 읽기 전용 파일시스템을 똑같이 적용합니다. 실행할 때마다 격리 상태를 실제 컨테이너에서 확인합니다. **검증 코드를 실행하는 호스트 OS에 보호 계층을 더하는 방식입니다.**

podori의 선택형 로컬 MCP가 내 프로젝트 폴더를 읽기 전용으로 마운트하고, 승인한 테스트 명령을 격리해 실행합니다. 동봉한 샘플 앱으로 수정 전후의 동작을 비교할 수도 있습니다. 찾은 권한 우회나 입력 검증 취약점은 [샌드박스 안의 내 앱에 실제 요청을 보내](examples/attack-check/README.md) 고치기 전에는 통하고 고친 뒤에는 막히는지 확인합니다. 기본값은 `runc`이며, `runsc`와 `kata`는 준비할 때 고릅니다.

함정 구현과 일반 보안 점검은 MCP 없이 시작할 수 있습니다. 격리 실행이 필요할 때 [샌드박스 안내](mcp/README.md)를 따라 준비하세요.

## 코드와 테스트로 확인하세요

**공개 함정 예제는 28개 HTTP 테스트를 통과했습니다.** 탐지 기록이 남는지, 같은 요청을 재사용할 수 없는지, 정상 기능이 유지되는지를 직접 확인할 수 있습니다.

[예제 코드와 실행 방법](examples/trap/README.md) · [샌드박스 CI](https://github.com/VerifiedIdiot/podori/actions/workflows/sandbox.yml)

예제는 탐지 기록까지 구현한 독립 데모이며 로컬 Docker의 `runc`에서 테스트했습니다. 샌드박스 CI는 `runc`와 gVisor를 Linux AMD64·ARM64에서, Kata를 Linux AMD64에서 실행합니다.

## 내 프로젝트에서 시작하기

podori는 개방형 규격인 [Agent Plugins 1.0](https://agent-plugins.org)을 따르는 플러그인입니다. 한 번 설치하면 여섯 스킬이 함께 들어오고, 새 버전은 각 에이전트의 플러그인 업데이트로 받습니다.

| 에이전트 | 설치 | 업데이트 | 스킬 호출 | 확인 범위 |
|---|---|---|---|---|
| Antigravity CLI | `agy plugin install https://github.com/VerifiedIdiot/podori` | 문서에 업데이트 명령이 없음([안내](https://antigravity.google/docs/plugins)) | `/podori` | 문서만 확인 |
| Claude Code | `claude plugin marketplace add VerifiedIdiot/podori`<br>`claude plugin install podori@podori` | `claude plugin update podori@podori` | `/podori:podori` | 설치·업데이트 테스트 |
| Codex CLI | `codex plugin marketplace add VerifiedIdiot/podori`<br>`codex plugin add podori@podori` | `codex plugin marketplace upgrade podori` | `$podori:podori` | 설치·업데이트 테스트 |
| Cursor | 팀 마켓플레이스에 저장소 URL 등록([안내](https://cursor.com/docs/plugins), Teams·Enterprise). 개인은 [스킬 폴더 복사](#스킬-폴더-직접-복사) | 마켓플레이스에서 **Refresh** | `/podori` | 문서만 확인 |
| Gemini CLI | `gemini extensions install https://github.com/VerifiedIdiot/podori` | `gemini extensions update podori` | `podori 스킬로 점검해줘`처럼 요청 | 브랜치를 지정해 설치·업데이트 테스트 |
| GitHub Copilot CLI | `copilot plugin marketplace add VerifiedIdiot/podori`<br>`copilot plugin install podori@podori` | `copilot plugin update podori` | `/podori` | 문서만 확인 |

호출은 `podori` 스킬을 예로 적었습니다. 테스트는 macOS에서 `podori-cve`를 뺀 다섯 스킬이 목록에 나오는지까지 확인했습니다. 문서만 확인한 에이전트는 실제 호출 이름이 다를 수 있습니다. Gemini CLI는 최신 GitHub Release를 받으므로 1.4.0 릴리스부터 설치할 수 있습니다.

설치한 뒤 새 세션을 시작하고, 대상 프로젝트에서 필요한 스킬을 호출하세요. 각 스킬은 독립적으로 동작합니다.

| 원하는 작업 | 스킬 |
|---|---|
| 앱 맞춤 함정과 대응 구현 | [podori-trap](skills/podori-trap/SKILL.md) |
| 컨테이너·gVisor·Kata 샌드박스에서 내 앱의 테스트 명령 실행 | [podori-sandbox](skills/podori-sandbox/SKILL.md) |
| 보안 문제 점검·수정·테스트 | [podori](skills/podori/SKILL.md) |
| 패키지·컨테이너 이미지의 출처와 위험 점검 | [podori-doubt](skills/podori-doubt/SKILL.md) |
| 전자정부프레임워크 보안 기준 점검: 행정안전부고시 제2025-1호 별표 3, 요청하면 국가정보원 N2SF 보안 가이드라인 1.0 | [podori-egov](skills/podori-egov/README.md) |
| 점검에 쓰는 CVE 데이터 갱신, 폐쇄망 반입 | [podori-cve](skills/podori-cve/SKILL.md) |

`podori-egov`의 N2SF 점검은 보안통제 274개 중 코드와 설정에서 확인할 수 있는 131개만 다루며, 그중 92개는 일부만 확인합니다. 나머지 143개는 운영·장비·조직 통제라 점검하지 않습니다. C/S/O 등급은 기관이 정한 값을 받아 쓰고 추정하지 않습니다. 기준은 국가사이버안보센터의 공식 파일과 대조하지 못한 사본으로 만들었고, 점검 결과는 국가정보원 보안성 검토나 인증을 대신하지 않습니다. [적용 범위와 한계](skills/podori-egov/README.md#국가정보원-n2sf-점검)

GitHub에서 설치한 플러그인은 MCP 서버를 등록하거나 실행하지 않습니다. OpenAI 플러그인 디렉터리용 패키지만 [기준 조회 서버](criteria-mcp/README.md)에 연결합니다. 서버는 `https://podori-criteria.podori-criteria-mcp.workers.dev/mcp`에 배포했고, 플러그인은 아직 OpenAI 디렉터리에 등록되지 않았습니다. `podori-sandbox`에는 별도의 [로컬 MCP 설정](mcp/README.md)과 실행 승인이 필요합니다.

### 스킬 폴더 직접 복사

스킬 하나만 필요하거나 플러그인을 지원하지 않는 에이전트라면 릴리스 태그 `v1.7.0`에서 해당 스킬 폴더 **전체**를 에이전트의 스킬 경로에 복사합니다. 위 에이전트 중 Claude Code를 뺀 다섯 가지는 프로젝트의 `.agents/skills/`를 읽고, Claude Code는 `.claude/skills/`를 읽습니다. 복사한 스킬의 이름에는 `podori:`가 붙지 않습니다.

```text
/podori-trap
```

호출 방식은 에이전트의 안내를 따릅니다. 복사한 폴더는 자동으로 업데이트되지 않으므로 새 버전이 나오면 다시 복사하세요. 플러그인으로 바꿀 때는 이전에 복사한 폴더를 지워야 옛 버전이 함께 남지 않습니다.

podori는 경찰청과 관련이 없는 개인 프로젝트입니다.

[변경 이력](CHANGELOG.md) · [개인정보처리방침](PRIVACY.md) · [MIT](LICENSE) · VerifiedIdiot
