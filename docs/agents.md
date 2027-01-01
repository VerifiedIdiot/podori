# 에이전트별 설치와 업데이트

한국어 | [English](agents.en.md)

podori는 개방형 규격인 [Agent Plugins 1.0](https://agent-plugins.org)을 따르는 플러그인입니다. 한 번 설치하면 스킬 여섯 개가 함께 들어오고, 새 버전은 각 에이전트의 플러그인 업데이트로 받습니다. 설치한 뒤에는 새 세션을 시작하세요.

| 에이전트 | 설치 | 업데이트 | 스킬 호출 | 확인 범위 |
|---|---|---|---|---|
| Antigravity CLI | `agy plugin install https://github.com/VerifiedIdiot/podori` | 문서에 업데이트 명령이 없음([안내](https://antigravity.google/docs/plugins)) | `/podori` | 문서만 확인 |
| Claude Code | `claude plugin marketplace add VerifiedIdiot/podori`<br>`claude plugin install podori@podori` | `claude plugin update podori@podori` | `/podori:podori` | 설치·업데이트 테스트 |
| Codex CLI | `codex plugin marketplace add VerifiedIdiot/podori`<br>`codex plugin add podori@podori` | `codex plugin marketplace upgrade podori` | `$podori:podori` | 설치·업데이트 테스트 |
| Cursor | 팀 마켓플레이스에 저장소 URL 등록([안내](https://cursor.com/docs/plugins), Teams·Enterprise). 개인은 [스킬 폴더 복사](#스킬-폴더-직접-복사) | 마켓플레이스에서 **Refresh** | `/podori` | 문서만 확인 |
| Gemini CLI | `gemini extensions install https://github.com/VerifiedIdiot/podori` | `gemini extensions update podori` | `podori 스킬로 점검해줘`처럼 요청 | 브랜치를 지정해 설치·업데이트 테스트 |
| GitHub Copilot CLI | `copilot plugin marketplace add VerifiedIdiot/podori`<br>`copilot plugin install podori@podori` | `copilot plugin update podori` | `/podori` | 문서만 확인 |

- 호출은 `podori` 스킬을 예로 적었습니다. 문서만 확인한 에이전트는 실제 호출 이름이 다를 수 있습니다.
- 테스트는 macOS에서 했고, `podori-cve`를 뺀 다섯 스킬이 목록에 나오는지까지 확인했습니다.
- Gemini CLI는 최신 GitHub Release를 받으므로 1.4.0 릴리스부터 설치할 수 있습니다.

## 스킬 폴더 직접 복사

스킬 하나만 필요하거나 에이전트가 플러그인을 지원하지 않으면 [최신 릴리스](https://github.com/VerifiedIdiot/podori/releases/latest)의 태그에서 해당 스킬 폴더 **전체**를 에이전트의 스킬 경로에 복사합니다. Claude Code는 프로젝트의 `.claude/skills/`를 읽고, 위 표의 나머지 다섯 에이전트는 `.agents/skills/`를 읽습니다.

복사한 스킬의 이름에는 `podori:`가 붙지 않습니다. 호출 방식은 에이전트의 안내를 따릅니다.

```text
/podori-trap
```

복사한 폴더는 자동으로 업데이트되지 않으므로 새 버전이 나오면 다시 복사하세요. 플러그인으로 바꿀 때는 이전에 복사한 폴더를 지워야 옛 버전이 함께 남지 않습니다.

## 플러그인 디렉터리

- **Claude:** 디렉터리의 버전은 GitHub보다 늦을 수 있습니다. N2SF 점검은 1.6.0부터 있으므로 디렉터리 버전이 더 낮으면 GitHub에서 설치하세요. 디렉터리용 패키지에는 문서만 있습니다. `podori-cve`, 의존성의 CVE 대조, 실행할 수 있는 코드 사례를 쓰려면 GitHub에서 설치하세요.
- **OpenAI:** 아직 등록되지 않았습니다.

디렉터리용 패키지에는 `podori-sandbox`가 없습니다.

## MCP 서버

GitHub에서 설치한 플러그인은 MCP 서버를 등록하거나 실행하지 않습니다.

- **기준 조회 서버:** OpenAI 플러그인 디렉터리용 패키지만 [기준 조회 서버](../criteria-mcp/README.md)에 연결합니다. 주소는 `https://podori-criteria.podori-criteria-mcp.workers.dev/mcp`입니다.
- **샌드박스:** `podori-sandbox`를 쓰려면 [로컬 MCP 설정](../mcp/README.md)과 실행 승인이 따로 필요합니다.
