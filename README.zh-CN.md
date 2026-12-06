<!-- qhud:languages -->
<p align="center">
  <a href="README.md">한국어</a> · <a href="README.en.md">English</a> · <strong>简体中文</strong>
</p>
<!-- /qhud:languages -->

<p align="center">
  <img src="docs/assets/qhud-banner.svg" alt="qhud — 一眼掌握 AI 用量、重置时间与会话" width="100%">
</p>

<p align="center">
  <strong>Claude Code、Codex 和 Antigravity</strong> 的安静桌面助手。<br>
  在一个地方查看账户用量、重置时间和受支持的终端会话。
</p>

<p align="center">
  <a href="https://github.com/chquandogong/qhud/releases/latest"><img src="https://img.shields.io/github/v/release/chquandogong/qhud?style=flat-square&color=28a99e" alt="最新版本"></a>
  <a href="https://github.com/chquandogong/qhud/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/chquandogong/qhud/ci.yml?branch=main&style=flat-square&label=build" alt="Ubuntu 和 Windows 构建状态"></a>
  <img src="https://img.shields.io/badge/platforms-Linux%20%7C%20Windows-52677d?style=flat-square" alt="Linux 和 Windows">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-52677d?style=flat-square" alt="MIT 许可证"></a>
</p>

<p align="center">
  <a href="#install">下载</a> · <a href="docs/i18n/zh-CN/docs/GUIDE.md">用户指南</a> · <a href="docs/i18n/zh-CN/docs/README.md">文档</a> · <a href="https://github.com/chquandogong/qhud/wiki">GitHub Wiki</a> · <a href="docs/i18n/zh-CN/CONTRIBUTING.md">参与贡献</a>
</p>

---

<!-- qhud:anchor -->
<a id="one-view-for-your-ai-work"></a>

## 一个视图，掌握 AI 工作

qhud 将分散在各个命令行界面的账户配额和会话状态集中到小巧的桌面组件。它使用 [qmonster](https://github.com/chquandogong/qmonster) 的观测流水线，采用 Rust/Tauri 后端和轻量 webview，构建无需 Node.js 或 npm。

| 查看内容 | 获得的信息 |
| --- | --- |
| **用量与重置** | 账户时间窗口、可用时的模型独立配额池、重置倒计时和准确重置时刻。 |
| **账户信息** | 独立账户/工作区行及重启后仍标注时间的快照。Codex 在本地登录含邮箱时自动显示邮箱；操作者标签优先，缺少邮箱则回退到账户 ID。 |
| **连接和方案** | 展开供应商名称可查看连接状态。每个邮箱下按个人和团队分别展示用量。已确认的 Claude 个人 Free 套餐没有配额时显示“不提供用量”。点击已识别的套餐可展开模型指南。 |
| **套餐月费** | 每个标签显示一个金额，即月付标价或年付折合的月均价。`m` 表示月付，`y` 表示年付。韩语界面的 Google AI Pro 以韩元显示。 |
| **会话活动** | 在受支持的 Linux 环境中：状态、上下文压力、模型、推理力度、分支、工作目录和冲突指示。 |
| **新旧程度** | 每 2 秒检查本地数据。可启用每五分钟自动查询供应商用量，或点击 ⟳ 立即查询。 |
| **系统用量与关于** | 低调显示 CPU、内存、受支持 GPU、磁盘和网络历史；选择指标查看详情。About 显示构建版本、作者 Chenghao Quan 和[主页](https://chquandogong.github.io/CHENGHAO-QUAN/)。 |

<!-- qhud:anchor -->
<a id="a-compact-view-with-room-for-detail"></a>

## 小巧概览，也容得下细节

<table>
  <tr>
    <td align="center"><img src="docs/assets/widget-compact.png" width="260" alt="演示模式下的原生 Linux 构建：供应商用量、会话卡片与底部系统条"><br><sub>紧凑的会话概览</sub></td>
    <td align="center"><img src="docs/assets/widget-expanded.png" width="260" alt="演示模式下的原生 Linux 构建：展开的会话及冲突详情"><br><sub>需要时展开详情</sub></td>
    <td align="center"><img src="docs/assets/widget-about.png" width="260" alt="原生 Linux 构建的 About 对话框：版本、作者、主页与 GitHub 链接"><br><sub>About</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/assets/widget-windows-compact.png" width="260" alt="已发布的 qhud v0.7.4 在隔离演示模式下于 Windows 原生运行：供应商用量、会话卡片与底部系统条"><br><sub>Windows · 紧凑的会话概览</sub></td>
    <td align="center"><img src="docs/assets/widget-windows-expanded.png" width="260" alt="已发布的 qhud v0.7.4 在隔离演示模式下于 Windows 原生运行并展开会话详情"><br><sub>Windows · 展开详情</sub></td>
    <td align="center"><img src="docs/assets/widget-windows-about.png" width="260" alt="已发布的 qhud v0.7.4 在 Windows 原生运行，About 对话框显示版本、作者、主页与 GitHub 链接"><br><sub>Windows · About</sub></td>
  </tr>
</table>

*第一行为 v0.7.3 之后 `main` 的原生 Linux 构建在 `--demo`、默认缩放下的画面（600×880 窗口，于 Ubuntu 24.04 的 Xvfb 中由 WebKitGTK 渲染）。第二行为已发布的 v0.7.4 Windows WebView2 构建，在全新默认缩放配置中运行并通过 Windows Graphics Capture 以 394×522 捕获。两次运行都使用合成数值，Windows 运行还使用了全新、隔离的供应商/配置主目录；两行均不含实时账户。实际账户行和可显示的模型窗口取决于供应商、登录和平台。*

<!-- qhud:anchor -->
<a id="platform-support"></a>

## 平台支持

| 能力 | Linux x86_64 | Windows x64 |
| --- | --- | --- |
| 原生桌面组件 | GTK / WebKitGTK | WebView2，无需 WSL |
| 账户用量与重置时间 | 支持 | 支持 |
| 多个已登录配置目录 | 支持 | 支持 |
| 终端窗格观测 | tmux / herdr | 不支持原生 Windows 终端标签页 |
| 桌面集成 | 参考环境：Ubuntu 24.04、GNOME/Wayland 经 XWayland | 原生窗口与托盘，不保证 Linux 桌面层行为 |
| 分发 | 便携 `.tar.gz` | 便携 `.zip` |

其他 Linux 桌面尽力支持。不发布 macOS 包。没有受支持的多路复用器时，qhud 显示真实本地账户和零窗格。示例数据仅通过 `--demo` 提供。

<!-- qhud:anchor -->
<a id="install"></a>

## 安装

**当前版本：[v0.8.6](https://github.com/chquandogong/qhud/releases/tag/v0.8.6)。** 两平台构建/测试均为发布门槛，每份压缩包都有 SHA-256 文件。

| 下载 | 校验 |
| --- | --- |
| [Windows x64 ZIP](https://github.com/chquandogong/qhud/releases/download/v0.8.6/qhud-v0.8.6-windows-x86_64.zip) | [SHA-256](https://github.com/chquandogong/qhud/releases/download/v0.8.6/qhud-v0.8.6-windows-x86_64.zip.sha256) |
| [Linux x86_64 tarball](https://github.com/chquandogong/qhud/releases/download/v0.8.6/qhud-v0.8.6-linux-x86_64.tar.gz) | [SHA-256](https://github.com/chquandogong/qhud/releases/download/v0.8.6/qhud-v0.8.6-linux-x86_64.tar.gz.sha256) |

在 v0.8.6 中，关闭 Windows 版 Antigravity 后，仍可点击 ⟳ 查询配额。小组件仅显示一组手动查询结果及其确认时间。展开历史记录即可查看此前已确认邮箱的用量。 [v0.8.6 发布说明](docs/i18n/zh-CN/docs/05-ops/releases/v0.8.6.md)

当前 release workflow 发布的压缩包还带 GitHub 构建来源证明。使用 GitHub CLI 时，将文件名替换为实际下载的压缩包路径；验证压缩包本身，而非其 `.sha256` 配套文件。

```sh
gh attestation verify ./qhud-vX.Y.Z-linux-x86_64.tar.gz --repo chquandogong/qhud
```

v0.7.2 之后的发布还包含 CycloneDX SBOM `qhud-vX.Y.Z-sbom.cdx.json`、其 `.sha256` 文件及单独的来源证明。[验证 SBOM →](docs/i18n/zh-CN/docs/GUIDE.md)

### Windows

解压 ZIP，运行版本目录内的 `qhud.exe`。需要 Microsoft Edge WebView2 Runtime。便携包不注册快捷方式或自动启动。前提、源码构建与配置见 [Windows 指南](docs/i18n/zh-CN/docs/05-ops/WINDOWS.md)。

### Linux

将压缩包及 SHA-256 文件下载到同一目录后：

```sh
sha256sum -c qhud-v0.8.6-linux-x86_64.tar.gz.sha256
tar -xzf qhud-v0.8.6-linux-x86_64.tar.gz
install -Dm755 qhud-v0.8.6-linux-x86_64/qhud "$HOME/.local/bin/qhud"
"$HOME/.local/bin/qhud"
```

Ubuntu 24.04 运行时依赖包括 `libwebkit2gtk-4.1-0`、`libgtk-3-0` 和用于托盘的 `libayatana-appindicator3-1`。[源码构建与 GNOME 自启动 →](docs/i18n/zh-CN/docs/05-ops/RUNBOOK.md)

<!-- qhud:anchor -->
<a id="everyday-use"></a>

## 日常使用

- **移动和缩放：** 拖动顶部或页脚，使用角落控点调整大小。
- **查看详情：** 选择账户行或会话卡片；悬停仪表查看准确重置时间。
- **刷新用量。** 点击顶部 ⟳ 刷新全部供应商，或点击供应商旁的 ⟳ 仅刷新该供应商。
- **每五分钟刷新。** 点击 Codex、Claude 或 Antigravity 旁的**自动已关**，即可为该供应商开启**自动 5 分钟**。每个账户显示上次成功查询的时间。在 Windows 上保持 Antigravity 桌面应用运行即可自动查询。关闭应用后，可点击 ⟳ 通过已登录的独立 CLI 手动查询。
- **连接其他账户。** 注册 Codex 或 Claude 的个人或团队档案，用 ZIP 内的 PowerShell 脚本登录后刷新对应供应商。[Windows 档案设置](docs/i18n/zh-CN/docs/GUIDE.md#windows-personal-and-team-profiles)
- **在 Windows 中重新连接。** 凭据过期时，点击该账户行的**重新登录**。如果独立配置已连接其他账户或组织，请点击**登录此账户**。qhud 核对邮箱和工作区后更新连接并查询用量。
- **临时置顶：** 使用托盘 *Pin above windows*。
- **退出：** 在托盘选择 *Quit qhud*。

对**已经运行**的组件，可使用对应快捷命令：

```sh
qhud --refresh-all
qhud --peek
```

[命令、账户设置与故障排查 →](docs/i18n/zh-CN/docs/GUIDE.md)

<!-- qhud:anchor -->
<a id="understand-the-numbers"></a>

## 理解数字

百分比属于一个**账户和时间窗口**。Spark 5H/7D 等模型独立限额，只有供应商为该登录返回时才显示。缺失限额不会以虚构零值填充，一个账户保存的用量不会套用另一账户名称。

保存读数标明时间。剩余重置时间是倒计时，悬停仪表可看准确日期和时间。本地观测不请求供应商 API。由已安装的 Claude Code CLI 查询 Claude 账户用量。Codex 可使用已有的访问令牌查询工作区。供应商 CLI 管理令牌续期。独立 Antigravity CLI 1.5.22 或更高版本可以使用已保存的 Google 登录查询配额，无需打开桌面应用。CLI 响应不含邮箱，**手动查询 · 邮箱未确认**只显示一组最新读数。展开**之前确认的账号记录**可查看此前已核实邮箱的用量。

重置券表示可手动重置限额的次数。如果用量响应未给出数量，Claude 可显示上次在用量页记录的数量和确认时间。展开徽标可查看每种券的数量与到期时间。已过期的券会从总数中扣除。用量条旁的倒计时显示该限额距自动重置还有多久。

账户设置保留在仓库外。见[配置与本地数据指南](docs/i18n/zh-CN/docs/GUIDE.md#configuration-and-local-data)。

<!-- qhud:anchor -->
<a id="explore-the-documentation"></a>

## 探索文档

全部文档，包括设计决策和历史记录，均提供英语、韩语和简体中文。

| 从这里开始 | 深入了解 |
| --- | --- |
| [用户指南](docs/i18n/zh-CN/docs/GUIDE.md) | [架构](docs/i18n/zh-CN/docs/03-spec/ARCHITECTURE.md) |
| [Windows 设置](docs/i18n/zh-CN/docs/05-ops/WINDOWS.md) · [Linux 运维](docs/i18n/zh-CN/docs/05-ops/RUNBOOK.md) | [规格](docs/i18n/zh-CN/docs/03-spec/SPEC.md) · [决策日志](docs/i18n/zh-CN/docs/02-decisions/DECISION_LOG.md) |
| [参与贡献](docs/i18n/zh-CN/CONTRIBUTING.md) | [测试计划](docs/i18n/zh-CN/docs/04-quality/TEST_PLAN.md) · [风险登记](docs/i18n/zh-CN/docs/04-quality/RISK_REGISTER.md) |
| [更新日志](docs/i18n/zh-CN/CHANGELOG.md) | [完整文档索引](docs/i18n/zh-CN/docs/README.md) |
| [仓库运维](docs/i18n/zh-CN/docs/05-ops/REPOSITORY.md) | [安全政策](SECURITY.md) · [支持](SUPPORT.md) |

<!-- qhud:anchor -->
<a id="work-with-this-repository"></a>

## 参与仓库维护

缺陷和范围明确的提案使用 [issue 表单](https://github.com/chquandogong/qhud/issues/new/choose)，
修改 `main` 则提交 pull request。合并前须通过 Linux、Windows、文档、依赖审查和
CodeQL 必需检查。[贡献指南](docs/i18n/zh-CN/CONTRIBUTING.md)说明报告和 PR 的内容；
[仓库运维指南](docs/i18n/zh-CN/docs/05-ops/REPOSITORY.md)说明受保护分支、发布标签、
安全流程，以及个人 private、团队 private 和 public 仓库的策略差异。
漏洞请通过[私密报告流程](SECURITY.md)提交，不要发布公开 issue。

<!-- qhud:anchor -->
<a id="contribute"></a>

## 参与贡献

欢迎用 **English、한국어 或简体中文**提交缺陷报告、文档修正和翻译改进。可先阅读[贡献指南](docs/i18n/zh-CN/CONTRIBUTING.md)，或[创建 issue](https://github.com/chquandogong/qhud/issues/new/choose)。

qhud 是独立项目，与 Anthropic、OpenAI 或 Google 无关联。供应商名称用于标识兼容工具。

[MIT 许可证](LICENSE) · 基于 [qmonster](https://github.com/chquandogong/qmonster) 构建
