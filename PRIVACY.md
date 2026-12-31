# podori 개인정보처리방침 · Privacy Policy

한국어 | [English](#english)

시행일: 2026-12-31

podori는 AI 코딩 에이전트가 읽는 지침과 템플릿, 예시 코드, 작은 프로그램으로 이루어진 공개 소프트웨어입니다. 개발자(GitHub의 VerifiedIdiot)는 계정이나 분석 도구를 운영하지 않습니다. OpenAI 플러그인 디렉터리용 패키지는 개발자가 운영하는 [기준 조회 서버](#기준-조회-서버)에 연결합니다. 그 밖의 패키지에는 이 서버가 들어 있지 않습니다.

## 개발자가 수집하는 정보

스킬은 코드, 프롬프트, 점검 결과, 사용 기록을 개발자에게 보내지 않습니다. 기준 조회 서버를 쓰는 경우에만 아래 정보가 서버로 전달됩니다.

## 기준 조회 서버

정부 보안 기준을 검색하고 점검표를 만드는 공개 읽기 전용 MCP 서버입니다. 로그인이 없고, 스킬은 이 서버 없이도 동작합니다.

| 정보 | 이용 목적 | 처리하는 곳 | 보관 |
|---|---|---|---|
| AI 에이전트가 보낸 도구 입력: 검색어, CWE 번호, 기준 번호, 단계, 언어, 전자정부프레임워크 버전, 점검 주제 | 요청한 기준 검색과 점검표 생성 | 서버의 메모리 | 저장하거나 로그로 남기지 않음. 응답 뒤 폐기 |
| 접속 정보: IP 주소, 접속 시각, 요청 주소, HTTP 헤더 | 요청 전달과 서비스 보호 | 호스팅 사업자 Cloudflare | [Cloudflare 개인정보처리방침](https://www.cloudflare.com/privacypolicy/)에 따름 |

- 서버 프로그램은 접속 정보를 읽어 저장하지 않으며, 배포 설정에서 Cloudflare Workers의 로그 저장을 껐습니다. 개발자는 Cloudflare가 제공하는 요청 수와 오류 수 같은 집계 통계를 볼 수 있습니다.
- ChatGPT처럼 에이전트 제공자의 서버가 대신 접속하면 Cloudflare에는 사용자 대신 그 제공자의 접속 정보가 전달될 수 있습니다.
- 소스 코드, 파일, 비밀 값, 개인정보를 보내지 마세요. 서버는 검색어를 120자로 제한하고 코드로 보이는 입력 일부를 거부하지만 모두 걸러내지는 못합니다.
- 서버로 보내지 않으려면 OpenAI 디렉터리의 플러그인을 제거하고 GitHub의 스킬만 사용하세요. 저장하는 정보가 없어 열람하거나 삭제할 기록도 없습니다.

## 사용 중인 AI 에이전트가 처리하는 정보

스킬을 호출하면 사용 중인 AI 에이전트가 프로젝트의 코드와 설정을 읽습니다. 에이전트와 모델 제공자는 이 내용을 각자의 약관과 개인정보처리방침에 따라 처리합니다. 처리 위치, 보관 기간, 학습 이용 여부는 해당 제공자의 설정에서 확인하세요. podori의 지침만으로 네트워크가 차단되지는 않습니다.

코드에 개인정보나 비밀 값이 있으면 에이전트가 읽을 수 있습니다. 점검 전에 제외하거나 에이전트의 접근 범위를 제한하세요.

## CVE 데이터를 갱신할 때

`podori-cve`를 호출했을 때만, 사용자의 컴퓨터가 다음 세 곳에서 공개 취약점 파일을 네트워크로 받습니다. 다른 스킬은 이 파일을 받지 않습니다.

- [OSV](https://osv.dev): `https://osv-vulnerabilities.storage.googleapis.com/`(Google 운영)
- [CISA KEV](https://www.cisa.gov/known-exploited-vulnerabilities-catalog): `https://www.cisa.gov/`(미국 정부)
- [KISA KNVD](https://knvd.krcert.or.kr/footer/rss): `https://knvd.krcert.or.kr/`(한국인터넷진흥원)

코드, 패키지 이름, 버전, 프로젝트 경로는 보내지 않습니다. 대조는 컴퓨터 안에서만 합니다. 세 곳에는 접속 IP, 접속 시각, 요청한 파일이 전달되며 각 운영자의 정책에 따라 처리됩니다. 요청한 파일로 프로젝트가 JavaScript, Java, Python 중 무엇을 쓰는지 짐작할 수 있습니다. 개발자에게는 아무 정보도 전달되지 않습니다. `PODORI_CVE_OFFLINE` 변수를 `1`로 설정하면 접속하지 않습니다.

## 내 컴퓨터에 남는 정보

- **CVE 데이터:** 받거나 반입한 공개 취약점 파일을 홈 폴더의 `.podori/cve`나 `PODORI_CVE_DIR` 변수로 정한 폴더에 저장합니다. 프로젝트 정보는 들어 있지 않으며, 폴더를 삭제하면 지워집니다.
- **프로젝트 파일:** 에이전트는 사용자가 허용한 범위에서 코드와 테스트를 고치고 점검 기록을 남길 수 있습니다. 이 파일은 사용자가 관리하고 삭제합니다.
- **허니팟:** `podori-trap`으로 앱에 허니팟을 만들면 그 앱이 접속 IP나 세션 같은 기록을 남길 수 있습니다. 이 기록은 앱 운영자가 관리하며 개발자에게 전달되지 않습니다. 고지와 보관 기간은 운영자가 정해야 합니다.

## 선택형 로컬 MCP

샌드박스 MCP는 GitHub 저장소에 있는 별도 구성 요소입니다. 플러그인에 들어 있지 않으며 사용자가 따로 준비해야 합니다. 사용자의 컴퓨터에서 stdio로만 동작합니다.

- 사용자가 지정한 상태 디렉터리에 승인 내용, 프로젝트 경로, 실행 명령, 실행 결과, 출력의 마지막 8KiB를 저장합니다. 기록은 자동으로 삭제되지 않습니다. 실행 중인 컨테이너를 정리하고 서버를 종료한 뒤 디렉터리를 삭제하면 됩니다.
- 테스트 컨테이너는 외부 네트워크에 연결되지 않습니다. 승인한 프로젝트 폴더의 파일은 비밀 값이 든 파일까지 테스트 명령이 읽을 수 있습니다.
- 실행 결과는 MCP를 호출한 AI 에이전트에 전달되며, 그 뒤에는 에이전트 제공자의 방침이 적용됩니다.
- 이 MCP를 준비하면서 공개 패키지 저장소에서 의존성을 가져오면 해당 서비스가 접속 정보를 처리합니다.

## 다른 서비스

GitHub이나 플러그인 디렉터리에서 podori를 추가하거나 업데이트하면 그 서비스가 자체 방침에 따라 정보를 처리합니다. 디렉터리는 플러그인을 추가한 횟수 같은 통계를 개발자에게 보여 줄 수 있습니다. GitHub Issues에 쓴 글은 공개되므로 비밀 값, 개인정보, 공개되지 않은 취약점 정보는 적지 마세요.

## 문의와 변경

문의는 [GitHub Issues](https://github.com/VerifiedIdiot/podori/issues)로 받습니다. 변경 내용은 이 파일의 커밋 기록에 남습니다.

## English

Effective date: 2026-12-31

podori is open-source software made of instructions, templates, example code, and small programs for AI coding agents. The developer (VerifiedIdiot on GitHub) runs no account system or analytics for podori. The package for the OpenAI plugin directory connects to a [criteria lookup server](#criteria-lookup-server) that the developer runs. The other packages do not include this server.

### Information the developer collects

The skills do not send code, prompts, review results, or usage records to the developer. Only the criteria lookup server receives the information below, and only when you use it.

### Criteria lookup server

This public, read-only MCP server searches government security criteria and creates checklists. It has no sign-in, and the skills work without it.

| Information | Purpose | Processed by | Retention |
|---|---|---|---|
| Tool input from your AI agent: search text, CWE ID, criterion ID, stage, language, eGovFrame version, and review topics | Search the criteria and create the checklist that you asked for | Server memory | Not stored or logged. Discarded after the response |
| Connection data: IP address, time, request URL, and HTTP headers | Deliver requests and protect the service | The hosting provider, Cloudflare | Under the [Cloudflare privacy policy](https://www.cloudflare.com/privacypolicy/) |

- The server program does not store connection data, and the deployment configuration turns off stored Cloudflare Workers logs. The developer can see aggregate statistics from Cloudflare, such as request and error counts.
- If your agent provider's servers make the connection, as ChatGPT does, Cloudflare can receive the provider's connection data instead of yours.
- Do not send source code, files, secrets, or personal data. The server limits search text to 120 characters and rejects some input that looks like code, but it cannot catch everything.
- To send nothing to the server, remove the plugin from the OpenAI directory and use only the skills from GitHub. The server stores nothing, so there are no records to view or delete.

### Information your AI agent processes

When you call a skill, your AI agent reads code and configuration in your project. The agent and its model provider process that content under their own terms and privacy policies. Check with the provider for processing location, retention, and training use. podori's instructions alone do not block network access.

Your agent can read personal data or secrets that are in your code. Exclude them, or limit the agent's access, before a review.

### CVE data updates

Only when you call `podori-cve`, your computer gets public vulnerability files over the network from these three sources. No other skill gets these files.

- [OSV](https://osv.dev): `https://osv-vulnerabilities.storage.googleapis.com/` (operated by Google)
- [CISA KEV](https://www.cisa.gov/known-exploited-vulnerabilities-catalog): `https://www.cisa.gov/` (US government)
- [KISA KNVD](https://knvd.krcert.or.kr/footer/rss): `https://knvd.krcert.or.kr/` (Korea Internet & Security Agency)

The update sends no code, package names, versions, or project paths. The comparison runs only on your computer. The three sources receive your IP address, the time, and the requested files, and process them under the policies of their operators. The requested files can show if a project uses JavaScript, Java, or Python. The developer receives nothing. If you set the variable `PODORI_CVE_OFFLINE` to `1`, no connection is made.

### Information that stays on your computer

- **CVE data:** The public vulnerability files that you get or carry in are stored in `.podori/cve` in your home folder, or in the folder that the variable `PODORI_CVE_DIR` names. They hold no project information. To remove them, delete the folder.
- **Project files:** Within the access you allow, the agent can change code and tests and write review records. You control and delete these files.
- **Honeypots:** If you use `podori-trap` to add honeypots to your app, your app can record data such as IP addresses and sessions. The app operator controls those records, and the developer does not receive them. The operator must decide on notice and retention.

### Optional local MCP server

The sandbox MCP server is a separate component in the GitHub repository. It is not in the plugin. You set it up separately, and it runs on your computer over stdio only.

- It stores approvals, project paths, commands, run results, and the last 8 KiB of output in a state directory that you choose. It does not delete these records automatically. To delete them, clean up running containers, stop the server, and remove the directory.
- Test containers have no external network. The test command can read every file in the approved project folder, including files that hold secrets.
- Results go to the AI agent that called the MCP server, and the agent provider's policy then applies.
- If you fetch dependencies from a public package registry to set up this server, the registry processes your connection data.

### Other services

When you add or update podori from GitHub or a plugin directory, that service processes information under its own policy. A directory can show the developer statistics such as how often the plugin was added. GitHub Issues are public, so do not post secrets, personal data, or undisclosed vulnerabilities there.

### Contact and changes

Contact the developer through [GitHub Issues](https://github.com/VerifiedIdiot/podori/issues). The commit history of this file records changes.
