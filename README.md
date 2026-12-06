<!-- qhud:languages -->
<p align="center">
  <strong>한국어</strong> · <a href="README.en.md">English</a> · <a href="README.zh-CN.md">简体中文</a>
</p>
<!-- /qhud:languages -->

<p align="center">
  <img src="docs/assets/qhud-banner.svg" alt="qhud — AI 사용량, 초기화, 세션을 한눈에" width="100%">
</p>

<p align="center">
  <strong>Claude Code, Codex, Antigravity</strong>를 위한 조용한 데스크톱 도우미.<br>
  계정 사용량, 초기화 시간, 지원하는 터미널 세션을 한곳에서 확인하세요.
</p>

<p align="center">
  <a href="https://github.com/chquandogong/qhud/releases/latest"><img src="https://img.shields.io/github/v/release/chquandogong/qhud?style=flat-square&color=28a99e" alt="최신 릴리스"></a>
  <a href="https://github.com/chquandogong/qhud/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/chquandogong/qhud/ci.yml?branch=main&style=flat-square&label=build" alt="Ubuntu 및 Windows 빌드 상태"></a>
  <img src="https://img.shields.io/badge/platforms-Linux%20%7C%20Windows-52677d?style=flat-square" alt="Linux 및 Windows">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-52677d?style=flat-square" alt="MIT 라이선스"></a>
</p>

<p align="center">
  <a href="#install">다운로드</a> · <a href="docs/i18n/ko/docs/GUIDE.md">사용자 가이드</a> · <a href="docs/i18n/ko/docs/README.md">문서</a> · <a href="https://github.com/chquandogong/qhud/wiki">GitHub Wiki</a> · <a href="docs/i18n/ko/CONTRIBUTING.md">기여하기</a>
</p>

---

<!-- qhud:anchor -->
<a id="one-view-for-your-ai-work"></a>

## AI 작업을 한눈에

qhud는 여러 명령행 인터페이스에 흩어진 계정 할당량과 세션 상태를 작은 데스크톱 위젯에 모읍니다. [qmonster](https://github.com/chquandogong/qmonster)의 관찰 파이프라인과 Rust/Tauri 백엔드, 가벼운 웹뷰를 사용합니다. 빌드에 Node.js나 npm이 필요하지 않습니다.

| 확인할 정보 | 제공 내용 |
| --- | --- |
| **사용량과 초기화** | 계정별 기간, 제공되는 모델별 풀, 초기화 카운트다운, 정확한 초기화 타임스탬프. |
| **계정 맥락** | 구분된 계정/작업공간 행과 재시작 후에도 시점이 표시되는 스냅샷. Codex는 로컬 로그인에 이메일이 있으면 표시하고, 운영자 레이블을 우선하며, 이메일이 없으면 계정 ID를 표시합니다. |
| **연결과 요금제** | 공급자 이름을 펼치면 연결 상태를 볼 수 있습니다. 이메일 아래에 개인·팀 사용량을 묶습니다. 확인된 Claude 개인 Free 요금제에 한도 정보가 없으면 ‘사용량 미제공’으로 표시합니다. 확인된 요금제를 누르면 지원 모델이 열립니다. |
| **월 요금** | 칩에 월 정가 또는 연 결제의 월 환산액 하나를 표시합니다. `m`은 월 결제, `y`는 연 결제입니다. 한국어 화면에서 Google AI Pro 가격은 원화로 표시합니다. |
| **세션 활동** | 지원하는 Linux 환경에서 상태, 컨텍스트 사용 정도, 모델, 추론 노력, 브랜치, 작업 디렉터리, 충돌 표시. |
| **최신성** | 로컬 데이터는 2초마다 확인합니다. 공급자 사용량은 5분 자동 갱신을 켜거나 ⟳를 눌러 조회할 수 있습니다. |
| **시스템 사용량과 정보** | CPU·메모리·지원되는 GPU·디스크·네트워크의 작은 기록 그래프. 항목을 선택하면 상세 정보가, About에는 빌드 버전·제작자 Chenghao Quan·[홈페이지](https://chquandogong.github.io/CHENGHAO-QUAN/)가 표시됩니다. |

<!-- qhud:anchor -->
<a id="a-compact-view-with-room-for-detail"></a>

## 작게 보고, 필요할 때 자세히

<table>
  <tr>
    <td align="center"><img src="docs/assets/widget-compact.png" width="260" alt="데모 모드의 네이티브 Linux 빌드: 공급자 사용량, 세션 타일, 하단 시스템 표시줄"><br><sub>간결한 세션 개요</sub></td>
    <td align="center"><img src="docs/assets/widget-expanded.png" width="260" alt="데모 모드의 네이티브 Linux 빌드: 펼친 세션과 충돌 상세 정보"><br><sub>필요할 때 펼치는 상세 정보</sub></td>
    <td align="center"><img src="docs/assets/widget-about.png" width="260" alt="네이티브 Linux 빌드의 About 대화상자: 버전, 제작자, 홈페이지와 GitHub 링크"><br><sub>About</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/assets/widget-windows-compact.png" width="260" alt="격리한 데모 모드로 Windows에서 네이티브 실행한 공개 qhud v0.7.4: 공급자 사용량, 세션 타일, 하단 시스템 표시줄"><br><sub>Windows · 간결한 세션 개요</sub></td>
    <td align="center"><img src="docs/assets/widget-windows-expanded.png" width="260" alt="격리한 데모 모드로 Windows에서 네이티브 실행한 공개 qhud v0.7.4: 펼친 세션 상세 정보"><br><sub>Windows · 펼친 상세 정보</sub></td>
    <td align="center"><img src="docs/assets/widget-windows-about.png" width="260" alt="Windows에서 네이티브 실행한 공개 qhud v0.7.4의 About 대화상자: 버전, 제작자, 홈페이지와 GitHub 링크"><br><sub>Windows · About</sub></td>
  </tr>
</table>

*첫 번째 행은 v0.7.3 이후 `main`의 네이티브 Linux 빌드를 `--demo`, 기본 확대 비율로 실행한 화면입니다(600×880 창, Ubuntu 24.04의 Xvfb에서 WebKitGTK로 렌더링). 두 번째 행은 공개된 v0.7.4 Windows WebView2 빌드를 새로운 기본 확대 비율 프로필에서 실행하고 Windows Graphics Capture로 394×522 크기로 캡처한 화면입니다. 두 실행 모두 합성 값을 사용했고, Windows 실행은 새로 만든 격리된 공급자·설정 홈도 사용했습니다. 어느 행에도 실제 계정은 나오지 않습니다. 실제 계정 배치와 표시 가능한 모델별 기간은 공급자, 로그인, 플랫폼에 따라 달라집니다.*

<!-- qhud:anchor -->
<a id="platform-support"></a>

## 플랫폼 지원

| 기능 | Linux x86_64 | Windows x64 |
| --- | --- | --- |
| 네이티브 데스크톱 위젯 | GTK / WebKitGTK | WebView2, WSL 불필요 |
| 계정 사용량 및 초기화 시간 | 지원 | 지원 |
| 여러 로그인 설정 디렉터리 | 지원 | 지원 |
| 터미널 창 분할 관찰 | tmux / herdr | 네이티브 Windows 터미널 탭은 지원하지 않음 |
| 데스크톱 통합 | 기준: Ubuntu 24.04, XWayland를 통한 GNOME/Wayland | 네이티브 창과 트레이. Linux 데스크톱 계층 동작은 보장하지 않음 |
| 배포 | 포터블 `.tar.gz` | 포터블 `.zip` |

다른 Linux 데스크톱은 가능한 범위에서 지원합니다. macOS 패키지는 공개하지 않습니다. 지원하는 멀티플렉서가 없으면 qhud는 실제 로컬 계정과 창 분할 0개를 표시합니다. 예시 데이터는 `--demo`로만 사용할 수 있습니다.

<!-- qhud:anchor -->
<a id="install"></a>

## 설치

**현재 릴리스: [v0.8.6](https://github.com/chquandogong/qhud/releases/tag/v0.8.6).**
두 플랫폼의 빌드/테스트 작업을 통과해야 공개합니다. 각 아카이브에는 SHA-256 파일이 있습니다.

| 다운로드 | 검증 |
| --- | --- |
| [Windows x64 ZIP](https://github.com/chquandogong/qhud/releases/download/v0.8.6/qhud-v0.8.6-windows-x86_64.zip) | [SHA-256](https://github.com/chquandogong/qhud/releases/download/v0.8.6/qhud-v0.8.6-windows-x86_64.zip.sha256) |
| [Linux x86_64 tarball](https://github.com/chquandogong/qhud/releases/download/v0.8.6/qhud-v0.8.6-linux-x86_64.tar.gz) | [SHA-256](https://github.com/chquandogong/qhud/releases/download/v0.8.6/qhud-v0.8.6-linux-x86_64.tar.gz.sha256) |

v0.8.6에서는 Windows에서 Antigravity 앱을 닫아도 ⟳를 눌러 한도를 확인할 수 있습니다. 수동 조회값과 확인 시각을 한 번 표시하며, 이전에 이메일을 확인한 계정의 사용량은 기록을 펼쳐 볼 수 있습니다. [v0.8.6 릴리스 노트](docs/i18n/ko/docs/05-ops/releases/v0.8.6.md)

현재 release workflow로 게시한 아카이브는 GitHub 빌드 출처 증명도 제공합니다. GitHub CLI에서 실제 다운로드한 아카이브 경로를 사용해 확인하세요. `.sha256` 파일이 아닌 아카이브 자체를 검증합니다.

```sh
gh attestation verify ./qhud-vX.Y.Z-linux-x86_64.tar.gz --repo chquandogong/qhud
```

v0.7.2 이후 릴리스에는 CycloneDX SBOM `qhud-vX.Y.Z-sbom.cdx.json`과 `.sha256` 파일, 별도의 출처 증명도 포함됩니다. [SBOM 검증 →](docs/i18n/ko/docs/GUIDE.md)

### Windows

ZIP을 풀고 버전 디렉터리 안의 `qhud.exe`를 실행합니다. Microsoft Edge WebView2 Runtime이 필요합니다. 포터블 패키지는 바로가기나 자동 시작을 등록하지 않습니다. 사전 요구사항, 소스 빌드, 설정은 [Windows 가이드](docs/i18n/ko/docs/05-ops/WINDOWS.md)를 참조하세요.

### Linux

아카이브와 SHA-256 파일을 같은 디렉터리에 다운로드한 뒤 실행합니다.

```sh
sha256sum -c qhud-v0.8.6-linux-x86_64.tar.gz.sha256
tar -xzf qhud-v0.8.6-linux-x86_64.tar.gz
install -Dm755 qhud-v0.8.6-linux-x86_64/qhud "$HOME/.local/bin/qhud"
"$HOME/.local/bin/qhud"
```

Ubuntu 24.04 런타임 의존성에는 `libwebkit2gtk-4.1-0`, `libgtk-3-0`, 트레이용 `libayatana-appindicator3-1`이 포함됩니다.
[소스 빌드 및 GNOME 자동 시작 →](docs/i18n/ko/docs/05-ops/RUNBOOK.md)

<!-- qhud:anchor -->
<a id="everyday-use"></a>

## 일상적인 사용

- **이동 및 크기 변경:** 머리글이나 바닥글을 드래그하고 모서리 손잡이로 크기를 변경합니다.
- **확인:** 계정 행이나 세션 타일을 선택합니다. 게이지에 마우스를 올리면 정확한 초기화 시간을 볼 수 있습니다.
- **사용량 조회.** 상단의 ⟳를 누르면 전체 공급자를, 공급자 이름 옆의 ⟳를 누르면 해당 공급자를 새로고침합니다.
- **5분 자동 갱신.** Codex, Claude, Antigravity 옆의 **자동 꺼짐**을 눌러 필요한 공급자만 **자동 5분**으로 설정하세요. 계정별로 마지막 성공 시각이 표시됩니다. Windows에서는 Antigravity 앱을 켜 두면 자동으로 조회합니다. 앱을 닫은 상태에서는 ⟳를 눌러 로그인한 독립 CLI에서 사용량을 조회하세요.
- **계정 추가.** Codex 또는 Claude 개인·팀 프로필을 등록한 뒤 ZIP에 동봉된 PowerShell 스크립트로 로그인하고 해당 공급자를 새로고침합니다. [Windows 프로필 설정](docs/i18n/ko/docs/GUIDE.md#windows-personal-and-team-profiles)
- **Windows에서 다시 연결하기.** 인증이 만료된 행에서는 **다시 로그인**을, 격리된 프로필에 다른 계정이나 조직이 연결된 경우에는 **이 계정으로 로그인**을 누르세요. qhud는 이메일과 작업공간을 확인한 뒤 연결을 갱신하고 사용량을 조회합니다.
- **미리 보기:** 트레이의 *Pin above windows*(창 위에 고정)를 사용합니다.
- **종료:** 트레이에서 *Quit qhud*(qhud 종료)를 선택합니다.

**이미 실행 중인** 위젯에는 다음 명령으로 같은 작업을 할 수 있습니다.

```sh
qhud --refresh-all
qhud --peek
```

[명령, 계정 설정, 문제 해결 →](docs/i18n/ko/docs/GUIDE.md)

<!-- qhud:anchor -->
<a id="understand-the-numbers"></a>

## 숫자의 의미

백분율은 **계정과 기간**에 속합니다. Spark 5H/7D를 포함한 모델별 한도는 공급자가 해당 로그인에 대해 반환하는 경우에만 나타납니다. 없는 한도를 임의의 0으로 채우지 않으며, 한 계정의 저장된 사용량을 다른 계정의 이름 아래 재사용하지 않습니다.

저장된 값에는 경과 시간이 표시됩니다. 초기화까지 남은 시간은 카운트다운이며, 게이지에 마우스를 올리면 정확한 날짜와 시간을 볼 수 있습니다. 로컬 관찰은 공급자 API를 요청하지 않습니다. Claude 사용량 조회는 설치된 Claude Code CLI가 처리합니다. Codex는 작업공간 조회에 기존 액세스 토큰을 사용할 수 있습니다. 토큰 갱신은 공급자 CLI가 관리합니다. Antigravity 독립 CLI 1.5.22 이상은 데스크톱 앱을 열지 않고 저장된 Google 로그인으로 사용량을 조회합니다. CLI는 이메일을 반환하지 않으므로 **수동 조회 · 이메일 미확인**에 최신 사용량을 한 번 표시합니다. **이전 계정 확인 기록**을 펼치면 이메일이 확인된 계정의 이전 사용량을 볼 수 있습니다.

초기화권은 수동으로 한도를 초기화할 수 있는 횟수입니다. 조회 응답에 수량이 없으면 Claude 사용량 페이지에서 마지막으로 확인해 기록한 값과 확인 시각을 볼 수 있습니다. 배지를 펼치면 종류별 개수와 만료 시각이 표시됩니다. 만료된 초기화권은 합계에서 빠집니다. 사용량 막대 옆의 카운트다운은 해당 한도가 자동으로 초기화될 때까지 남은 시간입니다.

계정 설정은 저장소 밖에 보관합니다. [설정 및 데이터 가이드](docs/i18n/ko/docs/GUIDE.md#configuration-and-local-data)를 참조하세요.

<!-- qhud:anchor -->
<a id="explore-the-documentation"></a>

## 문서 살펴보기

설계 결정과 역사 기록을 포함한 모든 문서를 영어, 한국어, 중국어 간체로 제공합니다.

| 시작하기 | 더 알아보기 |
| --- | --- |
| [사용자 가이드](docs/i18n/ko/docs/GUIDE.md) | [아키텍처](docs/i18n/ko/docs/03-spec/ARCHITECTURE.md) |
| [Windows 설정](docs/i18n/ko/docs/05-ops/WINDOWS.md) · [Linux 운영](docs/i18n/ko/docs/05-ops/RUNBOOK.md) | [명세](docs/i18n/ko/docs/03-spec/SPEC.md) · [결정 로그](docs/i18n/ko/docs/02-decisions/DECISION_LOG.md) |
| [기여 안내](docs/i18n/ko/CONTRIBUTING.md) | [테스트 계획](docs/i18n/ko/docs/04-quality/TEST_PLAN.md) · [위험 등록부](docs/i18n/ko/docs/04-quality/RISK_REGISTER.md) |
| [변경 이력](docs/i18n/ko/CHANGELOG.md) | [전체 문서 색인](docs/i18n/ko/docs/README.md) |
| [저장소 운영](docs/i18n/ko/docs/05-ops/REPOSITORY.md) | [보안 정책](SECURITY.md) · [지원](SUPPORT.md) |

<!-- qhud:anchor -->
<a id="work-with-this-repository"></a>

## 저장소에 참여하기

버그나 범위가 정해진 제안은 [이슈 양식](https://github.com/chquandogong/qhud/issues/new/choose)으로,
`main`의 변경은 풀 리퀘스트로 제출합니다. Linux·Windows·문서·의존성 검토·CodeQL
필수 검사가 통과해야 병합할 수 있습니다. 보고·PR에 필요한 정보는
[기여 가이드](docs/i18n/ko/CONTRIBUTING.md)에, 브랜치와 릴리스 태그 보호,
보안 절차, 1인 private·팀 private·public 운영의 차이는
[저장소 운영 가이드](docs/i18n/ko/docs/05-ops/REPOSITORY.md)에 설명합니다.
취약점은 공개 이슈 대신 [비공개 신고 절차](SECURITY.md)로 보고합니다.

<!-- qhud:anchor -->
<a id="contribute"></a>

## 기여하기

버그 보고, 문서 정정, 번역 개선은 **English, 한국어, 简体中文**으로 환영합니다. [기여 가이드](docs/i18n/ko/CONTRIBUTING.md)를 읽거나 [이슈를 작성](https://github.com/chquandogong/qhud/issues/new/choose)하세요.

qhud는 독립 프로젝트이며 Anthropic, OpenAI, Google과 제휴 관계가 없습니다. 공급자 이름은 호환 도구를 식별하기 위해 사용합니다.

[MIT 라이선스](LICENSE) · [qmonster](https://github.com/chquandogong/qmonster) 기반
