# podori 개인정보처리방침 · Privacy Policy

한국어 | [English](#english)

시행일: 2026-12-30

podori는 AI 코딩 에이전트가 읽는 지침과 템플릿, 예시 코드로 이루어진 공개 소프트웨어입니다. 개발자(GitHub의 VerifiedIdiot)는 podori를 위한 서버나 계정, 분석 도구를 운영하지 않습니다.

## 개발자가 수집하는 정보

없습니다. podori는 코드, 프롬프트, 점검 결과, 사용 기록을 개발자에게 보내지 않습니다. 따라서 개발자가 podori로 얻어 이용하거나, 제3자에게 제공하거나, 보관하는 개인정보도 없습니다.

## 사용 중인 AI 에이전트가 처리하는 정보

스킬을 호출하면 사용 중인 AI 에이전트가 프로젝트의 코드와 설정을 읽습니다. 에이전트와 모델 제공자는 이 내용을 각자의 약관과 개인정보처리방침에 따라 처리합니다. 처리 위치, 보관 기간, 학습 이용 여부는 해당 제공자의 설정에서 확인하세요. podori의 지침만으로 네트워크가 차단되지는 않습니다.

코드에 개인정보나 비밀 값이 있으면 에이전트가 읽을 수 있습니다. 점검 전에 제외하거나 에이전트의 접근 범위를 제한하세요.

## 내 컴퓨터에 남는 정보

- **프로젝트 파일:** 에이전트는 사용자가 허용한 범위에서 코드와 테스트를 고치고 점검 기록을 남길 수 있습니다. 이 파일은 사용자가 관리하고 삭제합니다.
- **함정:** `podori-trap`으로 앱에 함정을 만들면 그 앱이 접속 IP나 세션 같은 기록을 남길 수 있습니다. 이 기록은 앱 운영자가 관리하며 개발자에게 전달되지 않습니다. 고지와 보관 기간은 운영자가 정해야 합니다.

## 선택형 로컬 MCP

샌드박스 MCP는 GitHub 저장소에 있는 별도 구성 요소입니다. 플러그인에 들어 있지 않으며 사용자가 따로 설치합니다. 사용자의 컴퓨터에서 stdio로만 동작합니다.

- 사용자가 지정한 상태 디렉터리에 승인 내용, 프로젝트 경로, 실행 명령, 실행 결과, 출력의 마지막 8KiB를 저장합니다. 기록은 자동으로 삭제되지 않습니다. 실행 중인 컨테이너를 정리하고 서버를 종료한 뒤 디렉터리를 삭제하면 됩니다.
- 테스트 컨테이너는 외부 네트워크에 연결되지 않습니다. 승인한 프로젝트 폴더의 파일은 `.env` 같은 비밀 파일까지 테스트 명령이 읽을 수 있습니다.
- 실행 결과는 MCP를 호출한 AI 에이전트에 전달되며, 그 뒤에는 에이전트 제공자의 방침이 적용됩니다.
- 설치할 때 npm 레지스트리 등에서 의존성을 내려받으면 해당 서비스가 접속 정보를 처리합니다.

## 다른 서비스

GitHub이나 플러그인 디렉터리에서 podori를 설치하면 그 서비스가 자체 방침에 따라 정보를 처리합니다. 디렉터리는 설치 수 같은 통계를 개발자에게 보여 줄 수 있습니다. GitHub Issues에 쓴 글은 공개되므로 비밀 값, 개인정보, 공개되지 않은 취약점 정보는 적지 마세요.

## 문의와 변경

문의는 [GitHub Issues](https://github.com/VerifiedIdiot/podori/issues)로 받습니다. 변경 내용은 이 파일의 커밋 기록에 남습니다.

## English

Effective date: 2026-12-30

podori is open-source software made of instructions, templates, and example code that an AI coding agent reads. The developer (VerifiedIdiot on GitHub) runs no server, account system, or analytics for podori.

### Information the developer collects

None. podori does not send code, prompts, review results, or usage records to the developer. The developer therefore has no personal data from podori to use, share, or retain.

### Information your AI agent processes

When you call a skill, your AI agent reads code and configuration in your project. The agent and its model provider process that content under their own terms and privacy policies. Check the provider's settings for processing location, retention, and training use. podori's instructions alone do not block network access.

Your agent can read personal data or secrets that are in your code. Exclude them, or limit the agent's access, before a review.

### Information that stays on your computer

- **Project files:** Within the access you allow, the agent can change code and tests and write review records. You control and delete these files.
- **Traps:** If you use `podori-trap` to add traps to your app, your app can record data such as IP addresses and sessions. The app operator controls those records, and the developer does not receive them. The operator must decide on notice and retention.

### Optional local MCP server

The sandbox MCP server is a separate component in the GitHub repository. It is not in the plugin. You install it separately, and it runs on your computer over stdio only.

- It stores approvals, project paths, commands, run results, and the last 8 KiB of output in a state directory that you choose. It does not delete these records automatically. To delete them, clean up running containers, stop the server, and remove the directory.
- Test containers have no external network. The test command can read every file in the approved project folder, including secret files such as `.env`.
- Results go to the AI agent that called the MCP server, and the agent provider's policy then applies.
- If you download dependencies during installation, services such as the npm registry process your connection data.

### Other services

When you install podori from GitHub or a plugin directory, that service processes information under its own policy. A directory can show the developer statistics such as install counts. GitHub Issues are public, so do not post secrets, personal data, or undisclosed vulnerabilities there.

### Contact and changes

Contact the developer through [GitHub Issues](https://github.com/VerifiedIdiot/podori/issues). The commit history of this file records changes.
