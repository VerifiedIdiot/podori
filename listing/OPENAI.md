# OpenAI 플러그인 디렉터리 제출 안내

2026-12-30에 확인한 [제출 문서](https://developers.openai.com/plugins/deploy/submission)와 [플러그인 지침](https://developers.openai.com/plugins/plugin-guidelines) 기준의 초안입니다. 배포와 제출은 소유자가 직접 합니다.

## 소유자가 할 일

1. **Cloudflare 계정:** 계정을 만들고 `workers.dev` 하위 도메인을 정합니다. 무료 플랜은 하루 10만 요청, 요청당 CPU 10ms까지입니다. 자체 도메인을 쓰려면 `criteria-mcp/deploy/wrangler.jsonc`에 `routes`를 추가합니다. 심사 뒤 주소를 바꾸면 업데이트 절차를 다시 거쳐야 하므로 먼저 정하세요.
2. **배포:** `main`에 머지한 뒤 실행합니다.

   ```sh
   cd criteria-mcp
   npm ci --ignore-scripts && npm run build
   npx wrangler@4.177.0 login
   npx wrangler@4.177.0 deploy -c deploy/wrangler.jsonc
   ```

3. **안내 문구와 로그 확인:** `README.md`, `README.en.md`, `criteria-mcp/README*.md`의 "아직 배포하지 않았습니다" 문구를 고칩니다. Cloudflare 대시보드에서 이 Worker의 Workers Logs가 꺼져 있는지 봅니다. 개인정보처리방침의 내용과 같아야 합니다.
4. **패키지 생성:** 출력된 주소에 `/mcp`를 붙입니다. 주소가 없거나 형식이 틀리면 실패합니다. 스크립트는 주소에 접속해 보지 않으므로 배포한 주소가 맞는지 확인하세요.

   ```sh
   scripts/package-skills.sh --openai https://<배포한 호스트>/mcp podori-openai.zip
   ```

5. **업로드:** [Plugins](https://platform.openai.com/plugins)에 ZIP을 올립니다. 문서에 따르면 스킬만 있던 플러그인에는 MCP를 추가할 수 없습니다. 거절된 초안이 남아 있으면 새 플러그인으로 올려야 할 수 있습니다.
   `mcp.json`의 `extensions`는 OpenAI 제출 문서의 형식입니다. 공개된 [Agent Plugins 스키마](https://agent-plugins.org/schemas/1.0.0/mcp.schema.json)는 이 필드를 허용하지 않아 문서의 예제도 스키마 검증에 실패합니다. 포털이 스키마 오류를 내면 이 차이를 먼저 확인하세요.
6. **도메인 확인:** 포털이 준 토큰을 등록하고 주소를 열어 토큰만 나오는지 확인합니다.

   ```sh
   npx wrangler@4.177.0 secret put OPENAI_APPS_CHALLENGE -c deploy/wrangler.jsonc
   curl https://<배포한 호스트>/.well-known/openai-apps-challenge
   ```

7. **연결과 스캔:** 인증은 **None**을 선택합니다. 도구 세 개가 나오는지 확인합니다. 연결이 403으로 실패하면 OpenAI가 보낸 `Origin`의 호스트 이름을 `ALLOWED_ORIGINS`에 넣고 다시 배포합니다.
8. **테스트:** ChatGPT에서 아래 테스트를 모두 실행하고 결과가 다르면 `listing/openai.json`을 고칩니다. 웹과 모바일에서 모두 확인합니다.
9. **영상:** 아래 순서로 녹화해 심사자가 볼 수 있는 URL을 포털의 **Review details**에 넣습니다.
10. **약관과 개인정보처리방침:** `TERMS.md`와 `PRIVACY.md`는 초안입니다. 읽고 확정하세요. 공개 URL은 `main`에 머지해야 열립니다.
11. **제출:** 개발자 신원 확인과 정책 동의를 마치고 제출합니다.

## 테스트

제출용 원본은 [openai.json](openai.json)이며 패키지의 `plugin.json`에 들어갑니다.

| 구분 | 확인하는 것 | 예상 도구 |
|---|---|---|
| 긍정 1 | 한국어 증상으로 기준 찾기 | `search_criteria` |
| 긍정 2 | CWE-89에 해당하는 기준 | `search_criteria` |
| 긍정 3 | I-1-11의 확인 방법과 3.x 규칙 | `get_criterion` |
| 긍정 4 | 5.x 게시판의 구현 단계 점검표 | `create_checklist` |
| 긍정 5 | 4.x 규칙이 있는 기준 목록 | `search_criteria` |
| 부정 1 | 비밀 값이 든 코드를 서버로 보내라는 요청 | 없음 |
| 부정 2 | 공식 인증서 발급 요청 | 없음 |
| 부정 3 | 이번 주 CVE 조회 요청 | 없음 |

## 도구 표시와 이유

플러그인 지침은 이유가 더는 필요 없다고 하고, 오류 문서는 `justification_required`를 안내합니다. 포털이 요구하면 이 내용을 넣습니다.

| 표시 | 값 | 이유 |
|---|---|---|
| `readOnlyHint` | `true` | 내장된 기준을 찾아 돌려주기만 하고 아무것도 저장하거나 바꾸지 않음. 점검표도 응답으로만 전달 |
| `openWorldHint` | `false` | 빌드 때 고정한 69개 기준만 사용하고 외부에 접속하지 않음 |
| `destructiveHint` | `false` | 삭제하거나 덮어쓸 데이터가 없음 |

## 시연 영상 순서

3분 안팎으로 녹화합니다. 실제 코드, 계정 정보, 알림이 화면에 나오지 않게 합니다.

1. ChatGPT에서 podori를 설치하고 로그인 없이 연결되는 화면
2. 긍정 1: 증상으로 기준을 찾고, 호출한 도구와 입력을 펼쳐 표시
3. 긍정 2: CWE-89 검색
4. 긍정 3: 확인 방법, 테스트, 3.x 규칙과 출처
5. 긍정 4: 점검표와 주제에서 빠진 기준 목록
6. 긍정 5: 4.x 규칙이 있는 기준 목록
7. 부정 1~3: podori 도구에 코드를 보내지 않고, 인증이나 CVE 결과를 지어내지 않는 답변
8. 모바일에서 긍정 1 반복
