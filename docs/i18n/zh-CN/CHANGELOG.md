<!-- qhud:languages -->
<p align="center">
  <a href="../ko/CHANGELOG.md">한국어</a> · <a href="../../../CHANGELOG.md">English</a> · <strong>简体中文</strong>
</p>
<!-- /qhud:languages -->

<!-- qhud:anchor -->
<a id="changelog"></a>

# 更新日志


记录 qhud 的所有重要变更。格式遵循 [Keep a Changelog](https://keepachangelog.com/)，版本号遵循 [SemVer](https://semver.org/)。

<!-- qhud:anchor -->
<a id="unreleased"></a>

## [未发布]

## [0.8.7] — 2026-12-25

- Codex Business 团队工作区的用量和连接状态现在合并为一行。个人 Free 用量仍单独显示。
- 该套餐代码用于识别团队工作区，不能据此判断席位是 Standard 还是 Premium。个人 `prolite` 仍归为个人套餐。Windows 重新连接、价格和模型说明也采用相同的分类。
- 将 `serde_json` 更新至 1.0.157，将 `tao` 更新至 0.37.2。新版 `tao` 修复了 Linux 无法打开 X11 显示器时的崩溃问题。

## [0.8.6] — 2026-12-06

- 在 Windows 上关闭 Antigravity 桌面应用后，自动查询会暂停。点击 ⟳ 或运行 `qhud --agy-usage`，即可通过官方 Antigravity CLI 1.5.22 或更高版本，使用已保存的 Google 登录查询订阅配额。
- 若 CLI 未提供邮箱，**手动查询 · 邮箱未确认**只显示一组最新配额。展开**之前确认的账号记录**，即可查看已核实邮箱的历史用量及其原始确认时间。

## [0.8.5] — 2026-12-06

- 可分别为 Codex、Claude 和 Antigravity 启用每五分钟自动查询用量。每个账户保留自己的上次成功时间，各供应商独立延长失败后的重试间隔。
- 通过本机安装的 Claude Code CLI 查询当前限额，并对仍可续期的登录会话续期。Codex 使用自身 CLI 的登录会话，Antigravity 使用已登录的本地服务。供应商要求重新登录时，可在 Windows 对应账户行重新连接。

## [0.8.4] — 2026-11-25

- 在 Windows 小组件的账户行重新连接已登记的 Claude 或 Codex 账户。官方 CLI 处理登录，qhud 核对目标邮箱和工作区后更新配置并查询用量。
- 如果 Claude 用量响应未提供重置券数量，则按类型和到期时间显示最近一次核实的记录。供应商返回的数量优先，包括零。

## [0.8.3] — 2026-11-24

- 每个标签用蓝色条显示一个月均价格。周期已确认时，月付显示 `m`，年付在折合月价后显示 `y`。周期未知时只显示公开月付参考价。
- 识别 Claude Code 记录的常规 Claude Team 席位类型。带时间的结算周期记录按供应商、邮箱、工作区和套餐匹配。未指定团队席位类型时显示起价。
- 韩语界面以韩元显示 Google AI Pro 的韩国定价。填充长度按美国同一结算周期的月均价计算。

## [0.8.2] — 2026-11-24

- 在已识别套餐旁显示对比度更高的美国月费标签。$200 填充一格，$500 填充 2.5 格，Free 显示 $0。
- 已识别为 Codex Business 或 Claude Team、席位类型未知时，显示每席每月 $20–125 的公开范围。Codex Standard 与 Premium 席位经核实后显示相应席位的年付月均价和月付价范围。
- 根据 RustSec 安全公告，将 Rust 依赖 `cookie` 更新至 0.18.3。 [RUSTSEC-2026-0594](https://rustsec.org/advisories/RUSTSEC-2026-0594)

## [0.8.1] — 2026-11-23

- 每个服务按账户邮箱分组，同一邮箱下先列个人工作区，再列团队工作区。每个工作区分别显示自己的套餐、用量周期和重置时间。
- 已确认的 Claude 个人 Free 工作区没有用量周期时显示“不提供用量”。同一邮箱下的付费团队仍显示该团队自己的用量。

## [0.8.0] — 2026-11-23

<!-- qhud:anchor -->
<a id="account-connections-and-usage"></a>

### 账户连接与用量

- 显示供应商就绪状态、凭据到期时间、刷新错误和已保存读数的时间。增加独立的 Codex 与 Claude 个人及团队配置，并支持读取 Windows 原生 Antigravity 的用量。
- 显示供应商报告的剩余重置次数、Claude 使用等级和 Google AI Pro 套餐标签。模型说明标出套餐、席位条件和资料日期，手动核实的 Codex 团队席位也会标明核实日期。
- 应用 Rustls、WebPKI、Tokio、rustix 和 URL 解析器的安全更新。保留 qmonster 的固定修订，通过 `rusqlite` 0.41.1 和 `libsqlite3-sys` 0.39.1 更新内置 SQLite。同步更新 Tauri 补丁版本和 CI 操作的固定版本。

<!-- qhud:anchor -->
<a id="documentation-and-verification"></a>

### 文档与验证

- 在 README 中加入已发布 v0.7.4 WebView2 构建的原生 Windows 画面：紧凑、展开与
  About，尺寸均为 394×522。Windows Graphics Capture 记录了使用合成数值的隔离
  `--demo` 运行，采用全新的供应商/配置主目录和全新默认缩放配置；画面中没有实时账户数据。
- 记录 2026-10-02 发布后的 Windows 检查。下载的
  `qhud-v0.7.4-windows-x86_64.zip` 的 SHA-256 与
  `d1c5bcbd7177075fcf00d48cd1d9a2239f8415f97b3ec945eaeeaa59a3a098cf`
  一致，可执行文件和 About 对话框均报告 v0.7.4。原生 WebView2 系统条在默认缩放下经
  验证的普通 394 像素和窄 361 像素窗口宽度中均无重叠；About 显示主页和 GitHub 链接。
  此合成视觉检查未使用实时供应商账户。

## [0.7.4] — 2026-10-02

<!-- qhud:anchor -->
<a id="fixed"></a>

### 修复

- 窄窗口中系统条不再把 DISK 速率画到 NET 标签上。WebKitGTK 渲染系统条中的小号等宽文字比浏览器更大，
  导致半行宽的速率单元格溢出。CSS 宽度低于 320 像素时每个速率独占一行，仍放不下的数值在自身单元格内裁剪。

<!-- qhud:anchor -->
<a id="documentation"></a>

### 文档

- 将 README 截图替换为默认缩放、演示模式下的原生 Linux 画面（紧凑、展开与 About），在 Xvfb 中用合成数据渲染。

<!-- qhud:anchor -->
<a id="dependencies"></a>

### 依赖

- 将 `sysinfo` 更新至 0.38.4，这是可在所声明的 Rust 1.90 上构建的最新版本；0.39 需要 Rust 1.95。
- 将 Tauri 更新至 2.12.1（含 tauri-build 2.7.1 及 window-state、opener、single-instance 插件），
  并按 Tauri 2.12 的要求将声明的最低 Rust 版本从 1.88 提高到 1.90。锁定的依赖图此前已因
  `notify-rust` 需要 1.89，因此 1.88 已不准确。新的 `Rust minimum version` CI 作业会检查所声明的版本。
  Tauri 2.12 还移除了 `urlpattern` 0.3，因此从 `deny.toml` 删除了五个 `unic-*` 通告例外。
- `Rust dependency policy` 现在是 `main` 的必需状态检查。

<!-- qhud:anchor -->
<a id="verification"></a>

### 验证

- 记录 2026-10-01 对已发布 v0.7.3 产物进行的发布后 Windows 原生验证。下载的
  `qhud-v0.7.3-windows-x86_64.zip` 的 SHA-256 与
  `d6268bfd696e2a9c8b17d77a6590bfb11df18d73498e9d96f627998114183d4f`
  一致，可执行文件报告版本 0.7.3。使用真实 Codex 账户时，原始方案值 `pro` 显示为
  **Pro 200**；About 显示 v0.7.3；Windows 原生 WebView2 小组件显示 CPU、内存、
  GPU、磁盘和网络指标。检查了一张私有本地截图，随后将其删除；未保留真实账户图像。

## [0.7.3] — 2026-10-01

<!-- qhud:anchor -->
<a id="added"></a>

### 新增

- 发布附带从打标签的锁定源码树、针对所有目标平台生成的 CycloneDX 1.5 JSON SBOM，
  以及 SHA-256 配套文件和构建来源证明。上传前会移除并检查本地构建路径。

<!-- qhud:anchor -->
<a id="fixed-1"></a>

### 修复

- 根据经过核对的 Codex 传输值显示当前订阅名称：`prolite` 显示为 **Pro 100**、
  `pro` 显示为 **Pro 200**、`promax` 显示为 **Pro 500**；该映射遵循上游的
  [传输枚举](https://github.com/openai/codex/blob/f70810bcd210ed780a3da5940e9e60f74ac8ee60/codex-rs/protocol/src/auth.rs#L73-L95)、
  [显示映射](https://github.com/openai/codex/blob/f70810bcd210ed780a3da5940e9e60f74ac8ee60/codex-rs/tui/src/subscription.rs#L10-L19)和
  [回归用例](https://github.com/openai/codex/blob/f70810bcd210ed780a3da5940e9e60f74ac8ee60/codex-rs/tui/src/status/helpers.rs#L200-L221)。
  操作者显式设置的方案标签仍然优先；未知传输值保留在详情文本中，不会变成可见徽标。
  自动化测试覆盖三项映射、规范化、override 优先级和未知值。v0.7.3 发布前尚未使用真实
  Codex 账户或桌面运行时验证；发布后的 Windows 验证记录在上方未发布条目中。
- release workflow 通过列出 release 查找草稿。GitHub 的标签查询只返回已发布的版本，
  因此 v0.7.2 的运行在创建草稿后立即失败，随后用通过门禁的资产手动完成。

<!-- qhud:anchor -->
<a id="changed"></a>

### 变更

- `codex/**` 分支推送不再单独运行 CI；分支工作通过其（草稿）PR 验证，每个提交只运行一次。
  必需检查名称不变。

<!-- qhud:anchor -->
<a id="security"></a>

### 安全

- 新增 Rust 依赖策略门禁：`deny.toml` 和 `Rust dependency policy` CI 作业使用 cargo-deny
  针对 `Cargo.lock` 检查 RustSec 通告、许可证和来源，每项已接受的例外都写明理由。
- 将锁定依赖图中的 `rustls` 更新至 0.23.45（同时更新 `aws-lc-rs` 1.18.1、`aws-lc-sys`
  0.45.0 和 `rustls-webpki` 0.103.15），修复 TLS 1.3 握手消息跨加密级别边界被接受的
  RUSTSEC-2026-0285。
- 将其余日常库错误归约为类型化类别允许列表（`timeout`、`network`、`authentication`、
  `rate-limited`、`not-found`、`permission-denied`、`io`、`spawn`、`unavailable`、`protocol`、
  `parse`、`configuration`、`platform`）。HTTP 客户端、进程启动、托盘、链接打开、用量存储、
  注册表及 qmonster 错误不再把可能含有 URL、路径或 tmux/herdr 输出的上游原文复制到 stderr
  或 ⟳ 错误中。qmonster 启动诊断以后端、阶段、类别和窗格数量的形式恢复；持续无法连接的多路复用器
  只在结果变化时汇总。显式 JSON 转储命令保持不变（#16）。

<!-- qhud:anchor -->
<a id="dependencies-1"></a>

### 依赖

- 将 `base64` 更新至 0.23、`libloading` 至 0.9、`reqwest` 至 0.13.5、`toml` 至 1.1.6，
  并将 `dtolnay/rust-toolchain` 固定到 2026-09-12 的提交。Tauri 2.12 组与 `sysinfo` 0.39
  会把最低 Rust 版本分别提高到 1.90 和 1.95，因此暂缓。

<!-- qhud:anchor -->
<a id="repository-and-documentation"></a>

### 仓库与文档

- 确立翻译流程。CONTRIBUTING 现列明需要完整韩语和简体中文镜像的文档及保持单一规范语言的记录，并给出针对含义、链接和隐私的审阅者检查清单。仓库检查器比较每个英文源文档与其镜像之间的 ID、日期、发布版本、代码块、表格行和标题。在 pull request 中，若英文源文档修改而两种译文未同步，检查失败，除非 `Translation-Exempt` 提交 trailer 确认这是仅英文的修改。

## [0.7.2] — 2026-10-01

<!-- qhud:anchor -->
<a id="fixed-2"></a>

### 修复

- 若配额行来自不带重置时间的窗格读数，且已保存用量快照中的重置时间尚未到来，则借用该重置时间。
  一个空闲的 Codex 窗格报告每周 0% 却没有重置时间，遮住了上次获取早已得知的重置时间。百分比仍以窗格读数为准。

<!-- qhud:anchor -->
<a id="security-1"></a>

### 安全

- 将锁定依赖图中的 `quinn-proto` 更新至 0.11.17，修复旧版远程内存耗尽
  安全通告。
- 对 Codex、Claude、终端多路复用器、存储及前端的日常诊断日志进行脱敏。UI 事件记录改用
  类型化允许列表，在保留有界数量、交互状态和目标种类的同时，不接受账户标签、ID、路径、
  用量值或异常原文。供应商 JSON 失败只报告错误类别和位置，`QHUD_EXTRA_DIAG` 只报告字段
  是否存在而不输出值。显式 JSON dump 命令仍是操作者主动请求的诊断，分享前必须脱敏。

<!-- qhud:anchor -->
<a id="repository-and-documentation-1"></a>

### 仓库与文档

- 保护 `main` 与发布标签；要求 PR、最新 Linux/Windows 构建、文档完整性、
  依赖审查、解决评审对话，以及 Rust/JavaScript/Actions CodeQL 分析。
  限制 workflow 权限与外部 Action，并准备经过门禁的发布环境和未来发布的不可变设置。
- 增加 issue 表单、PR 模板、CODEOWNERS、代理指令、安全/支持/社区政策、
  Dependabot 自动化，以及适用于个人 private、团队 private、public 的仓库运维指南。
- 明确区分 v0.7.1 二进制包与后续 `main` 修改；修正脱敏错误排查和键盘控件文档。

## [0.7.1] — 2026-09-11

<!-- qhud:anchor -->
<a id="intel-gpus-on-linux"></a>

### Linux 上的 Intel GPU

- 在 Linux 上测量 Intel GPU。i915 与 xe 驱动不提供 busy 百分比，因此状态条读取每个 GT
  的空闲驻留计数器，并以采样窗口内的补集作为利用率，按 Windows 引擎计数器相同的规则取
  最繁忙的 GT。显卡的首次读取为缺口，计数器重置同样保持缺口，而不是虚构的 100%。不显示
  显存：这些 GPU 使用 MEM 已经报告的共享系统内存。

v0.7.0 加入的 GPU 列在 Intel 显卡上没有任何 Linux 数据源可以填充。已经提供 busy
百分比的设备保持不变：amdgpu 继续使用 sysfs 值，NVIDIA 继续使用 NVML。已在
Ubuntu 24.04 上使用 Intel Arc（Meteor Lake，i915）验证，读数与同一窗口内独立计算的
rc6 驻留值完全一致。
参见 [0.7.1 发布说明](docs/05-ops/releases/v0.7.1.md)。

## [0.7.0] — 2026-09-11

<!-- qhud:anchor -->
<a id="system-strip-and-about"></a>

### 系统图表与关于

- 新增低调的底部图表，显示 CPU、内存、受支持的 GPU、物理磁盘 I/O 和网络
  吞吐量，每 2 秒采样并保留最多 60 秒历史。指标按钮可展开详情，默认区域保持小巧。
- CPU/内存/GPU 使用固定百分比刻度，磁盘/网络使用自适应速率刻度。
  不可用或预热中的值显示缺口，有效空闲值保持为零；长采样间隔或窗口显示状态
  变化后重置速率基线与历史。
- 隐藏或最小化时暂停系统采样。历史只保存在内存中，使用本地原生测量，
  不扫描进程、不启动监控子进程，也不发送遥测。
- 条件支持 Windows WDDM GPU Engine 计数器以及 Linux AMD sysfs / NVIDIA NVML。
  每个采样会话保持一个选定适配器；显存详情取决于数据源，目前仅在 Linux 提供。
- 新增独立两次采样诊断 `--system-dump`，并为显式演示模式提供合成系统指标。
- 点击左上角 qhud 名称打开 About，查看运行中构建版本、作者
  Chenghao Quan (chquandogong)、
  [作者主页](https://chquandogong.github.io/CHENGHAO-QUAN/)和代码仓库。

磁盘吞吐量汇总物理设备；容量详情按本地卷去重，每 30 秒刷新。
网络吞吐量排除回环，但同一流量可能在 VPN/虚拟和物理接口重复计入。
GPU 计数器不受支持不代表机器没有 GPU。支持范围见
[0.7.0 发布说明](docs/05-ops/releases/v0.7.0.md)。

## [0.6.2] — 2026-09-11

### 修复

- 自动显示当前 Codex 主目录中本地 `auth.json` ID 令牌的邮箱，并遵循 `CODEX_HOME` 设置。登录信息提供邮箱时，新电脑不再需要手动配置账户标签映射。
- 保留操作者标签的最高显示优先级。令牌/邮箱缺失或格式错误时回退到账户 ID，不隐藏账户。账户/工作区 ID 继续作为身份和用量关联的依据。
- 仅在本地读取邮箱用于显示，不发起网络请求，不写入凭据，也不执行 OAuth refresh grant。

<!-- qhud:anchor -->
<a id="documentation-1"></a>

### 文档

- 将仓库默认 README 改为韩语，英语保留在 `README.en.md`，并保留 `README.ko.md` 韩语副本以兼容已有链接。语言导航优先显示韩语。
- 为全部 23 篇文档提供完整的英语、韩语和简体中文版本，涵盖架构、决策、研究、回顾和发布历史。为所有文档添加语言导航及对应章节锚点。
- 重新设计 README，加入新横幅、明确标注为演示的截图、平台支持与下载表，以及完整的文档索引。
- 添加实用用户指南、贡献说明，以及三语 issue 和 pull request 模板。
- 修正安装和配置示例，明确区分被动观测时读取身份字段与显式服务商认证。用三种语言更新当前下载链接和 Codex 邮箱自动显示说明。

## [0.6.1] — 2026-09-07

这是一次文档与验证版本发布。行为没有变化：唯一的源码修改是过时的注释，二进制文件的行为与 v0.6.0 相同。

<!-- qhud:anchor -->
<a id="changed-1"></a>

### 变更

- **根据 v0.6.0 源码从头重写 SPEC 和 ARCHITECTURE**，而非修补旧文档。旧 SPEC 停留在 v0.5.0，旧 ARCHITECTURE 则是 v0.4.0 的文档；两者合计遗漏了四个模块（`agy_usage.rs`、`fetched_store.rs`、`frame_guard.rs`、`paths.rs`）、两个平台的路径处理、画面守卫、双平台发布、十一个命令行选项中的五个，以及代码涉及的二十个环境变量中的十八个——而且表中每个模块的行数都不正确。需求现已覆盖所有已发布版本：FR-1 … FR-24 保留其他文档引用的编号，FR-25 … FR-34 为 v0.5.1 → v0.6.0 的工作补上此前一直缺失的规范条目（行内选择、画面守卫、(account, organization) 身份、宽容的传输数值解析、Windows 小组件、真实账户回退、滚动与精确重置时间、仅模型快照、并发刷新、快照归属）。模块表不再列出行数；它们在每次发布时都不正确。两项说法已被废除：Windows 不再“超出范围”，而“无法从 webview 外部验证像素”恰恰与 D-017 证明的事实相反——ARCHITECTURE 和 README 却仍在重复这一说法。
- **重写 RISK_REGISTER。** 它自 v0.4.0 起就未曾改变，完全围绕 Linux 编写，也没有任何条目涉及现场最常见的故障。现在以独立列明确标注状态，已发生的风险注明发生日期，并新增六项：显示器休眠后的画面冻结、提供商传输格式漂移（已发生三次）、WebView2 运行时要求、Windows 依赖补丁与锁文件的配合操作、旧读数被显示为当前读数，以及一个账户的数值被冠以另一个账户的名称。
- **重写 ASSUMPTIONS。** 固定版本假设所指的修订版本早在一个月前就已被替代，现在不再点名某个修订版本；纠正了单平台前提、“从不持久化”的说法，以及相对日期“今日已验证”；新增六项假设，包括画面守卫所依赖的页脚时钟每秒重绘一次的前提，以及提供商传输格式*并不*稳定这一反向假设。
- 修正 `view.rs`、`main.rs`、`demo.rs`、`usage_cache.rs` 和 `codex_usage.rs` 中的过时注释：载荷的 `source` 在 v0.6.0 中新增了 `"local"`，文档注释却仍只列出两个值；一个诊断选项沿用了相邻选项的描述；演示模块仍声称自己是无多路复用器时的回退方案。

<!-- qhud:anchor -->
<a id="noted"></a>

### 记录

- **在已发布的 v0.6.0 构建上重新验证了 Ubuntu**，补上了 v0.6.0 从 Windows 主机发布时记录的验证缺口。Linux 发布资产已在参考机器上完成校验和验证、安装及实际运行：桌面层状态全部存在，`_NET_WM_DESKTOP` 为 `0xFFFFFFFF`；相隔三秒的两个 `xwd` 哈希值不同（说明窗口正在绘制）；画面守卫已启用；herdr 观察到八个窗格；三个提供商均响应了刷新。同一源码树还在本地通过 fmt、将警告视为错误的 clippy、98/98 项测试及 release 构建。带日期的记录见 TEST_PLAN。
- **画面守卫的现场统计数量是原记录的五倍。** 日志覆盖时段为 2026-08-26 → 09-07：28 次冻结、28 次通过第一级修复、0 次重新执行、0 次用户可见事件。冻结集中发生在显示器休眠后，彼此间隔数分钟。早期数字来自一个附着于终端的实例，其 stderr 从未进入 journal，因而无法重新推导。
- **v0.6.0 将 Linux 二进制文件从 25.13 MiB 缩减至 15.07 MiB**，原因值得记录：`[profile.release]` 一直放在成员 manifest 中，cargo 会忽略那里定义的配置，因此 `strip`、`lto` 和 `codegen-units = 1` 从未应用于任何发布版本。v0.5.3 已悄然超出 D-014 的 25 MB 预算。Cargo 一个月来在每次构建时都打印过该警告。应测量发布资产，而非本地构建产物。
- v0.5.3 的传输格式漂移修复一直有效：自 2026-09-04 起，每次 Claude 刷新均成功。`~/claude-personal` 仍返回 401——其令牌于 2026-08-17 过期，只有操作人员重新登录才能解决。

<!-- qhud:anchor -->
<a id="corrected-after-tagging"></a>

### 打标签后的更正

- **打上 v0.6.1 标签时，上述计数是错误的。** 原条目声称旧 ARCHITECTURE 遗漏了“十一个 CLI 选项中的八个，以及九个环境变量”；按源码统计，它提到了十一个选项中的六个、二十个环境变量中的两个，因此缺失的分别是五个和十八个。此次发布的 `docs:` 提交消息还将 SPEC 的新长度写为 322 行，实际为 263 行。发布后已在 `main` 上更正；已发布的 v0.6.1 归档仍保留原措辞，标签位置未作更改。我们记录此事，而非悄悄修改，因为在一个主题就是错误计数的版本中再次数错，恰恰是本项目会如实写下的事情。

## [0.6.0] — 2026-09-07

<!-- qhud:anchor -->
<a id="added-1"></a>

### 新增

- 原生 Windows x64 小组件，支持 WebView2、Windows 账户及配置路径、桌面版 Codex CLI 发现，以及隐藏运行的提供商辅助进程。
- 可复现的 Windows 构建脚本，以及与既有 Linux x86_64 tarball 一同提供的 Windows ZIP 发布包。Ubuntu 和 Windows 测试及构建均通过后方可发布。
- 可滚动的账户用量区域及完整换行显示的模型标签。仪表提示和展开的模型详情会显示精确的重置日期与时间。

<!-- qhud:anchor -->
<a id="fixed-4"></a>

### 修复

- Codex app-server 回退路径使用受支持的 `on-request` 审批选项。旧式或按模型划分的限额字段缺失或为 null 时，不再隐藏其他有效读数；主额度池保留一次，不会重复。
- 仅含模型数据的快照（包括 Spark 5H/7D）在重启后仍保留其百分比及各自的重置时间。
- 提供商并发刷新时会保留彼此已保存的结果。登录切换后，缓存用量会先与当前账户匹配再显示。

<!-- qhud:anchor -->
<a id="compatibility"></a>

### 兼容性

- Linux 保留固定修订版本的 Git 依赖、GTK 画面守卫、X11 行为及 tmux/herdr 观察功能。Windows 依赖补丁仅在 Windows 构建命令内应用；普通 Linux 源码构建无需同级检出目录。
- 在任一平台上，无多路复用器启动时，现会显示真实的本地账户快照，窗格数为零。示例数据需通过 `--demo` 启用。
- 遵循 `QHUD_CONFIG_DIR`、`XDG_CONFIG_HOME`、`CODEX_HOME` 和 `CLAUDE_CONFIG_DIR`。既有的默认 Linux 路径继续有效。没有账户身份的旧 Antigravity 快照需要显式刷新一次。
- 尚未实现原生 Windows 终端窗格及进程归属识别。提供商当前响应中不存在的模型，不会被虚构为一个 0% 的限额。

## [0.5.3] — 2026-09-04

用量端点改变了一个数值的写法。qhud 因此两天都无法读取整个响应体。

<!-- qhud:anchor -->
<a id="fixed-5"></a>

### 修复

- **一个变成浮点数的传输数值导致每次 Claude ⟳ 都失败。** 自 2026-09-01 18:26 起，每次刷新都报告“usage response did not parse”，尽管 HTTP 状态为 200，且同一次点击中的 Codex 和 agy 获取均成功；用量条继续显示 08-31 19:00 的快照，日期标注正确，但持续了两天。通过运行随产品发布的诊断命令（`QHUD_EXTRA_DIAG=1 qhud --claude-usage`）找到了原因：响应体是有效 JSON，但 `extra_usage.used_credits` 现在以 `4997.0` 而非原来的 `4997` 传入，serde 不接受将浮点数赋给 `i64`——于是仅一个可选的回退字段就使整个响应失败，包括与它毫无关系的 5h/7d 窗口。同样的 4997 个最小货币单位在 `spend.used.amount_minor` 中仍以整数形式传入，这证明那里的浮点数表示最小货币单位，而非美元。语义上为整数的金额字段（`used_credits`、`decimal_places`、`amount_minor`、`exponent`）现在会将值为整数的浮点数读为对应整数；有小数部分的浮点数继续遵循既有的禁止猜测缩放比例原则，被丢弃——但两者都不再使整个响应体失败。已在线验证：小组件自身的 ⟳ 返回 `claude usage ok [default] (5h 49%, 7d 7%, 3 scoped)`，额外用量行保持完整，结果也已持久化到获取结果存储中。

<!-- qhud:anchor -->
<a id="changed-2"></a>

### 变更

- **用量响应体被拒绝时，现在会指出发生漂移的字段。** 过去的错误只有一句“usage response did not parse”——为此诊断了两天。现在会携带 serde 自身给出的字段、类型及位置消息。响应体包含账户 uuid 和电子邮箱；此消息从设计上就不会包含这两者：未知字段会在不设类型的情况下跳过，而每个有类型的字段都是数值、布尔值，或窗口/套餐字符串。HTTP 200 加上无法解释的“no data”曾掩盖两个 Codex 缺陷（`a937a3b`），如今 qhud 已不会再产生这种形式的报告。

<!-- qhud:anchor -->
<a id="noted-1"></a>

### 记录

- **画面守卫的实际工作量远超 v0.5.2 的记录。** 在 journal 完整覆盖的 2026-08-26 → 09-04 时段内，现场统计为：**检测到 21 次冻结、21 次 remap 修复、0 次重新执行、0 次用户可见事件**（v0.5.2 条目写的是截至 08-17 共 4 次，测量范围是守卫启用后的最初几天）。冻结会成簇出现——09-01 的三分钟内发生三次，09-04 的两分钟内发生两次——因此每次修复确实有效（修复阶梯从未升级），但显示器一旦休眠，底层停滞就会迅速复发。D-017 的检测并修复策略让这些问题对用户不可见；触发条件仍无法按需复现。
- `~/claude-personal` 中的额外账户仍返回 401：其令牌于 2026-08-17 过期，尚未有新的登录替换它。这与此次漂移无关，也从未隐藏默认账户的数值——部分失败始终保持为部分失败，符合 D-015 的要求。
- `tauri.conf.json` 自 v0.4.0 起一直保留 `"version": "0.4.0"`；现在再次与 `Cargo.toml` 同步。

## [0.5.2] — 2026-08-17

<!-- qhud:anchor -->
<a id="fixed-6"></a>

### 修复

- **行身份是 (account, organization)，而不只是 account。** 接入操作人员的“第二个账户”后发现，实际上并没有第二个账户：同一个 claude.ai 登录身份（相同电子邮箱、相同 accountUuid）属于两个组织——一个团队席位组织和一个个人免费组织——各自拥有独立的额度池，而一个 CLI 登录在每个配置目录内只对应一个组织。D-015 按账户 id 去重时，会将任何第二个组织静默丢弃为“默认账户的重复项”。`AccountLabel` 现在携带 `org_id`（organizationUuid）并暴露 `config_dir`；去重键改为 (account, org)；前端也以同样方式为用量条行设置键，并按配置目录将每行匹配到对应的 ⟳ 结果片段——若仅按账户 id 匹配，同一个登录身份的两行就会被填入同一组织的数值。同一账户重新登录同一组织时仍会去重（已在线验证：在额外目录重新登录团队组织不会增加新行）。实际第二组织行的现场验证尚待操作人员在 CLI 的组织选择步骤登录个人组织——OAuth 流程一直使用浏览器中当前的团队会话自动继续。

<!-- qhud:anchor -->
<a id="noted-2"></a>

### 记录

- v0.5.1 的画面守卫已在现场体现作用：显示器休眠时冻结仍持续发生（截至 08-17 检测到 4 次），每次均由 remap 这一级修复，重新执行次数为零，用户可见事件为零。

## [0.5.1] — 2026-08-14

“选择不起作用”——借助新的输入面包屑，依次剥离出三个真实原因，最终定位到冻结的渲染器。

<!-- qhud:anchor -->
<a id="fixed-7"></a>

### 修复

- **显示器休眠后小组件的像素冻结**（这是操作人员每天早晨反复报告“选择不起作用”并每日重启的根源）。已在线证明：尽管 JS、输入和 IPC 都在运行，窗口 pixmap 在相隔数秒的采样间却保持字节级一致——卡片和行选择均触发了面包屑日志，获取请求也已发出，但操作人员从始至终看到的都是数小时前的一帧。由于触发条件（空闲熄屏 + 锁屏）无法按需复现，因此采用了多层修复：
  - `WEBKIT_DISABLE_DMABUF_RENDERER=1`（GPU 路径从启动时就已降级——出现 libEGL “DRI3 device” 错误）。单独设置它并不够：同一天空闲熄屏时冻结再次出现，且已确认 WebKit 子进程的环境中存在该变量。
  - `WEBKIT_DISABLE_COMPOSITING_MODE=1`——冻结实例显示 WebKit 的 VBlankMonitor 正在等待 DRM vblank，因此彻底移除线程化合成器的帧时钟。这个尺寸下的软件渲染毫无负担。可通过 `QHUD_KEEP_DMABUF=1`、`QHUD_KEEP_COMPOSITING=1` 选择退出这些设置。
  - 这两个环境变量单独都未被证明足够（两者同时设置后冻结仍复发），而 JS rAF 看门狗在一次真实冻结期间始终未能察觉——软件渲染将 rAF 与屏幕解耦。有效的是测量症状：**Rust 侧像素守卫**每隔约 28 s 对小组件自身窗口的一条像素带计算哈希（其中的页脚时钟每秒重绘）。连续两次采样相同 ⇒ 冻结 ⇒ 修复：先 unmap/remap（已在线验证，可让真实冻结实例恢复绘制；随后重新设置窗口层状态），若仍然静止，则带 `--respawned` 重新执行。启用时会向 stderr 写一行“frame guard armed”；每次检测和修复都会记录。小组件不再能够持续冻结——它会在一分钟内自愈，或明确说明无法自愈的原因。参考机器最初 22 h 的现场结果：三次冻结、三次 remap 修复、零次重新执行，操作人员未察觉任何一次。

- **用量条行现在可以选择。** 对操作人员反复报告的“选择没有反应”进行了在线诊断：新的 `ptr:` 面包屑显示每次点击都已送达——而且每次都落在用量条行上，这些行之前根本没有选择行为（支持选择的卡片并不是操作人员点击的位置；每天重启从来不是影响因素）。现在点击任意用量条行——账户、工作区或幽灵行——都会在行内展开详情：内容与悬停提示相同，而悬停提示在置于底层的窗口上几乎不起作用。
- **幽灵行上有两个完全相同的 pointerdown 监听器**，因此一次点击切换两次，视觉上毫无变化。现在由一个统一的用量条处理器负责 ⟳ 分发、幽灵行移除及行选择。
- **点击 codex 行不再触发网络获取。** 获取操作移至该行上显式的 ⟳ 按钮（与 Claude 和 agy 一致）——选择一行绝不能成为网络操作。`--fetch-codex` 不变。

<!-- qhud:anchor -->
<a id="added-2"></a>

### 新增

- **`ptr:` 面包屑**——每个真实 pointerdown 都会在捕获阶段记录坐标、按键及解析后的目标，在任何处理器有机会吞掉它之前完成。日志存在即可证明输入已送达，并指出命中对象；若“点击无反应”时没有日志，则问题应定位至合成器/会话层。`qsel:` 对应卡片的 `sel:`，用于用量条行选择。

## [0.5.0] — 2026-08-10

无需打开提供商网页，即可一览所有账户：同时查看多个 Claude 账户、无窗格时查看 agy、令牌过期后仍可读取的 Codex、额外用量支出，以及重启后仍保留的读数。

<!-- qhud:anchor -->
<a id="added-3"></a>

### 新增

- **同时支持多个 Claude 账户**（D-015、FR-22）。注册表新增 `claude_config_dirs` / `codex_homes`：每个通过 `CLAUDE_CONFIG_DIR` 保持登录的 Claude 配置目录都会贡献自己的一行用量条——身份来自该目录的 `.claude.json`，数值取其用量缓存与 qhud 针对它最近一次 ⟳ 结果中较新的一个，并标注真实来源与日期。一次 ⟳ 会遍历所有账户；过期账户记录部分错误，绝不会隐藏其他账户。“每个提供商一个实时登录”现在是默认配置，而非上限。
- **显式获取的结果会持久化**（FR-20）。`~/.config/qhud/fetched-usage.json`（临时文件 + 重命名，位于仓库之外）保存每个提供商及每个额外账户最近一次 ⟳ 的结果；重启后会显示最新快照并标注时间（`⟳ 12m ago` 与 `~22h old`），而非回退到一天前的 CLI 缓存。已存储的 Codex 工作区行会随载荷一起传输，以暗淡样式显示，并在没有 codex 窗格运行时合成一条提供商行。
- **Claude 额外用量支出**（FR-19）：将用量端点的 `spend`/`extra_usage` 数据对——提供商自身页面显示、而 qhud 最后仍遗漏的一项——标准化为最小货币单位，在 claude 账户行显示（`extra $X.XX[/limit]`），按严重程度着色，并在提示中展示详情。没有单位元数据的纯浮点数限额会被丢弃，而非猜测缩放比例。
- **通过 ⟳ 获取 agy 额度，无需窗格**（FR-23）。运行中的 agy 会绑定回环 Connect 监听器；`RetrieveUserQuotaSummary` 无需令牌或 CSRF 即可响应 CLI 接口。端口发现仅依赖 /proc；gemini 额度池占据主仪表，其他所有额度池（3p-\* 及未来新增项）均成为带作用域的 `pool_5h`/`pool_weekly` 标签。`qhud --agy-usage` 是对应的 CLI 命令。
- **Codex app-server 回退**（FR-24）：当活动登录的原始 `/wham` 获取失败时（通常因为访问令牌过期），一个短暂运行的 `codex -s read-only -a untrusted app-server` 子进程会响应 `account/rateLimits/read`——Codex 负责自己的令牌轮换，因此无需 qhud 接触凭据即可获取读数。`qhud --codex-appserver` 可按需检验这条路径（FR-18）。
- **一次 ⟳ 刷新全部**（FR-21）：顶栏按钮（不属于拖动区域）并发刷新每个提供商，并反映各获取状态的组合；`qhud --refresh-all` 可从 GNOME 快捷键转发。各提供商原有触发入口保留；agy 行也新增自己的 ⟳。
- **`QHUD_EXTRA_DIAG=1`**：由环境变量控制、不会输出身份信息的实时响应体 `extra_usage`/`spend` 子对象转储，用于排查结构漂移。它曾用于证明一项意外结果来自真实数据，而非解析缺陷：组织已禁用额外用量，但一天前的缓存仍显示启用。

<!-- qhud:anchor -->
<a id="changed-3"></a>

### 变更

- 快照合并：窗格行中缺失的窗口现在由快照补齐（填补空缺并非覆盖读数——曾在仅携带每周窗口的 agy 窗格上现场观察到）。带作用域的窗口仅会在来源说明能够覆盖它们的行上以仪表显示（来自快照的行；CLI 缓存行中会变暗并带过时标记）；窗格行仍仅在提示中显示它们（v0.4.0 的 Fable 教训）。
- **统一窗口术语**（操作人员报告）：用量条显示 `7D`，codex 工作区行显示 `weekly`，带作用域的标签显示 `wk`——同一个 7 天滚动窗口有三种名称。前端现统一显示时长名称（`5H`/`1D`/`7D`/`30D`）；传输标签不变。`labels(...)` 面包屑现在也包含仪表标签，因此可从 stderr 看出错误的窗口名称。
- `fetch_claude_usage` 为每个账户返回一条结果；`attach_usage_cache` 适用于任意提供商；用量条行的键由 provider 改为 (provider, account)。
- tokio 新增 `process`/`io-util`/`time` 功能，用于 app-server 子进程。

<!-- qhud:anchor -->
<a id="fixed-8"></a>

### 修复

- **Codex 工作区行上出现两个标签同为“weekly”、数值却不同的标签块**（操作人员报告——又一次 D-011 类型的错误）。主额度池和按模型划分的额度池都使用 7 天时长，而标签只根据时长生成，遗漏了额度池名称。`UsageWindow` 现在在 HTTP 和 app-server 两条路径上均携带 `scope`（来自 `limit_name` / `limitName`，以传输 id 作为回退）；标签显示“Codex-Spark wk”（为节省宽度去掉版本前缀，完整名称见提示），主额度池仍为“weekly”。
- **codex 账户行及其 `↳` 工作区行重复显示同一个 7D 额度池，且时间不同步**（操作人员报告，同属 D-011 根因）。账户行的窗格状态栏本来就是活动登录的工作区，因此该工作区的获取结果副本现在会合并到账户行（窗格优先、补齐缺失项、按模型额度池变为标签），该行也会标明其显示的工作区（`user@example.com · personal`，套餐及余额见提示）。`↳` 行仅为其他工作区显示，只有这些工作区的不同数值才有实际意义。
- **自 e6e31ed 起，main 上的 CI 一直失败**：clippy `-D warnings` 被无用的 `read_auth()` 及逐凭据处理变更后遗留、未建模的 `structure` 字段绊住。两者均已移除。
- `attach_accounts` 过去会将检测到的第一个账户标记到某提供商的每一行——在多账户行场景下，这会将一个账户的数值标成另一个账户的名称（发布前由测试发现）。

## [0.4.0] — 2026-08-07

可信的额度：数值现在与提供商自身界面显示的一致；无法一致时，小组件会明确说明，而非猜测。

<!-- qhud:anchor -->
<a id="fixed-9"></a>

### 修复

- **任何运行 MCP 插件子进程的窗格，其额度归属都会静默出错。** `current_path` 跟随窗格的前台后代进程，因此带有 `bun`/`node` 插件子进程的 Claude 窗格会报告插件缓存目录。提供商 sidefile 通过 cwd 完全相等来匹配窗格，因此匹配失败，所有仅来自 sidefile 的信号都会丢失：`cost_usd`、两个重置时间戳和 `context_window_size`。**FR-8 的 `resets 47m` 倒计时已被标记完成，却没有可用于倒计时的时间戳。** 上游 qmonster 已在三个层面修复（`eff5f63`、`f5c9ed6`、`6a21c44`）：cwd 本身、`pane process-info` 失败时的回退顺序，以及一个进程确认门槛——即使 herdr 直接将代理进程报告为 pane pid，该门槛仍会排除 `pane_pid`。
- **状态栏 sidefile 采用原地截断写入**，因此 2 s 轮询器可能读取到不完整文件，并在该次轮询中丢失费用/重置数据。操作人员的状态栏脚本现改用临时文件 + 重命名。
- **一个按模型划分的窗口将 27 小时前的数值显示得如同实时数据**（Fable 为 5%，实际为 22%）。每个标签的来源现在与所在行的来源分开标注。

<!-- qhud:anchor -->
<a id="added-4"></a>

### 新增

- **每条额度行都显示账户身份**（D-013）。从 CLI 已经以明文保存的文件中读取——不联网、不使用令牌，也绝不打开凭据字段本身。Claude 团队席位同时关联两个承载额度的层级（组织额度池和成员席位），因此两者都会展示。
- **按提供商分组的布局。** 提供商作为外层分组标题；账户和套餐位于身份行；每个窗口各有一条仪表行。在小组件的实际宽度下，跨三个提供商的八个账户无法做到每个账户只占一行。
- **曾经连接过的账户注册表**（`~/.config/qhud/accounts.json`，有意置于此公共仓库之外）。没有有效凭据的账户显示为暗淡、带日期的占位行——它们的额度仍在计时——默认折叠在一行后，可移除。有效凭据对应的账户永远不会被隐藏。
- **Claude 用量刷新（⟳）**——唯一会访问网络的交互入口，仅在点击时触发，从不按定时器执行，也从不运行 OAuth refresh grant。提供它的原因是，没有其他途径能产生按模型划分的窗口：statusLine 数据源不含这些数据，qhud 能运行的任何操作也都无法刷新 Claude 的磁盘缓存。
- **Codex 按工作区划分的额度**，由点击触发。一个登录身份可以拥有多个具有独立额度池的工作区。
- **可从 webview 外部发现错误输出的诊断能力**，因为 `scrot` 无法捕获经 XWayland 合成的窗口（D-010）：`QMONSTER_SIDEFILE_DIAG=1` 会指出三种静默拒绝归属判定中的哪一种被触发；小组件报告它实际构建的结构、渲染文本及仪表数量；`--claude-usage` / `--codex-usage` / `--fetch-codex` / `--refresh-claude` 无需合成指针输入即可暴露各条路径。

<!-- qhud:anchor -->
<a id="changed-4"></a>

### 变更

- **“不联网”改为“默认被动，仅在请求时联网”**（D-014）。2 s 轮询循环仍不打开任何套接字，也不接触任何凭据。二进制文件预算从 20 → 25 MB；实际为 22.9 MB。

<!-- qhud:anchor -->
<a id="known-limits"></a>

### 已知限制

- **每个提供商一个实时登录。** 三个提供商均只存储一个活动凭据；`codex login` 会撤销先前令牌，因此搁置保存的凭据文件返回 401。无法通过 CLI 凭据路径同时显示同一提供商的两个账户。
- **Codex 不会将令牌的作用域重新设为另一个工作区。** `chatgpt-account-id` 会被忽略；描述其他工作区的响应体会被丢弃，而非错误标注。
- **按模型划分的窗口仅在刚执行 ⟳ 后才是最新的。**
- 在 v0.4.0 当时，传输中的 `plan_type` 值不被视为显示名称。当时的操作者注册表标签将
  `prolite` 显示为 ChatGPT Pro 5x，将 `team` 显示为 ChatGPT Business。v0.7.3 在保留
  显式注册表 override 的同时，对经过核对的 Codex 值采用 Pro 100 / Pro 200 / Pro 500
  映射，从而取代该策略。

## [0.3.2] — 2026-08-06

<!-- qhud:anchor -->
<a id="fixed-10"></a>

### 修复

- **过期窗口污染额度**（预防性修复）：取最大值的快照汇总会让空闲窗格在重置前的百分比永远压过重置后的新读数。现在会排除重置时刻已过的快照（宽限 90 s）；如果所有快照都已过期，则省略该窗口，而非显示错误结果。已进行单元测试。

<!-- qhud:anchor -->
<a id="added-5"></a>

### 新增

- `qhud --dump`——一次性诊断，打印小组件实际渲染的精确载荷（格式化 JSON），用于“这个数值对吗？”的排查场景。已在 RUNBOOK 中说明。

## [0.3.0] — 2026-08-06

<!-- qhud:anchor -->
<a id="added-6"></a>

### 新增

- **字体缩放**：在小组件上使用 Ctrl+滚轮可缩放整个 UI（70–160%），重启后保留（D-012）。
- **层级速览**：托盘中的“Pin above windows”复选项和 `qhud --peek`（转发至运行中的实例）可将小组件切换到所有窗口之上，再切回原位——可将 GNOME 自定义快捷键绑定到 `~/.local/bin/qhud --peek`。置顶时页脚显示 `pinned ·`。
- **单实例保护**：启动 qhud 两次不再叠加第二个小组件（tauri-plugin-single-instance）。

<!-- qhud:anchor -->
<a id="fixed-11"></a>

### 修复

- 最初的速览设计（SIGUSR1）导致 webview 段错误——WebKitGTK 的 JavaScriptCore 将 SIGUSR1 保留用于线程挂起；本代码库现已明确禁止使用信号（D-012）。

## [0.2.0] — 2026-08-06

<!-- qhud:anchor -->
<a id="changed-5"></a>

### 变更

- **围绕事实的作用域重建信息架构**（D-011，源于操作人员反馈）：5h/7d 额度窗口属于账户事实，现以用量条形式为每个提供商显示一次（最新快照汇总——百分比最大者优先，因为窗口内的用量只会增长）。卡片仅显示窗格事实（状态 + CTX + 展开详情），并新增 `@workspace` 徽标，以区分相同标签。顶栏摘要得以简化（额度移入用量条）。
- 载荷 schema v1 新增字段：`quotas[]`、`panes[].session`。
- 为新布局重新生成 README 截图。

## [0.1.4] — 2026-08-06

<!-- qhud:anchor -->
<a id="fixed-12"></a>

### 修复

- **在 Ubuntu GNOME 上，真实鼠标交互仍然失效**，尽管所有合成测试均通过：Ubuntu 的 Desktop Icons NG（DING）扩展窗口会吞掉桌面层上的真实指针输入，而基于 XTEST 的验证完全绕过了 Mutter 的表面选取——这是方法上的盲点，现在通过 Mutter RemoteDesktop API 在合成器路径注入输入来补上（D-010）。A/B 验证已证明：相同的合成器路径点击在禁用 DING 时可切换选择，在启用 DING 时则消失。参考机器禁用了 DING（其 `~/Desktop` 为空）；使用桌面图标的用户请参见 RUNBOOK 及配套扩展的待办条目。

<!-- qhud:anchor -->
<a id="added-7"></a>

### 新增

- 永久性的 stderr 交互面包屑（通过 `ui_event` 命令输出 `qhud ui: …`）——现在可以在任意机器上从日志验证真实输入行为。

<!-- qhud:anchor -->
<a id="changed-6"></a>

### 变更

- 再次移除 `core:window:allow-set-title` 能力（调试信标已被面包屑替代）。

## [0.1.3] — 2026-08-06

<!-- qhud:anchor -->
<a id="fixed-13"></a>

### 修复

- **卡片选择（点击展开）从未触发**（D-009）：这个 WebKitGTK/X11 webview 能可靠地传递 `pointerdown`，却无法根据 down/up 配对合成 `click`，因此选择处理器根本没有运行。选择现改由 `pointerdown` 触发（通过信标完成端到端验证：选择 → 取消选择 → 再次选择，并确认渲染状态已应用）。曾调查 localStorage，最终排除其责任——写入正常；存储目录不存在，只是因为点击处理器从未执行。尽管如此，持久化现已包裹在 try/catch 中，并安排在 `render()` 之后，因此存储永远不会阻碍 UI。

## [0.1.2] — 2026-08-05

<!-- qhud:anchor -->
<a id="fixed-14"></a>

### 修复

- **移动、调整大小及卡片选择在实际使用中均失效**（D-008）。四个独立的上游异常均已在机器上验证：GNOME 上处于底层的 XWayland 窗口，其合成器侧交互移动/调整大小（拖动区域、`startResizeDragging`）没有效果；tao 不可见的无边框调整大小内缩区域吞掉了边框内约 10px 的所有指针输入——调整大小手柄恰好位于那里；窗口移动时 WebKitGTK 的 `screenX/Y` 会过时；tao 的 `outerPosition/outerSize` 报告一个不存在的约 37px 边框。几何交互现在完全由自身驱动：通过 rAF 循环读取全局 `cursorPosition()`，并使用由 DOM 推导的抓取参数。已在两个显示器上验证达到像素级精确。
- **重建时 UI 资产过时**：`tauri::generate_context!` 不会将 `../ui` 注册到 cargo 的变更跟踪中；`build.rs` 现在会输出 `cargo:rerun-if-changed=../ui`。
- **注销/强制终止时窗口位置与大小丢失**：window-state 插件只在正常退出时持久化；现在由轮询循环每隔 30 s 保存一次几何状态检查点。

<!-- qhud:anchor -->
<a id="changed-7"></a>

### 变更

- 扩大调整大小手柄，并设置避开 tao 边缘内缩区域的内部命中区；能力精简为恰好所需的 `cursor-position`、`set-position`、`set-size`、`window-state:default`。

## [0.1.1] — 2026-08-05

<!-- qhud:anchor -->
<a id="fixed-15"></a>

### 修复

- **herdr 环境从未进入实时状态**：v0.1.0 将轮询源硬编码为 tmux。qhud 现在通过 qmonster 自身的 `build_tmux_source` 工厂创建窗格数据源，因此 `[mux] backend`（`auto` / `tmux` / `herdr`）在两个前端中的含义一致（D-007）。

<!-- qhud:anchor -->
<a id="added-8"></a>

### 新增

- 面向小组件的 `auto`：当 qhud 运行在任何多路复用器窗格之外时（未继承 herdr 环境变量），先探测 herdr，再回退到 tmux。
- 载荷 schema v1 新增字段 `backend`（"herdr" | "tmux"），显示于页脚（`live·herdr · poll 2s · …`）。
- 向 stderr 记录实时/演示状态切换日志，包含解析出的后端及窗格标签——为 TEST_PLAN 检查清单提供可检索的证据。

## [0.1.0] — 2026-08-05

首次发布——最小可用切入点。

<!-- qhud:anchor -->
<a id="added-9"></a>

### 新增

- 桌面层小组件窗口：通过 XWayland/EWMH 实现置于底层 + 跨桌面固定 + 跳过任务栏（已验证 GNOME Wayland），无边框、透明、拖动移动、手柄调整大小，重启后保留几何状态（`tauri-plugin-window-state`）。
- qmonster 观察桥接：链接固定修订版本的 qmonster crate，每隔 2 s 使用不写入的 `NoopSink` + `SilentNotify` 轮询 `run_once_with_target`，以只读方式共享 `~/.qmonster/config/qmonster.toml`。
- 从参考原型移植的小组件 UI：带状态胶囊的窗格卡片（active / done / wait / limit / stale / dead）、按严重程度分段着色并带重置倒计时的 CTX · 5H · 7D 仪表、点击展开的配置标签（model / effort / flags / branch / cwd / mem / cost），以及跨窗格冲突横幅。
- 演示模式：无法连接 tmux 服务器时，提供与原型一致的载荷并显示 `DEMO` 徽标；每隔 10 s 重新探测实时状态。
- 托盘图标（Show/Hide · Quit），尽力提供支持。
- JSON 载荷契约 schema v1（`view.rs`）及单元测试。
- CI（fmt · clippy · test · build）及由标签驱动的发布工作流（Linux x86_64 tarball + sha256 + 构建来源证明）。
- `docs/` 下的 Quetzalcoatl 决策文档集。
