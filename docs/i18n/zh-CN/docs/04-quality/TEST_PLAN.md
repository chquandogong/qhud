<!-- qhud:languages -->
<p align="center">
  <a href="../../../ko/docs/04-quality/TEST_PLAN.md">한국어</a> · <a href="../../../../04-quality/TEST_PLAN.md">English</a> · <strong>简体中文</strong>
</p>
<!-- /qhud:languages -->

<!-- qhud:anchor -->
<a id="test_plan"></a>

# 测试计划

> 状态：已在开发构建中检查 Windows 供应商面板 · 日期：2026-12-06 · 负责人：chquandogong

<!-- qhud:anchor -->
<a id="automated-gates"></a>

## 自动化门槛

CI 在推送到 `main` 及 pull request 时运行；`codex/**` 分支通过草稿 PR 验证。Ubuntu 24.04 使用规范固定 Git 依赖，执行：

```bash
cargo fmt --all --check
cargo clippy --locked --all-targets -- -D warnings
cargo test --locked --all-targets
node --test tests/*.test.cjs
cargo build --locked --release
```

Windows MSVC 通过构建脚本使用限定范围的依赖补丁：

```powershell
./scripts/Build-Windows.ps1 -Test -VisualStudioPath '<Visual Studio installation>'
git diff --exit-code -- Cargo.toml Cargo.lock
./tests/connect-account.test.ps1
```

CI 还使用 Node 22 运行独立的 Ubuntu `repository-integrity` 作业：

```bash
node scripts/check-repository.mjs
```

它检查包、Tauri 和 lockfile 版本是否一致，韩语 README 副本是否逐字节相同，当前发布说明与安装示例，英语、韩语、简体中文文档文件集及发布说明的语言链接，以及本地 Markdown 链接目标。仅修改文档时可在本地运行此命令，无需编译 Rust；推送或 pull request 的 CI 仍执行所有作业。

`-Test` 在同一依赖上下文先运行 qhud Rust 测试，再构建。运行 Node 22 前端测试，检查供应商状态、账户身份、模型说明和系统指标。Windows 命令结束后脚本恢复规范 lockfile；Linux 构建无需同级检出或 Windows 补丁。发布等待 Ubuntu 和 Windows 测试、构建全部成功。

2026-09-07：[CI 34117359064](https://github.com/chquandogong/qhud/actions/runs/34117359064) 在 `1514e09` 上通过：Ubuntu fmt/clippy、**98/98 项测试**和 release 构建；Windows **98/98 项测试**、release 构建及规范依赖文件检查。本地 Windows 脚本也通过 98/98 项测试和 release 构建。

2026-09-11，v0.7.1 Ubuntu 本地门槛通过：格式和 clippy 无误、**127/127 项 Rust 测试**、**6/6 项 Node 测试**及 2 m 08 s release 构建。这是本地代码树证据；release workflow 运行仍是公开发布记录。

2026-09-07，重新验证公开 v0.6.0 Linux 产物，补上 v0.6.0 所记录的缺口。下载发布 tarball，SHA-256 与配套文件一致，将同一二进制安装至 `~/.local/bin/qhud` 并与产物比较哈希，在参考机器重新运行。环境：Ubuntu 24.04.3、GNOME Shell 46.0 Wayland、内核 7.0.0-28、eDP-1 2560×1600 + HDMI-1 3840×2160，均 scale 1、webkit2gtk 2.52.6、herdr 0.7.5、rustc 1.94.1。同一代码树本地也通过 fmt、clippy `-D warnings`、98/98 测试，并在 6 m 21 s 内从固定 Git 依赖完成 release 构建，无同级检出目录。

<!-- qhud:anchor -->
<a id="unit-coverage"></a>

## 单元覆盖

用同一个登录账号下的 Free 和 `self_serve_business_prolite` 工作区进行检查。团队用量应仅显示一行，没有重复的状态行，Free 用量应单独显示。不同工作区 ID 不得继承 Premium 席位。

- `view.rs`：百分比限制和取整、字节可读化、`~` 折叠、标签截断。完整 `PaneReport` 构造为上游私有；映射由下方实机清单覆盖。
- 账户切换后的保存配额归属、无 mux 时本地账户行、重启后仅 scope 和仅额外支出快照。
- Codex 模型池经两个供应商解析器及账户行合并，保留模型名、5H/7D 时长、用量和重置。夹具不证明某个真实账户当前拥有这些池。
- 系统指标测试覆盖预热、计数器重置、有限且带时间的历史、长间隔速率拒绝与历史重置辅助函数、磁盘/网络汇总过滤、适配器选择及平台 GPU 解析器。`tests/system-metrics.test.cjs` 检查 null 与零的区别、固定历史槽和自适应速率刻度。它还断言 Codex 套餐标签的准确文本 Pro 100、Pro 200、Pro 500、显式覆盖值的优先级，以及未知传输值不会显示。
- About 测试拒绝除命名作者和仓库外的所有链接目标；版本来自 Cargo 构建元数据。

<!-- qhud:anchor -->
<a id="manual-verification-checklist--system-metrics-and-about"></a>

## 手工验证清单 — 系统指标与 About

| 检查 | 操作 | 通过标准及证据日期 |
| --- | --- | --- |
| 系统诊断 | 运行 `qhud --system-dump` | 等待两次采样；输出仅系统 JSON；不可用计数器为 null 而非零 |
| 历史和详情 | 观察 60 s，用指针和键盘选择每个可见指标 | 最多 30 个有序点；单位/详情正确；再次选择关闭 |
| 隐藏/恢复 | 隐藏或最小化超过 10 s 后重新显示 | 清空旧历史及速率基线，无恢复尖峰 |
| 可选 GPU | 将支持的适配器与独立 OS/驱动计数器比较 | 同一适配器和相近区间；不支持 GPU 保持隐藏 |
| About | 打开 qhud 名称，测试关闭方式及两个链接 | 内嵌版本正确；焦点返回；只打开主页/仓库 |

2026-09-11，在 Ubuntu 上安装的 v0.7.1 构建显示了 CPU、内存、Intel GPU、磁盘及网络历史。`--system-dump` 测得 Intel Arc GPU 为 24.8%，同一区间独立 i915 rc6 空闲驻留计算也为 24.8%。这只验证一台 Intel/i915 主机，并不代表所有适配器或操作系统。

<!-- qhud:anchor -->
<a id="manual-verification-checklist--ubuntu-desktop-layer"></a>

## 手工验证清单 — Ubuntu 桌面层

每次窗口层级变更后在目标机器运行：

| 检查 | 命令 / 操作 | 通过标准及证据日期 |
| --- | --- | --- |
| 底层 + 固定 + 跳过 | `xprop -id $(xdotool search --class qhud \| tail -1) _NET_WM_STATE _NET_WM_DESKTOP` | 四项状态齐全；desktop `4294967295`；**2026-09-07 在公开 v0.6.0 产物通过** |
| 保持在窗口下 | 将任意应用拖过组件 | 组件绝不上浮 |
| 工作区固定 | 切换工作区 | 所有工作区可见 |
| 跨显示器移动 | 拖顶部栏到另一显示器 | 重启后位置保留 |
| 调整大小 | 拖动 ◢ 控点 | 内容重排，重启后保留 |
| 本地回退 | 停止活动 tmux/herdr 服务器 | 保留真实账户和带时间配额；无示例窗格或 `DEMO` 标签 |
| 默认真实数据 | `qhud --dump` 和 `qhud --demo --dump` | 无标志时 `source` 为 `live`/`local`，显示真实窗格；有标志时 `source` 为 `demo`，显示三个设计稿窗格；**2026-09-07 通过** |
| 显式演示 | 关闭现有实例后启动 `qhud --demo` | `DEMO` 标签；卡片对应设计稿 |
| 实时恢复 | 启动 tmux 和 AI CLI | ≤12 s 内获得实时数据，10 s 重探测 + 2 s 轮询；2026-08-05 |
| 实时观测 | 读取组件 stderr 启动行 | `live via herdr` 只含窗格数量、不含窗格标签；**2026-09-07 通过**，8 窗格 |
| 各供应商刷新 | `qhud --refresh-all`，再读组件 stderr | 三供应商均无错误回答；日志只含汇总数量，不含账户 ID 或用量值 |
| 像素持续绘制 | 间隔数秒两次 `xwd -id <window> \| md5sum` | 哈希**不同**，页脚时钟每秒重绘；**2026-09-07 通过**。相同哈希表示帧冻结（D-017） |
| 帧守卫已启动 | 在组件 stderr 搜索 `frame guard armed` | 每次进程启动恰好一行；**2026-09-07 通过**。缺失意味着采样失败，冻结将无法检测 |
| 视觉一致性 | 与 `docs/assets/widget-*.png` 对照 | 配色、卡片、仪表、标签与设计稿一致 |
| GNOME 概览 | 打开 Activities / 工作区手势 | ⏳ 组件可能作为窗口出现，已接受 R2；之后必须回到底层 |
| 锁定 / 解锁 | 锁屏，再解锁 | ⏳ 仍为 below + sticky，用 `xprop` 重查 |
| 挂起 / 恢复 | 挂起，再恢复 | ⏳ 同锁定/解锁 |
| 全屏应用 | 在组件所在显示器全屏一个窗口 | ⏳ 组件绝不透出 |
| 显示器热插拔 | 拔出并重插外接显示器 | ⏳ 可通过托盘 → Reset position 恢复 |

⏳ 项来自 Codex 交叉验证（CV 日志），等待首次实机验证。其中锁定/解锁、挂起/恢复正是触发 D-017 冻结的显示器睡眠条件，该问题由现场发现，而非此清单。在实际执行前，唯一路径证据是帧守卫现场统计：journal 覆盖 2026-08-26 → 09-07，**28 次检测、28 次第一级恢复、0 次重新执行、0 次操作者可见事故**。

2026-08-05（D-008）：自行驱动几何实现后，在两台显示器上重新验证点击派发、拖动移动和控点缩放，均精确到像素；合成输入证据见 DECISION_LOG D-008。

<!-- qhud:anchor -->
<a id="manual-verification-checklist--windows-and-account-usage"></a>

## 手工验证清单 — Windows 和账户用量

要验证每五分钟刷新，请在各供应商旁启用此功能并保持小组件运行。不按 ⟳，连续两次记录每个账户的上次成功时间。即使百分比相同，也要分别检查个人和团队行的时间。查询失败的账户应保留原时间。关闭并重新启动 Antigravity 服务，确认查询恢复。

在 Windows 上关闭 Antigravity，保持 qhud 运行并启用五分钟自动刷新。等待一个周期后，Antigravity 的确认时间应仍为上次查询成功的时间。点击 ⟳，确认**手动查询 · 邮箱未确认**显示一组最新配额和新的查询时间。展开**之前确认的账号记录**，核对已保存的邮箱、套餐、用量和原始时间。在应用关闭期间再等待一个周期，确认手动查询时间保持不变。桌面服务返回已验证邮箱的新读数后，应恢复显示该账号的当前用量。

- 启动原生 WebView2 应用，移动和调整大小，验证托盘、已有实例的 `--peek` 以及显式刷新控件。
- 无 tmux/herdr 后端时，确认零窗格及真实账户行。重启后刷新结果仍带日期，不替换为模拟用量。
- 缩小窗口或显示多个账户/模型行。所有配额和重置均可滚动访问，窗格和页脚控件仍保留。
- 确认模型名称及重置倒计时可读。服务器缺少的模型限额保持缺失，不填零、不使用其他账户用量。
- 验证后台 CLI 探测不弹控制台窗口。原生 Windows 终端标签页监控不在当前支持范围。

- 测试返回零次重置和缺少该字段的两种响应，前者应显示零，后者应保持未知。比较共享同一个 Codex 工作区的两次登录，并在刷新期间切换原生 Antigravity 账户。仅应显示归属匹配的读数。
- 同时配置个人和团队档案后刷新。确认同一邮箱下先列个人，再列团队，包括等待连接的档案。重启后检查各工作区的用量和重置时间。
- 检查网页核实的 Claude Free 个人档案与付费团队并列时，未返回配额的个人行显示**不提供用量**，并隐藏仪表。收到与该个人账户匹配的用量行后应优先显示该行。
- 检查 Codex 和 Claude Standard/Premium 席位、未知席位和周期、自定义定价、Free、仅有连接状态的档案及韩语 Google AI Pro。核对单一月均价、已确认的 `m`/`y`、周期未知时无后缀的月付参考价，以及席位未知时的起价和详情。账户、工作区或套餐不匹配的结算记录不得提供周期。在窄窗口确认后缀完整、单色蓝条中 $500 的长度为 $200 的 2.5 倍，用量条单独显示。

2026-11-25 在 Windows 开发构建中修复了一个原先连接其他邮箱的 Claude 团队配置。登录后，小组件显示了该团队的最新用量，默认个人配置仍可查询。PowerShell 5.1 和 7 的模拟账户测试覆盖了取消登录、邮箱或工作区不符、Codex 工作区不唯一以及保留现有配置。另一个 Windows 控制台测试使用模拟 CLI 运行了内置助手。前端测试验证了按组织匹配重置券记录、明确的零次、过期重置券和优先采用供应商返回的次数。

2026-11-23 在 Windows 本地构建中确认，Codex 可同时显示个人和团队行。Claude 在同一邮箱下显示没有仪表的 Free 个人行和带用量的付费团队行。

2026-11-24 在 Windows 本地构建中确认，个人、团队和 Free 账户行均能显示价格标签。在另一次浏览器测试中，使用模拟账户在 361px 和 394px 窗口宽度下测量，两种宽度下 $200 均为 64px，$500 均为 160px。

在 Windows 预发布小组件的辅助功能树中，已核对年付团队的折合月价、以韩元显示的 Google 月付定价，以及周期未知时未标注后缀的月付参考价。最后一次桌面截图显示的是 Windows 锁屏。另一项 Chromium 检查使用模拟账户，在 320px、394px 和 548px 窗口下确认后缀完整且只有一条蓝色填充。在 320px 宽度下，$200 和 $500 分别为 58px 和 145px。在 394px 与 548px 宽度下，两者分别为 64px 和 160px。

在 2026-11-23 测试的开发构建中，187 项 Rust 测试和 50 项 Node 测试通过。在原生 WebView2 小组件中展开已保存的 Codex 团队 Standard 席位的**支持模型**，可以看到模型示例、工作区权限条件和核对日期。该行仍显示配置等待连接。这次检查涵盖模型说明和待连接状态，账户实时用量和具体模型权限仍需登录后核实。

2026-10-02，对已发布 v0.7.4 产物进行发布后 Windows 视觉验证。下载的
`qhud-v0.7.4-windows-x86_64.zip` 的 SHA-256 与
`d1c5bcbd7177075fcf00d48cd1d9a2239f8415f97b3ec945eaeeaa59a3a098cf`
一致，解压后的可执行文件报告版本 0.7.4。原生 WebView2 构建以隔离 `--demo` 模式
运行，使用合成数值、隔离的全新供应商/配置主目录及全新的 100% 缩放配置。在默认缩放下，
CPU/MEM/GPU/DISK/NET 系统条在经验证的普通 394 像素及窄 361 像素窗口宽度中均无重叠。
通过 Windows Graphics Capture 保留了紧凑、展开与 About 三张 394×522 图像；About
显示 v0.7.4 及主页和 GitHub 链接。未使用实时账户。本次检查未验证链接打开、移动/缩放
持久化、托盘、`--peek`、刷新或后台 CLI 行为。

2026-10-01，对已发布 v0.7.3 产物进行发布后 Windows 验证。下载的
`qhud-v0.7.3-windows-x86_64.zip` 的 SHA-256 与
`d6268bfd696e2a9c8b17d77a6590bfb11df18d73498e9d96f627998114183d4f`
一致。解压后的可执行文件报告版本 0.7.3。真实 Codex 账户报告原始方案值 `pro` 时，
小组件显示 **Pro 200**。About 显示 v0.7.3，Windows 原生 WebView2 小组件显示 CPU、
内存、GPU、磁盘和网络指标。使用一张私有本地截图确认渲染结果，随后将其删除；
未保留真实账户截图。

安装后已验证本地 Windows v0.6.0 显示、账户邮箱、模型/重置行、显式 Codex 刷新以及实际 app-server 回退。安装可执行文件 SHA-256：`3D688DB2F90E6D4780C0F016CB0CED1572189AC83FC1658F73A6688D1477F9FF`。它标识本地 MSVC 构建，不是独立的 GitHub 发布产物。

最终标签 `v0.6.0`（`cfdd850`）通过 [main CI](https://github.com/chquandogong/qhud/actions/runs/34127575130) 和 [Release](https://github.com/chquandogong/qhud/actions/runs/34127575141)。两份公开压缩包均已下载并匹配 SHA-256 文件。公开 Windows 可执行文件已安装，SHA-256 为 `1233E4E7D58B8E6A0C855D3B528C7810FFD99DA476509F9C19509A3B5F094917`。安装后的公开进程能响应并发出账户行。因 Windows 会话进入锁屏，最终合成器截图仍待确认；此前本地构建的视觉检查仍是直接像素证据。

<!-- qhud:anchor -->
<a id="ubuntu-input-verification-protocol-mandatory-since-d-010"></a>

## Ubuntu 输入验证协议（自 D-010 起强制）

**交互声明不能只依赖 XTEST（xdotool）**：它在 XWayland 内部注入，绕过 Mutter 表面选择，而真实输入正是在那里被截走（D-010）。任何“交互正常”声明都必须通过**合成器路径注入**：Mutter RemoteDesktop 绝对指针点击，见 D-010 中 `rd_abs_click.py` 技术，或人工操作，并以 `qhud ui:` stderr 事件记录确认。

2026-08-06（D-010、v0.1.4）：DING 关闭时验证合成器路径选择往返（`sel:none:-` → `sel:wC:p3:R`）；DING 开启时相同点击消失，A/B 验证。

<!-- qhud:anchor -->
<a id="non-regression-invariants"></a>

## 防回归不变量

- qhud 不创建或修改 `~/.qmonster` 下的文件（R5）：运行 10 分钟后 `find ~/.qmonster -newer /tmp/mark` 只能列出归于 TUI 的文件。
- 在 Linux 上，指针选择及移动/缩放须通过合成器传递的输入正常工作；Tab 可移动到系统指标按钮并用 Enter 或 Space 激活，关闭 About 后焦点返回其触发按钮。
