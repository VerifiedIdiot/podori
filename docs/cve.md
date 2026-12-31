# CVE 데이터

한국어 | [English](cve.en.md)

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

## 폐쇄망으로 가져가기

1. 인터넷망의 컴퓨터에서 프로젝트 밖의 디렉터리를 열고 `podori-cve`를 부릅니다. 모든 생태계의 데이터를 받습니다.
2. `podori-cve로 CVE 데이터를 cve-export 폴더에 내보내줘`라고 요청하고, 출력된 `manifest.json`의 SHA-256을 적어 둡니다.
3. 폴더 안의 파일을 모두 승인된 방법으로 옮겨 폐쇄망 컴퓨터의 홈 디렉터리 아래 `.podori/cve/import`에 넣습니다.
4. 폐쇄망에서 `podori-cve`를 부릅니다. 파일을 검증해 같은 위치에 저장하며, 이후의 대조 방법과 결과 형식은 인터넷망과 같습니다.

네트워크 연결을 아예 시도하지 않게 하려면 환경 변수 `PODORI_CVE_OFFLINE=1`을 설정합니다.
