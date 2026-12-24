<!-- qhud:languages -->
<p align="center">
  <a href="../../../ko/docs/03-spec/ARCHITECTURE.md">한국어</a> · <a href="../../../../03-spec/ARCHITECTURE.md">English</a> · <strong>简体中文</strong>
</p>
<!-- /qhud:languages -->

<!-- qhud:anchor -->
<a id="architecture--qhud"></a>

# 架构 — qhud

> 状态：持续维护（已更新至 v0.8.7） · 日期：2026-12-25 · 负责人：chquandogong
> 与 SPEC（必须做什么）及 DECISION_LOG（为何这样构建）配套。模块地图已更新至 v0.8.7；带日期验证保存在 TEST_PLAN。

<!-- qhud:anchor -->
<a id="1-what-qhud-is-structurally"></a>

## 1. qhud 的结构

一个单进程 Tauri v2 桌面应用：Rust 核心负责观测和获取数据，无打包器的 Web 前端负责渲染。它是 qmonster 观测流水线的**第二前端**（D-001），以固定 Git revision 将该 crate 链接为库，从不写入其状态。

两个平台，一套代码：

| | Linux（参考平台） | Windows x64 |
| --- | --- | --- |
| Webview | 通过 GTK 3 使用 WebKitGTK | WebView2（必须有 Edge runtime） |
| 桌面层 | XWayland + EWMH `_NET_WM_STATE_BELOW`/`STICKY`（D-003） | 原生 always-on-bottom |
| 终端窗格 | 通过 qmonster 使用 tmux 或 herdr（D-007） | **未实现**，仅账户配额 |
| 帧守卫 | 启用（GTK 像素采样，D-017） | 编译时排除；WebView2 没有同类故障 |
| 依赖 | 普通 Git 固定依赖，无需同级检出目录 | 对同级检出目录应用仅作用于命令的补丁 |

Windows 移植没有增加第二条数据代码路径：供应商、解析、合并和渲染均共享，只有路径解析、进程创建和帧守卫按平台编译。

<!-- qhud:anchor -->
<a id="2-process-and-thread-model"></a>

## 2. 进程与线程模型

`main()` 依次执行：

1. **仅 Linux 的环境变量强制设置**，在线程创建前完成。三组仅在未设置时赋值的配置各有退出开关：`GDK_BACKEND=x11`（`QHUD_NO_X11_FORCE`）、`WEBKIT_DISABLE_DMABUF_RENDERER=1`（`QHUD_KEEP_DMABUF`）、`WEBKIT_DISABLE_COMPOSITING_MODE=1`（`QHUD_KEEP_COMPOSITING`）。任何值，包括空值，都算已设置。Windows 完全不包含这段代码。
2. **Argv 预处理**。在 Tauri 或 GTK 初始化前处理诊断及转发标志，因此诊断运行不会创建窗口。`--respawned` 先等待 1.5 s，避免重新执行被单实例守卫拦截。
3. **Tauri builder**，按注册顺序依次加入单实例插件（同时充当 argv 转发通道）、七个命令、窗口状态及 opener 插件，然后是 `setup`。
4. **`setup`**：取得 `main` 窗口（缺失则立即 panic，因为该标签是构建时契约），重新设置 `tauri.conf.json` 已请求的层级状态（X11 只有在原生窗口实际创建后才遵循），创建托盘（失败仅记录，不致命），创建轮询线程。
5. `run()`：主线程进入 GTK 或 WebView2 事件循环。

只显式创建一个线程，即轮询循环。所有涉及窗口的操作都在主线程执行，包括通过 `run_on_main_thread` 调度采样的帧守卫。`fetch_*` 命令为 `async`，运行在 Tauri 运行时；独立诊断标志各自创建 Tokio 运行时，然后退出。

<!-- qhud:anchor -->
<a id="3-tray-and-the-layer-state-machine"></a>

## 3. 托盘与层级状态机

托盘菜单为 `Show / Hide`、`Pin above windows`（复选项）、`Reset position`、`Quit qhud`。置顶状态保存在进程级原子变量中：false 表示默认桌面层 keep-below，true 表示置顶。

应用层级时，除了切换底部/顶部，还总会重新设置跨工作区固定、跳过任务栏及可见性，随后发出 `qhud://layer`，记录 `qhud ui: layer:pinned` 或 `qhud ui: layer:below`。帧守卫恢复后也调用同一逻辑，因此重新映射不会静默丢失操作者的置顶选择。`Reset position` 用于处理拔掉显示器后，几何恢复仍指向已断开的屏幕（CV-1）。

<!-- qhud:anchor -->
<a id="4-the-poll-loop"></a>

## 4. 轮询循环

周期为 2 s。每轮依次：增加计数；每第 15 轮保存窗口几何检查点（窗口状态插件只在正常退出时保存，而小组件通常因信号或注销结束）；若未连接实时多路复用器且距上次尝试至少 10 s，则重新探测；观测；选择并补充数据载荷；发出 `qhud://report`；运行帧守卫；休眠。

**后端选择**（D-007）。qmonster 自带的 `auto` 通过仅在 herdr 窗格**内部**存在的环境变量发现 herdr，而 qhud 通常在所有窗格外运行。因此配置为 `auto` 且 `HERDR_ENV` 与 `HERDR_SOCKET_PATH` 均不存在时，qhud 创建两个候选，**先尝试 herdr，再尝试 tmux**；显式指定的 `[mux] backend` 则原样使用。候选必须成功完成一次验证性观测才能采用，报告的后端标签来自最终解析的来源，而非请求它的配置。配置读取自 `~/.qmonster/config/qmonster.toml`；解析失败会记录日志并回退到 serde 默认值。

**没有多路复用器不再意味着演示。** v0.6.0 之前，无 mux 启动会渲染演示夹具。现在渲染真实本地载荷：零窗格、`source = "local"`，加上所有可在本地发现的账户身份及 qhud 保存的带时间快照，缺失用量保持缺失，不填零。示例数据必须通过 `--demo` 启用，并完全关闭实时探测。两项测试守住这一界限：无 mux 时不虚构用量；只有额外账户有行时，默认账户仍可访问。

补充顺序固定：检测账户、附加已保存快照、附加账户、附加只有身份的行、附加占位行，最后重新计算摘要的五小时最大值。只有身份的行让没有保存读数的账户仍然显示，从而始终提供可用的刷新控件。

**归属检查。** 只有快照的账户 id 或邮箱与当前登录匹配时才使用，避免上一登录较新的读数掩盖当前登录较旧的读数，这正是 v0.6.0 修复的故障。已保存 Codex 工作区的 `active` 标志也会根据当前账户重新计算，而不信任磁盘值。

**降级。** 无配置时使用默认值；一个后端失败则继续尝试下一个；全部失败则回退本地载荷并每 10 s 重试；运行中失去实时来源则回退本地载荷，保留真实账户和保存的用量；按设计忽略事件发出和几何保存失败。

<!-- qhud:anchor -->
<a id="system-sampling-in-the-poll-loop-v07"></a>

### 轮询循环中的系统采样（v0.7）

CPU、磁盘、网络和 GPU 速率需要连续观测，因此一个 `system_metrics::Collector` 与轮询线程同寿命。每个 2 s 周期只刷新汇总计数器，最多保留 30 个内存样本，并在同一 `qhud://report` 载荷中加入 `system` 快照。它不枚举进程、不启动监控命令、不读取账户凭据，也不发送遥测。

窗口隐藏或最小化时停止收集。再次显示或间隔超过 10 s 后清空速率基线和历史，避免把休眠时间算成虚假尖峰。存储容量每 30 s 单独刷新。GPU 支持可选：Windows 使用 WDDM 计数器；Linux 使用 AMD sysfs、Intel i915/xe 空闲驻留计数器或已安装的 NVIDIA NVML。首个有效样本为该采样会话选择一个适配器，缺失或无效读数保持 null。`--system-dump` 创建独立收集器，等待第二次采样，在 Tauri 启动前只输出系统快照。

<!-- qhud:anchor -->
<a id="5-paths"></a>

## 5. 路径

`paths.rs`（v0.6.0 新增）集中解析所有存储位置，所有查找均将空环境变量视为未设置。

| 对象 | 解析顺序 |
| --- | --- |
| 主目录 | Windows：`USERPROFILE` 然后 `HOME`；其他平台：`HOME` 然后 `USERPROFILE`。 |
| qhud 配置 | 原样使用 `QHUD_CONFIG_DIR` → `XDG_CONFIG_HOME/qhud`（两个平台）→ Windows 上若旧 `~/.config/qhud` 已存在则使用，否则 `APPDATA/qhud` → 其他情况 `~/.config/qhud` |
| Codex 主目录 | `CODEX_HOME` → `~/.codex` |
| Claude 配置目录 | `CLAUDE_CONFIG_DIR` → `~/.claude` |
| Claude 配置文件 | `CLAUDE_CONFIG_DIR/.claude.json` → `~/.claude.json` |

Windows 的主目录优先级是有意设计的：Git-Bash 风格的 `HOME` 不得覆盖原生用户目录。配置目录顺序也是如此：已存在的 `~/.config/qhud` 继续有效，不会因迁移到 `APPDATA` 而被遗弃。

核心还读取这些环境变量：用于发现 Codex CLI 的 `QHUD_CODEX_BIN`、`LOCALAPPDATA` 和 `PATH`，用于 Windows 辅助进程的 `SystemRoot`。

<!-- qhud:anchor -->
<a id="6-frame-guard-linux-only-d-017"></a>

## 6. 帧守卫（仅 Linux，D-017）

每第 14 轮，即约 28 s，小组件会对自己的窗口像素条计算哈希：从 GdkWindow 读取底部 24 像素高、最多 420 像素宽的区域。那里页脚时钟每秒重绘，因此像素逐字节相同意味着合成器没有呈现新帧。

恢复阶梯有两级，并可重置：哈希变化会清除进行中的恢复状态；一次静态样本触发隐藏再显示并重新设置层级；第二次静态样本以 `--respawned` 重新执行进程；第三次不再操作，因为重启已经进行。隐藏窗口会重置状态而非触发恢复，因为不可见时像素静止是合理的。会话首次成功采样记录 `qhud: frame guard armed (first pixel sample ok)`，证明采样器本身有效，避免将静默失效的采样器误认为屏幕健康。

哈希使用 FNV-1a 64 位，并做一项调整：结果为零时映射为一，因为零保留作“尚未采样”的哨兵值。

非 Linux 构建会编译排除整个机制；决策逻辑仍可在所有平台进行单元测试。

<!-- qhud:anchor -->
<a id="7-window-and-capability-surface"></a>

## 7. 窗口与权限范围

窗口为 392×520，无装饰、透明、始终在底部、跳过任务栏、在所有工作区可见、可调整大小，最小 320×200。不声明初始位置，几何信息来自窗口状态插件。前端无打包器，因此使用 `withGlobalTauri`；内容安全策略仅允许 self、内联样式及 data-URI 图片。

权限刻意保持最少并逐项枚举：默认权限，加上光标位置、webview 缩放、设置位置和大小，以及窗口状态插件的权限集。拖动、调整大小和缩放等所有自身操作都使用这四个窗口权限完成，不委托合成器（D-008）。

`bundle.active` 为 false：发布的是压缩包中的原始二进制，不是安装程序（D-006）。

<!-- qhud:anchor -->
<a id="8-build-and-release"></a>

## 8. 构建与发布

一个 CI 工作流，两个平台作业，每次推送到 `main` 和每个 pull request 都执行：

- **Ubuntu 24.04**：`cargo fmt --all --check`、`cargo clippy --locked
--all-targets -- -D warnings`、`cargo test --locked --all-targets`、`cargo
build --locked --release`。
- **Windows 2022**：以测试模式运行 Windows 构建脚本，然后对 `Cargo.toml` 和 `Cargo.lock` 执行 `git diff --exit-code`，证明规范依赖文件已逐字节恢复。

发布工作流由任何 `v*` 标签触发，再次执行两个平台的构建和测试，分别打包 Linux tarball 和 Windows ZIP，附带 SHA-256 文件及构建来源证明，只有两个作业通过才发布。发布步骤要求存在 `docs/05-ops/releases/<tag>.md`；缺少书面说明的发布会失败，而不是不作解释地发出。

**Windows 依赖补丁**存在的原因是，固定版本的 qmonster 在 GUI 进程中会弹出控制台窗口，并含有假定 Unix 环境的测试。补丁添加一个辅助函数，仅在 Windows 应用 `CREATE_NO_WINDOW`，其他平台不变；所有进程探测位置均经由该函数，并对 Unix 专用测试加条件编译。补丁仅应用于 qhud 代码树外的同级检出目录，通过临时 `cargo --config` patch 表接入，随后删除；同时移除已验证的一个 `Cargo.lock` 行，在 `finally` 中逐字节恢复。因此普通 Linux `cargo build` 仍从 Git 解析 qmonster，不需要同级检出目录或补丁。

release 配置——`strip`、`lto`、`codegen-units = 1`——位于工作区根清单。直到 v0.6.0 之前它一直放在成员清单中，Cargo 会忽略那里，因此此前每次发布都提供了未优化体积的二进制：v0.5.3 为 25.13 MiB，v0.6.0 为 15.07 MiB。Cargo 为此在每次构建时警告了整整一个月。

<!-- qhud:anchor -->
<a id="9-the-payload-contract"></a>

## 9. 数据载荷契约

一个 `qhud://report` 事件承载前端知道的一切。核心将 qmonster 丰富的窗格报告重新序列化为精简的显示载荷，因此 webview 不接触上游类型，上游重构只涉及一个文件。此边界固定完成两种转换：压力以 0..1 比例进入、整数百分比输出；重置时刻以 Unix 秒输出，由前端渲染倒计时。

schema 版本为 1，历次发布始终为 1：只增加字段，通常为空的新增字段省略，而不发送 null。

```
schema, source, backend, generated_at_ms, poll_secs
quotas[]   provider, h5, d7, from_label, session, account?, origin?,
           cache_fetched_at_ms?, scoped[]?, extra?, reset_credits?, plan_name?
provider_health[], configured_connections[]
panes[]    pane_id, label, session, provider, status, status_label,
           elapsed_secs, cli_version, update_hint, model, effort, branch,
           cwd, mem, cost_usd, flags[], gauges{ctx,h5,d7}, conflicts[]
summary    panes, conflicts, max_5h_pct
account_placeholders[]?, workspace_names{}?, workspace_plans{}?,
codex_workspaces[]?, codex_fetched_at_ms?
system?      sampled_at_ms, interval_ms, cpu_count?, gpu?, current, history[]
```

`source` 为 `live`、`local` 或 `demo`。多路复用器提供载荷时，`backend` 为 `herdr` 或 `tmux`，否则为 null。仪表是 `{pct, source,
reset_unix, of_tokens}`；`origin` 为 `pane`、`cache` 或 `fetched`，前端据此决定一行是否可以呈现为实时。

`qhud --dump` 会将完全相同的载荷输出为格式化 JSON，因此运维手册用该命令，而不是截图，回答“你怀疑某个数字吗”。

<!-- qhud:anchor -->
<a id="10-merge-rules"></a>

## 10. 合并规则

当 Codex 返回 `self_serve_business_prolite` 时，qhud 将团队连接与相应的用量行关联。此前，已保存的 Premium 席位可能在用量行和连接状态行中各显示一次。只有邮箱和工作区 ID 均匹配时才显示保存的席位。

同一事实可能从最多三个来源、以不同新旧程度抵达 qhud，这些规则确保小组件不会把旧值当作当前值。

**按供应商汇总。** 配额属于账户，不属于窗格（D-011），因此同一供应商的窗格合并为一行；每个窗口取最高百分比，因为窗口内用量只会增长，每个窗格读数都是下界，最大值最新。五小时窗口胜出的窗格也提供该行的来源归属；仅当五小时窗口缺失时才使用七日胜出者。

**排除已过期快照，宽限 90 秒。** 重置时刻已过去的读数描述的是不再存在的窗口，否则空闲窗格昨天的 88% 会永远压过今天真实的 12%。宽限存在是因为重置前瞬间取得的读数，在很短时间内仍可诚实描述新窗口。若某个窗口的全部读数都过期，则整个窗口省略；不显示优于显示错误信息。

**实时窗格读数绝不被覆盖。** 保存的快照可以补齐窗格没有的窗口，附加只有快照包含的模型窗口和支出，并标注自身时间，但不能替换窗格报告的数字。填补空缺不等于覆盖。

**没有窗格的供应商仍有一行**，由快照生成并标记快照来源。这正是持久化层的目的：没有 CLI 运行时数字仍保留。自 v0.6.0 起，生成门槛降低：仅含模型独立配额池或仅含额外支出的快照仍是真实读数，现在也会生成行，不再因缺少主窗口而丢弃。

**先检查归属，再比较时间。** 只有属于当前登录账户的快照才被采用。先比较新旧会让上一登录较新的读数掩盖当前登录较旧的读数，v0.6.0 已修复。保存的 Codex 工作区也出于同一原因，根据当前登录重新计算 active 标志。

**一个账户的数字绝不使用另一个账户的名字。** 只给尚无身份的行附加身份，因为额外账户行自带身份；当前 Codex 工作区并入供应商行，不重复呈现时间略有偏差的同一个周窗口。

<!-- qhud:anchor -->
<a id="11-window-vocabulary"></a>

## 11. 窗口术语

界面所有地方均按持续时间命名窗口：5H、1D、7D、30D，只在前端一张表中转换。Codex 传输数据使用“weekly”和“30d”，操作者合理地问“weekly”和“7D”是否不同；它们是同一个七日滚动窗口，因此使用同一个名字。

在传输层，Codex 窗口标签根据**时长**推导，绝不根据 primary/secondary 通道。参考机器已验证：2026-07-13 前 primary 是五小时、secondary 是每周；之后 primary 变为每周，secondary 为 null，并出现三十日窗口。Codex 自身按时长命名，qhud 也如此，允许百分之十的容差，无法识别时回退到分钟数。

模型独立池可能与主池时长相同，因此 scope **名称**是两个 7D 标签唯一的区别。scope 从各供应商自己的字段，经载荷一直传递到渲染标签；未知配额池类型退化为提示中的一行，而非消失。

<!-- qhud:anchor -->
<a id="12-the-frontend"></a>

## 12. 前端

没有框架和打包器：原地更新 DOM，2 s 刷新不会重新启动 CSS 过渡；静态 HTML、CSS 和 JavaScript 模块通过 Tauri 资源协议及 `withGlobalTauri` 提供。

**渲染顺序**：摘要、演示标签、全部刷新状态，然后是配额区（分组、行、Codex 子行、折叠占位行），其外层 try/catch 将任何异常转发到 stderr；接着按载荷顺序以键控方式更新卡片，最后是页脚。以前前端异常在 webview 外不可见，曾因此发布过失效的配额区。

**配额区的行身份为（供应商、账户、组织）**，与核心去重键相同（D-018）。前端在各供应商内按邮箱分组，并将个人行排在团队行之前。每行分别保留自己的用量和连接状态。

**始终显示新旧程度和来源。** 只有快照来源的行附带时间说明；实时行中，快照只贡献模型窗口，若给整行标记会误导用户认为可见仪表都已陈旧。来自快照的模型标签会变暗并加标识，因为限定 scope 的仪表只能来自缓存，不得看起来像当前值；v0.4.0 曾发生缓存 5% 出现在实时仪表旁，而真实值已是 22% 的问题。

**三个独立获取状态机**，每个供应商一个，均为 idle → loading → done 或 error，各有独立错误呈现，因此一个供应商的 401 不会隐藏另一个的数字。全部刷新控件反映它们状态的并集。实时结果按配置目录**和**账户 id 匹配行；v0.6.0 加入账户 id 这一联合条件，防止刷新结果落到错误的行。

**选择会原地展开行。** 对很少指向的底层窗口而言，悬停提示几乎没有机会出现，因此点击后将信息放到行内；手动刷新或开启的自动刷新会发起用量请求。配额行与会话卡片的指针操作绑定该 webview 能可靠派发的 `pointerdown`；这些操作的 `click` 合成不可靠（D-009）。系统指标按钮和 About 控件使用 `click`，也支持键盘激活。

**窗口几何由自身驱动**（D-008）。合成器交互式移动和缩放对底层 XWayland 窗口不可靠，且窗口移动时 webview 的屏幕坐标会陈旧。因此 requestAnimationFrame 循环读取 Tauri 全局光标位置，直接设置位置或大小；指针事件只负责启停循环。刻意不使用窗口报告的位置和大小，因为工具包对无装饰 X11 窗口会产生一个虚构边框高度的误报。Ctrl+滚轮缩放范围为 70–160%，并持久化。XWayland 桌面层行为影响指针派发和窗口层级，但控件仍可取得键盘焦点：系统指标按钮可用 Enter 或 Space 激活，关闭 About 后焦点返回其触发按钮。

**可观测性经过有意设计并已脱敏。** 事件记录通过一个命令送到 stderr，用于证明渲染或交互阶段已执行：配额区与标签完成、指针与选择传递、缩放变化及前端错误是否发生。Rust 边界只接受类型化枚举、有界整数和布尔值，因此账户标签、工作区与窗格 ID、路径、用量值及异常原文都无法进入日志。库错误遵循同一规则：`src-tauri/src/diag.rs` 把 HTTP 客户端、进程、文件、托盘、JSON 及 qmonster 错误归约为位于 `'static` 上下文之后的固定类别允许列表，因此上游 `Display` 字符串、URL、路径、响应片段或窗格标签都不会进入 stderr 或 UI 错误。这些事件仍不能证明像素已绘制，因此需要帧守卫。

一秒一次的计时器重绘倒计时；八秒没有新载荷时将页脚标记为停滞，让已停止的后端如实说明状态，而不是冻结看似合理的数字（CV-2）。

**系统指标是边界明确的前端子系统。** `ui/system-metrics.js` 的纯函数负责格式化、历史槽和自适应刻度，并由 Node 测试执行。`ui/app.js` 为 CPU、内存和 GPU 使用固定 0–100% 刻度，为磁盘和网络使用自适应字节速率刻度，null 样本渲染为断点。再次选择同一指标会关闭详情，选择另一项则切换；按钮支持指针、Enter 和 Space。历史只在内存中，从不持久化。

**About 提供构建身份，而非运行状态。** `app_info` 命令返回 Cargo 构建版本及固定的作者、主页和仓库值。`open_about_link` 只接受符号目标 `author` 和 `repository`，因此 webview 无法要求原生打开器启动任意 URL。对话框关闭后恢复焦点，可通过关闭按钮、Escape 或点击外部关闭。

**持久化位置。** 选中窗格、占位区展开状态和缩放保存在浏览器存储中，外层封装可容忍存储完全被拒绝；窗口几何由窗口状态插件保存，轮询循环每 30 s 建立检查点。

<!-- qhud:anchor -->
<a id="13-demo-as-a-parity-fixture"></a>

## 13. 作为一致性夹具的演示

演示载荷逐窗格对应最初设计稿，因此与设计稿一致地渲染就是视觉一致性测试（D-005）。它含三个窗格、一个冲突，配额行通过真实汇总逻辑计算，所以演示会运行生产合并路径，而非另一套实现。

自 v0.6.0 起须显式启用：要求 `--demo`，同时关闭实时探测。空窗格列表不再是显示示例数据的理由，因为无 mux 的机器仍可显示真实身份和操作者上次刷新的带时间结果。

<!-- qhud:anchor -->
<a id="14-providers"></a>

## 14. 供应商

两个问题决定供应商路径的一切：数据是否无需请求就会到达，以及凭据由谁持有。

| | 被动，每 2 s | 用量查询时 | 凭据保管 |
| --- | --- | --- | --- |
| Claude | 通过 qmonster 取得状态行；Claude Code 自有磁盘用量缓存；从 `.claude.json` 取得身份 | 使用已安装的 `claude` CLI，对每个已登录配置通过标准输入输出发送 `initialize` 和 `get_usage` | Claude Code 管理会话和令牌续期。 |
| Codex | 窗格状态行与本地登录身份 | 先用 `codex app-server` 查询各配置的登录，再通过 `wham/accounts/check` 和 `wham/usage` 查询其他工作区或补充缺失读数。 | CLI 管理自己的登录，HTTP 使用已保存的访问令牌。 |
| agy | 独立 CLI 可用性及桌面服务就绪状态 | 查询运行中的服务，或在手动刷新时运行独立 CLI 的 `agy usage --json`。 | 官方 CLI 管理 Google 登录，最新 CLI 用量仅在供应商区域显示一次；已确认邮箱的历史读数默认折叠。 |

三条规则适用于所有路径（D-014、D-016）：

- **默认只进行本地观测。** 轮询只读取本地文件和多路复用器。在本机开启自动刷新后，`ui/auto-refresh.js` 检查最新的本机报告，约每五分钟调用一次已启用供应商的查询命令。每个供应商分别等待上次请求完成，失败后延长重试间隔。Windows 上的 Antigravity 定时查询会等待桌面服务恢复。独立 CLI 仅由手动查询启动。
- **绝不执行 refresh grant。** Codex refresh token 单次使用并轮换；未保存轮换结果会破坏操作者登录。也不与 Claude 的刷新竞争，因为与 Claude Code 自身刷新竞争同样会破坏登录。
- **优先委托。** 供应商自身进程能够回答时，就让它回答，使令牌轮换和钥匙串凭据由供应商负责。

**Claude。** qhud 为默认配置和每个不同的已注册配置以安全模式运行已安装的 Claude Code CLI，并禁用工具。它通过标准输入输出发送 SDK 控制请求 `initialize` 和 `get_usage`，不产生用户对话。qhud 检查 CLI 返回的邮箱，核对请求前后的账户和组织，将每次成功的读数和响应时间保存到对应配置中。遭到拒绝或只收到缓存数据时，该账户保留上次成功的读数和时间。Claude Code 管理会话和令牌续期。[Anthropic Agent SDK 发行说明](https://github.com/anthropics/claude-agent-sdk-typescript/blob/main/CHANGELOG.md#03335)

**Codex。** 各配置主目录下的 `codex app-server` 通过 stdio 返回限额。`CODEX_HOME` 仅对子进程生效。qhud 核对调用期间的登录账户及工作区保持一致，然后用保存的凭据查找其他工作区。每次跨工作区查询的响应必须带有与请求匹配的 ID。用工作区 ID 和可取得的邮箱去重。各限额映射可以缺失、为 null 或为空。自 v0.6.0 起，顶层池或各模型映射只要有一个即可，各主池仅显示一次。

**Antigravity。** Windows 原生守护进程注册 PID、环回端口和本机 CSRF 令牌。qhud 在发送令牌前核实可执行文件和端口归属，在查询配额前后读取同一进程的账户信息。如果账户或套餐在期间发生变化，将丢弃读数。账户的 `userTier.name` 提供可选的原生套餐名。agy CLI 监听器无需令牌，Linux 通过 `/proc/net/tcp` 匹配 socket inode。独立 CLI 的 `agy usage --json` 返回配额窗口，响应不含邮箱。qhud 记录查询前后均获 CLI 确认的套餐，并将结果与已核实邮箱的账户分开保存。

<!-- qhud:anchor -->
<a id="15-parsing-and-the-snapshot-shape"></a>

## 15. 解析与快照结构

所有供应商共用一个结构：两个主窗口、限定 scope 窗口列表、可选支出，渲染器无需第二条代码路径。Claude 磁盘缓存及 qhud 自己的刷新结果直接解析为该结构；Codex 工作区和 agy 配额池映射为它。

三条解析规则各有必要：

- **缺少百分比表示“没有此限额”，不是零。** 无该窗口的套餐会报告 null，将其显示为 0% 会错误声称未使用，而实际并不存在该上限。缺 kind 或百分比的限额被丢弃，不填零；当前响应缺少的模型从显示中移除，而非显示 0%。
- **按语义读取整数语义数字**（D-019）。整数值浮点数就是该整数；带小数的浮点数因单位歧义而丢弃，猜测单位可能把五十美元显示为五十美分。两种情况均不得使外层响应失败。
- **金额不得经浮点数往返转换。** 支出使用最小货币单位、币种和指数；两个传输对象按字段选取更丰富的值，而非二选一，因为只有其中一个提供 limit-reached 标志。

Claude Code 自有缓存和 qhud 最近刷新均存在时，较新者优先；时间相同时 qhud 自己的读取优先，因为其完整度至少相同。无论采用哪一个，行上都标注来源和时间。

<!-- qhud:anchor -->
<a id="16-identity"></a>

## 16. 身份

从 CLI 已维护的本地文件中选择身份字段，不发起供应商网络请求：Claude 配置文件、Codex `auth.json` 和 agy 当前 Google 账户。从 v0.6.2 起，Codex 尽力读取本地 ID 令牌载荷中的邮箱作为显示信息。此本地解码不进行请求认证、令牌验证或凭据刷新。邮箱缺失或格式错误时仍可显示账户/工作区 ID。账户及组织 ID 继续作为身份与用量关联的依据，邮箱不会合并不同工作区。已注销的供应商不提供任何行；不可读或格式错误的认证文件只视为账户不存在，因为这是信息补充，绝不能使整轮失败。

**行身份是（账户、组织）这一对值**（D-018）。一个 claude.ai 登录可同时拥有团队席位和个人组织，两者为独立配额池；只有同一组织内的同一账户才重复。前端使用相同键，并以配置目录**和**账户 id 将刷新结果匹配到行，因为只匹配账户会把一个组织的数字送到同一登录的两行上。

显示名称依次选择操作者的注册表标签、本地邮箱、账户 ID。注册表位于仓库之外，在邮箱可用时仍可用于自选显示覆盖。套餐显示采用一份小型、已审查的展示映射，不直接暴露任意供应商字符串。Codex 的 `prolite`、`pro`、`promax` 按当前上游状态名称显示为 Pro 100、Pro 200、Pro 500。操作者的 `plans` 与 `workspace_plans` 值优先。未知传输值只保留在展开详情或工具提示中，不会成为可见标签。

`ui/plan-prices.js` 选择一个月均标价。匹配的 Codex 席位记录或 Claude Team 的 `seatTier` 决定席位费率。本地账户注册表的 `billing_cycles` 按供应商、电子邮件、工作区 ID 和套餐保存带核实时间的记录。匹配后显示月付（`m`）或年付（`y`，年费除以 12）。周期未知时只显示公开月付标价。官方仅提供月付的付费套餐可标注 `m`。未指定团队席位时显示起价，详情列出席位选项。已识别的 Claude 特殊或折扣席位缺少公开费率时显示价格未确认。韩语界面的 Google AI Pro 以韩元显示，填充长度采用美国相同结算周期的月均标价。`ui/price-chip.js` 每 $200 填充一格蓝色。

<!-- qhud:anchor -->
<a id="17-registry-and-placeholders"></a>

在 Windows 上点击登录按钮时，WebView 将已登记的配置键传给 `reauthenticate_profile`。Rust 解析目标并检查是否可以登录。助手在新的配置目录中运行供应商 CLI，验证结果后才更新凭据。小组件请求刷新该供应商的用量，只有收到所选账户和工作区的最新读数才显示更新成功（D-023）。

注册表可在 `claude_reset_observations` 中保存带日期的 Claude 重置券记录。小组件优先采用匹配账户快照中供应商返回的次数，包括零。若未返回次数，则采用与成员邮箱、组织都匹配的最新确认记录，只合计未过期的重置券。

## 17. 注册表与占位行

一个操作者拥有的文件保存显示标签、工作区名称和套餐、曾连接账户列表、已忽略项，以及支持多账户的额外 Claude 配置目录与 Codex 主目录（D-015）。

三条占位规则，按优先级排列：

1. 有效的实时凭据总会显示。当前事实绝不隐藏。
2. 已知账户若无实时凭据，显示占位行并提示如何恢复；其配额仍在变化，隐藏会造成事实遗漏。
3. 操作者明确忽略的账户绝不显示为占位行。忽略**不会**隐藏实时账户；若要如此，应注销。静默隐藏正在使用的账户是更严重的错误。

qhud 只写该文件中的一个键，即忽略列表，使用通用 JSON 而非类型化结构体编辑，以保留手工维护的键。格式错误内容视为空注册表；其信息都不足以成为使一轮失败的理由。

<!-- qhud:anchor -->
<a id="18-persistence"></a>

## 18. 持久化

两个文件均在仓库外，因为包含账户 id；均先写临时文件再重命名，因为轮询每轮重读，原地截断写入正是状态行旁路文件曾产生撕裂读取的原因。

- `accounts.json`：上述操作者注册表。
- `fetched-usage.json`：用量查询结果，包括默认 Claude 账户、以配置目录为键的每个额外 Claude 账户、Codex 工作区及获取时间、agy。删除始终安全，下次刷新会重建。

垃圾内容、旧 schema、缺失文件均视为空存储；忽略未知字段，因此较新版本写出的存储不会破坏旧版本。

**并发刷新不能相互擦除。** 三个供应商同时刷新，v0.6.0 前各自独立加载、修改、保存，因此两个同时完成的刷新可能分别写入基于合并前读数建立的存储。现在从加载、合并到原子替换全程持有进程级锁。回归测试驱动八个经屏障同步的写入者，断言八份结果均保留。

qhud 不写入 qmonster 自身目录。该状态由 TUI 管理，第二个写入者会与其竞争（D-004）。

<!-- qhud:anchor -->
<a id="19-invariants"></a>

## 19. 不变量

以下规则均来自现场故障经验，每条在代码中执行，并由测试断言。

- **旧数字绝不能冒充当前值。** 快照来源行标注时间；缓存模型标签变暗并加标记；过期窗口省略。这条规则背后的 bug 是，某模型真实用量 22% 时，缓存 5% 却出现在实时仪表旁。
- **没有错误不能证明已绘制。** 事件记录证明逻辑，不证明像素；该区别曾耗费三天，因此需要像素守卫（D-010、D-017）。
- **一个事实一个名称，一个名称一个事实**（D-011）。各处均按时长命名窗口，scope 名称端到端传递，模型独立池不能被折叠进时长相同的主池。
- **缺失保持缺失。** 不填零，不虚构池，不为供应商未提及的模型合成 0%。
- **局部失败保持局部。** 一个供应商的 401 或一个过期额外账户，绝不隐藏另一个账户的数字。
- **轮询循环被动运行。** 仅本地文件及多路复用器；网络和 RPC 通过查询命令执行，各供应商的自动刷新也使用相应的查询命令。
- **归属先于时间。** 快照只用于其所属账户。
- **qhud 不执行 OAuth refresh grant。** 观测选择本地身份字段，包括 Codex ID 令牌邮箱，不向供应商发送凭据。

<!-- qhud:anchor -->
<a id="20-module-map"></a>

## 20. 模块地图

此地图记录稳定职责，不维护易变的行数与逐模块测试数。带日期的全套验证证据保存在 TEST_PLAN。

| 文件 | 职责 |
| --- | --- |
| `src-tauri/src/main.rs` | 入口、平台环境设置、argv 接口、原生命令、托盘、层级状态机、重新启动 |
| `src-tauri/src/poll.rs` | 2 s 循环：后端选择、观测、本地回退、快照和身份附加、dump |
| `src-tauri/src/paths.rs` | Linux 和 Windows 的所有路径与环境覆盖 |
| `src-tauri/src/view.rs` | qmonster 报告转载荷；汇总及全部合并规则 |
| `src-tauri/src/accounts.rs` | 本地身份发现、（账户、组织）去重、标签覆盖 |
| `src-tauri/src/registry.rs` | 操作者注册表、占位规则、忽略项写入 |
| `src-tauri/src/usage_cache.rs` | 快照结构、Claude 磁盘缓存、宽容数字解析、新旧比较 |
| `src-tauri/src/claude_usage.rs` | 按配置目录查询 Claude 用量 |
| `src-tauri/src/codex_usage.rs` | 工作区发现、范围检查、时长标签及各主目录的 app-server 查询 |
| `src-tauri/src/connections.rs` | 匹配配置、验证带日期的席位信息及本地就绪状态 |
| `src-tauri/src/reauth.rs` | 检查 Windows 配置是否可以登录并处理已登记配置的登录命令 |
| `scripts/Connect-Account.ps1` | 运行供应商官方 CLI，在更新连接前验证登录结果 |
| `src-tauri/src/provider_health.rs` | 本机连接状态和用量查询的有限诊断 |
| `src-tauri/src/agy_usage.rs`, `src-tauri/src/agy_cli.rs` | Antigravity 本地服务发现、配额查询路径及独立 CLI 用量 |
| `src-tauri/src/fetched_store.rs` | 刷新持久化、原子写入、并发写锁 |
| `src-tauri/src/frame_guard.rs` | 像素采样和恢复阶梯（Linux） |
| `src-tauri/src/demo.rs` | 一致性夹具 |
| `src-tauri/src/system_metrics.rs` + `system_metrics/` | 被动 CPU、内存、磁盘、网络和可选 GPU 采样，有限历史及平台适配器 |
| `src-tauri/src/about.rs` | About 的构建身份和外部链接白名单 |
| `ui/system-metrics.js` | 纯指标格式化、历史槽和自适应刻度 |
| `ui/app.js` | 整个前端：渲染流水线、配额区、卡片、获取状态、事件记录、几何、缩放 |
| `ui/style.css` | 小组件样式、仪表严重程度、滚动、陈旧标记 |
| `ui/index.html` | 骨架 |

被动观察也检查供应商的本机就绪条件。已配置但没有匹配凭据的连接可以显示状态，用量留空。 `ui/model-guide.js` 随软件提供已核对的套餐模型说明。展开时读取本地套餐与席位信息，无需访问供应商。

出现问题时首先查看的位置：

| 症状 | 文件 |
| --- | --- |
| 数字错误或太旧 | `view.rs` 合并规则，然后是 `poll.rs` 附加顺序 |
| 刷新失败 | 供应商自己的模块；错误会区分凭据、传输及脱敏响应结构失败 |
| 行缺失或重复 | `accounts.rs` 去重，然后是前端行键 |
| 不渲染或画面陈旧 | `frame_guard.rs` 以及运维手册中的 `xwd` 检查 |
| 一个平台的路径错误 | `paths.rs` |
