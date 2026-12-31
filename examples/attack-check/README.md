# 공격 확인 예제

[English](README.en.md)

찾은 취약점이 실제로 통하는지, 고친 뒤에는 막히는지를 같은 요청으로 확인하는 테스트용 예제입니다.
요청은 [샌드박스](../../mcp/README.md#프로젝트-실행) 안의 loopback에서만 오갑니다.
Node.js 24.2 이상과 기본 제공 모듈만 사용하며, 테스트 데이터와 테스트 계정만 씁니다.

| 항목 | 공격 요청 | 수정 전 | 수정 후 |
|---|---|---|---|
| `authorization` | alice가 bob의 메모를 조회 | 200과 bob의 메모 | 403 |
| `input-validation` | 수량 -1을 저장 | 200, 수량이 -1로 저장됨 | 400, 수량은 그대로 |

## 파일 구성

| 파일 | 역할 |
|---|---|
| `app.mjs` | `/tmp`의 SQLite 파일을 쓰는 HTTP 앱입니다. |
| `rules.mjs` | 권한 검사와 입력 검증이 일부러 빠져 있습니다. |
| `rules.fixed.mjs` | 고친 코드입니다. |
| `check.mjs` | 앱을 띄우고 정상 요청과 공격 요청을 보낸 뒤 결과를 JSON 한 줄로 출력합니다. |
| `compare.mjs` | 수정 전후 실행 결과를 비교합니다. |

## 샌드박스에서 실행합니다

먼저 [샌드박스 안내](../../mcp/README.md)에 따라 준비합니다. 아래 명령은 `runc`, `runsc`, `kata`에서 같습니다.
이 폴더를 저장소 밖에 복사하고, 운영자가 복사본을 승인합니다.

```sh
cp -R examples/attack-check /absolute/path/attack-check
cd mcp
EXPIRY="$(node -p 'new Date(Date.now() + 3600000).toISOString()')"
node dist/host.js approve-project "$STATE" report-1 attack-1 /absolute/path/attack-check node:24 "$EXPIRY" \
  --memory-mib=256 --cpus=1 --timeout=60 -- /usr/local/bin/node check.mjs
```

1. `sandbox_project_create`와 `sandbox_project_run`으로 실행합니다. 종료 코드 10이면 공격이 통한 것입니다.
2. 복사본에서 `rules.fixed.mjs`의 내용을 `rules.mjs`에 덮어씁니다. `check.mjs`는 고치지 않습니다.
3. 같은 승인으로 `sandbox_project_run`을 다시 실행합니다. 종료 코드 0이면 공격이 막히고 정상 요청은 성공한 것입니다.
4. `sandbox_project_status`의 `runs`에서 수정 전 항목과 수정 후 항목을 각각 파일로 저장하고 비교합니다.

```sh
node compare.mjs before.json after.json
```

두 항목 모두 수정 전에 통하고 수정 후에 막혔을 때만 `"fixed":true`와 종료 코드 0이 나옵니다.

## 결과 구분

| 종료 코드 | 결과 | 의미 |
|---|---|---|
| 10 | `reproduced` | 공격이 통한 항목이 있습니다. |
| 0 | `not-reproduced` | 모든 공격이 정해진 응답으로 거절되고 정상 요청은 성공했습니다. |
| 20 | `unverified` | 확인하지 못한 항목이 있습니다. `reason`에 이유가 남습니다. |
| 그 밖의 값 | 없음 | 검사가 끝나지 않았습니다. 확인하지 못함으로 처리합니다. |

- 앱이 뜨지 않거나 도중에 종료되면 막힌 것이 아니라 `unverified`입니다.
- 정상 요청은 공격 전후에 모두 보냅니다. 정상 요청이 실패하면 `unverified`입니다.
- 404나 500처럼 예상하지 않은 응답도 `unverified`입니다.
- 수정 전에 공격이 통하지 않았으면 `compare.mjs`는 `not-reproduced-before-fix`로 표시하고 수정으로 인정하지 않습니다.
- 수정 전후의 `check.mjs`가 다르면 `different-check`로 거절합니다.

## 내 앱에 쓰려면

`check.mjs`의 `items`와 앱을 시작하는 `spawn` 부분을 내 앱에 맞게 바꿉니다.
이미지에 Node.js가 없으면 이미지에 있는 언어로 같은 절차를 작성합니다.
데이터베이스가 필요한 앱은 [되는 것과 안 되는 것](../../mcp/README.md#데이터베이스가-필요한-앱)을 먼저 확인하세요.

## 테스트

```sh
cd mcp
node --test test/attack-check.test.mjs
```

이 테스트는 예제를 호스트에서 실행합니다. 샌드박스 안의 실행은 `mcp/test/integration/project.test.mjs`가 확인하며, 샌드박스 CI가 `runc`, gVisor, Kata에서 돌립니다.

공격이 막혔다는 결과는 그 요청이 더는 통하지 않는다는 뜻이며, 앱이 안전하다는 판정이 아닙니다.
