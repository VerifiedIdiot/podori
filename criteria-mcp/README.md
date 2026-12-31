# 기준 조회 MCP 서버

한국어 | [English](README.en.md)

행정안전부고시 제2025-1호 별표 3의 설계 20개, 구현 49개 기준을 조회하는 원격 MCP 서버입니다. 읽기 전용이고 상태와 로그인이 없습니다. `https://podori-criteria.podori-criteria-mcp.workers.dev/mcp`에 배포했습니다. 이 서버에 연결하는 플러그인은 아직 OpenAI 디렉터리에 등록되지 않았습니다.

podori 스킬은 이 서버 없이 똑같이 동작합니다. 폐쇄망에서는 스킬만 쓰면 됩니다. 이 서버는 OpenAI 플러그인 디렉터리용 패키지에만 연결됩니다.

| 도구 | 기능 |
|---|---|
| `search_criteria` | 증상이나 약점 이름, CWE, 단계, 언어, 전자정부프레임워크 버전으로 기준 검색 |
| `get_criterion` | 한 기준의 적용 조건, 확인 방법, 테스트, 가이드 페이지, 버전별 규칙 조회 |
| `create_checklist` | 점검 범위에 맞는 점검표를 Markdown으로 생성. 주제에서 빠진 기준도 함께 표시 |

소스 코드, 파일, 비밀 값, 개인정보를 보내지 마세요. 요청 본문은 16KiB, 검색어는 120자까지 받고 로그를 남기지 않습니다. 결과는 인증이나 감리가 아닙니다.

## 내용의 출처

`build.ts`가 [`podori-egov`의 참고 자료](../skills/podori-egov/references/government-baseline.md)를 읽어 `src/criteria.json`을 만듭니다. 기준 문장은 그 파일에서만 고치세요. 기준이 빠지거나 표 형식이 달라지면 빌드가 실패합니다.

`data/search-terms.json`에는 참고 자료에 없는 것만 있습니다.

- **한국어 항목 이름:** 별표 3 PDF에서 가져왔습니다. PDF의 SHA-256이 `source-baseline.json`의 값과 같은지 확인했습니다.
- **CWE, 주제, 검색어, 설계와 구현의 연결:** podori가 정했습니다. CWE 번호는 [MITRE CWE](https://cwe.mitre.org/)에서 존재와 이름을 확인했습니다. KISA 가이드의 CWE 표기와는 대조하지 못했습니다.

## 로컬 실행

Node.js 24 이상이 필요합니다.

```sh
npm ci --ignore-scripts
npm test
npm start
```

`http://127.0.0.1:8787/mcp`에서 Streamable HTTP로 접속합니다. 포트는 `PORT`로 바꿉니다.

## 배포

`src/handler.ts`는 표준 `Request`를 받아 `Response`를 돌려주므로 이를 지원하는 호스팅이면 어디든 올릴 수 있습니다. Cloudflare Workers 설정은 `deploy/`에 있습니다.

```sh
npm ci --ignore-scripts && npm run build
npx wrangler@4.177.0 deploy -c deploy/wrangler.jsonc
```

| 환경 변수 | 용도 |
|---|---|
| `OPENAI_APPS_CHALLENGE` | OpenAI 도메인 확인 토큰. `/.well-known/openai-apps-challenge`가 이 값만 평문으로 응답하고, 없으면 404 |
| `ALLOWED_ORIGINS` | 허용할 브라우저 클라이언트의 호스트 이름(쉼표로 구분). `Origin` 헤더가 없는 요청은 항상 허용 |

제출 순서는 [OpenAI 제출 안내](../listing/OPENAI.md)에 있습니다.
