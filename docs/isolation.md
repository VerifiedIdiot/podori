# 샌드박스 격리 방식

한국어 | [English](isolation.en.md)

테스트 코드를 어떤 격리 환경에서 돌릴지는 호스트에 맞춰 고릅니다. 표에서 아래로 갈수록 앱에 노출되는 호스트 커널의 범위가 줄어듭니다.

| 런타임 | 격리 방식 | 호스트 |
|---|---|---|
| `runc` | 컨테이너. 호스트 커널을 공유하고 namespace·cgroup·seccomp로 가둡니다 | Linux, macOS |
| `runsc` (gVisor) | 커널 가상화. 앱의 시스템 콜을 사용자 공간 커널이 대신 처리합니다 | Linux |
| `kata` (Kata Containers) | 하드웨어 가상화. 실험마다 전용 게스트 커널을 가진 microVM을 띄웁니다 | KVM을 쓰는 Linux |

기본값은 `runc`이며, `runsc`와 `kata`는 준비할 때 고릅니다. 세 런타임 모두 네트워크 차단, non-root, 읽기 전용 파일시스템을 똑같이 적용하고, 실행할 때마다 격리 상태를 실제 컨테이너에서 확인합니다. 테스트 코드를 실행하는 호스트 OS에 보호 계층을 더하는 방식입니다.

## 실행할 수 있는 것

로컬 MCP 서버가 프로젝트 폴더를 읽기 전용으로 마운트하고, 승인한 테스트 명령을 격리해 실행합니다. 동봉한 샘플 앱으로 수정 전후의 동작을 비교할 수도 있습니다.

권한 우회나 입력 검증 취약점은 [샌드박스 안의 앱에 실제 요청을 보내](../examples/attack-check/README.md) 고치기 전에는 통하고 고친 뒤에는 막히는지 확인합니다.

보안 점검과 허니팟 구현은 MCP 서버 없이 시작할 수 있습니다. 격리 실행이 필요할 때 [샌드박스 안내](../mcp/README.md)를 따라 준비하세요.

## CI에서 확인하는 범위

[샌드박스 CI](https://github.com/VerifiedIdiot/podori/actions/workflows/sandbox.yml)는 `runc`와 gVisor를 Linux AMD64·ARM64에서, Kata를 Linux AMD64에서 실행합니다.
