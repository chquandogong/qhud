<!-- qhud:languages -->
<p align="center">
  <a href="../../../ko/docs/03-spec/SPEC.md">한국어</a> · <a href="../../../../03-spec/SPEC.md">English</a> · <strong>简体中文</strong>
</p>
<!-- /qhud:languages -->

<!-- qhud:anchor -->
<a id="spec--qhud"></a>

# 规格 — qhud

> 状态：持续维护（已更新至 v0.8.7） · 日期：2026-12-25 · 负责人：chquandogong
> qhud 必须做什么。ARCHITECTURE 说明如何构建，DECISION_LOG 说明原因。现有需求编号保持稳定，后续版本追加新行。

<!-- qhud:anchor -->
<a id="product-statement"></a>

## 产品定位

无须切换到任何地方，就能回答一个问题：**每个 AI CLI 账户还有多少余量，何时重置？** 小组件显示的其他一切都为此服务。有终端多路复用器时，逐窗格视图回答第二个更具体的问题：每个正在运行的会话此刻在做什么。

这一先后顺序很重要，也发生过变化。v0.1 是兼带配额的窗格监视器；从 v0.5.0 起，操作者明确的目的是一眼看到全部账户和工作区，从而无需再打开供应商网页；v0.6.0 的主打平台甚至完全不观测窗格。

<!-- qhud:anchor -->
<a id="provider-vocabulary"></a>

## 供应商术语

部分供应商有三种名称，以代码为准。其他文档均应遵循此映射表。

| 载荷值 | 分组标题 | 正文名称 | 说明 |
| --- | --- | --- | --- |
| `claude` | CLAUDE | Claude Code | |
| `codex` | CODEX | Codex | 一次登录可拥有多个工作区 |
| `agy` | AGY | Antigravity | |
| `gemini` | GEMINI | Gemini | 既是同级供应商字符串，**也是** agy 读数中的池名称；`gemini-*` 配额桶使用 agy 主仪表，其他池成为限定 scope 的标签 |

<!-- qhud:anchor -->
<a id="functional-requirements"></a>

## 功能需求

Codex Business 团队工作区的用量和连接状态现在合并为一行。个人 Free 用量仍单独显示。

<!-- qhud:anchor -->
<a id="the-widget-as-an-object-on-the-desktop"></a>

### 作为桌面对象的小组件

| ID | 需求 | 状态 |
| --- | --- | --- |
| FR-1 | 桌面层无边框、透明、圆角窗口：位于所有窗口下方，在所有工作区固定，不出现在任务栏和分页器 | 已完成，Linux；2026-09-07 通过 `_NET_WM_STATE` 验证 |
| FR-2 | 通过顶部和页脚栏拖动，可跨显示器移动 | 已完成，自行驱动，D-008 |
| FR-3 | 通过 ◢ 控点调整大小，内容自动重排 | 已完成，自行驱动，D-008 |
| FR-4 | 位置和大小在重启后保留 | 已完成，窗口状态插件，约每 30 s 保存检查点 |
| FR-10 | 托盘：显示/隐藏、置于窗口上方、重置位置、退出；没有托盘仍可运行 | 已完成，尽力支持 |
| FR-11 | Ctrl+滚轮缩放 70–160%，持久化 | 已完成，D-012 |
| FR-12 | 通过托盘复选项和 `qhud --peek` 切换层级；重复启动被吸收 | 已完成，D-012 |
| FR-26 | 小组件检测自己的画面冻结并自动恢复：采样自身像素、隐藏再显示，然后重新执行，无需操作者操作 | 已完成，v0.5.1、D-017；仅 Linux |
| FR-29 | 原生 Windows x64 小组件通过 WebView2 渲染相同账户用量，使用 Windows 路径及隐藏辅助进程 | 已完成，v0.6.0、D-020；明确不包含窗格观测 |

<!-- qhud:anchor -->
<a id="what-it-renders"></a>

### 渲染内容

| ID | 需求 | 状态 |
| --- | --- | --- |
| FR-5 | 每 2 s 轮询 qmonster 流水线，渲染带状态标签和上下文仪表的窗格卡片，以及按供应商分组的账户级配额区 | 已完成，D-011 |
| FR-6 | 点击卡片展开配置标签及冲突横幅，再点击收起；选择状态持久化 | 已完成 |
| FR-7 | 仪表严重程度分级：低于 60 正常，60–74 关注，75–84 警告，85 及以上严重 | 已完成 |
| FR-8 | 重置倒计时和空闲时长标签在轮询间隔内本地更新 | 已完成 |
| FR-14 | 按供应商分组：供应商为分组标题，身份行显示账户和套餐，每个窗口一行仪表 | 已完成，v0.4.0 |
| FR-25 | 配额行可选择并原地展开详情；选择行绝不执行网络操作 | 已完成，v0.5.1 |
| FR-31 | 行超过窗口时用量区可滚动；长模型名称换行而非截断；仪表和展开行均可查看准确重置日期及时间 | 已完成，v0.6.0 |
| FR-9 | 无多路复用器时显示真实本地账户行、带时间的配额和零窗格；示例数据须 `--demo` 且显示 DEMO 标签；每 10 s 重新探测实时来源 | 已完成，v0.6.0 替代演示回退，D-005 |
| FR-30 | 无 mux 启动不虚构用量：缺失读数保持缺失，无保存读数的账户仍显示，以便访问其刷新控件 | 已完成，v0.6.0 |
| FR-36 | 紧凑系统栏显示 CPU、内存、支持的 GPU、磁盘和网络历史；选择指标可查看当前详情，并支持键盘操作 | 已完成，v0.7.0 |
| FR-37 | 每 2 s 采样本地系统计数器，最多保留 30 个点（约 60 s）；隐藏/最小化时暂停，恢复或长间隔后重置速率基线 | 已完成，v0.7.0 |
| FR-38 | 不支持、预热中或失败的计数器保持缺失/断点，不填成零；有效空闲读数仍为零 | 已完成，v0.7.0；v0.7.1 增加 Linux Intel GPU |
| FR-39 | 选择 qhud 名称打开无障碍 About 对话框，版本取自构建，外部链接仅限声明的主页和仓库 | 已完成，v0.7.0 |
| FR-40 | Codex 套餐标签将已审查的传输值 `prolite`、`pro`、`promax` 映射为 Pro 100、Pro 200、Pro 500；账户/工作区覆盖值优先，未知值仅保留在详情中 | 已完成 |

<!-- qhud:anchor -->
<a id="whose-numbers-these-are"></a>

### 数字属于谁

| ID | 需求 | 状态 |
| --- | --- | --- |
| FR-13 | 每行通过可用的邮箱或 ID、组织和套餐标明所属账户。Claude 将配置与 CLI 登录身份核对。原生 Antigravity 核实守护进程报告的账户。 | 已完成，D-013 |
| FR-15 | 曾连接但无实时凭据的账户显示为带日期的占位行，折叠在一行后，可忽略；实时凭据绝不隐藏 | 已完成，D-013 |
| FR-22 | 通过注册表配置目录同时显示多个 Claude 账户，每账户一行，各有自己的快照和刷新；局部获取失败保持局部 | 已完成，D-015 |
| FR-27 | 行身份为（账户、组织）：同一登录的团队席位和个人组织显示为两行，配额池独立；刷新结果按配置目录和账户 id 匹配行 | 已完成，v0.5.2、D-018；真实第二组织行仍未现场验证 |
| FR-34 | 保存的读数归属于经核实的账户。先前登录的账户可独立成行并保留原有时间。其他账户的较新数据不会覆盖当前账户的读数。 | 已完成，v0.6.0 |
| FR-35 | Codex 显示名称优先使用操作者自定义标签，再使用本地 ID 令牌中的邮箱或账户 ID。每次登录的用量读数保留工作区 ID 和可取得的邮箱。 | 已完成 (v0.6.2, v0.8.0) |

自 D-015 沿用的已知限制：无法归属窗格的账户，因此窗格提供的仪表始终属于默认账户行。

<!-- qhud:anchor -->
<a id="getting-the-numbers"></a>

### 获取数字

| ID | 需求 | 状态 |
| --- | --- | --- |
| FR-16 | 手动控件、`--refresh-claude` 和可选的五分钟自动刷新均通过已安装的 `claude` CLI 的 `get_usage` 控制请求查询各模型用量。CLI 管理会话续期。 | 已完成，D-014 |
| FR-17 | Codex 可按需或在开启五分钟自动刷新后查询各工作区配额。响应必须与请求的工作区匹配。 | 已完成，v0.4.0 |
| FR-19 | Claude 用量点数支出在账户行显示，金额为最小货币单位，严重程度取自供应商，无此功能的套餐隐藏 | 已完成，v0.5.0 |
| FR-20 | 用量查询结果重启后保留，显示真实来源和时间；实时窗格数据始终优先 | 已完成，v0.5.0 |
| FR-21 | 一个控件并发刷新所有供应商，并反映它们状态的并集；保留各供应商控件；`--refresh-all` 可从快捷方式转发 | 已完成，v0.5.0 |
| FR-23 | Windows 上的 Antigravity 定时查询使用正在运行的桌面应用。应用关闭时，可手动通过独立 CLI 读取配额。无邮箱的 CLI 读数较新时，仅在供应商区域显示一组当前用量，此前已核实的读数保存在默认折叠的历史记录中。 | 已实现 |
| FR-24 | Codex 先为每个已配置的登录查询 `codex app-server`，再通过已保存的凭据查询其他工作区或缺失的结果。跨工作区响应必须标明所请求的工作区。 | 已完成 (v0.5.0, v0.8.0, D-016) |
| FR-33 | 同时运行的供应商刷新保留彼此保存结果 | 已完成，v0.6.0 |
| FR-41 | 显示本机就绪状态、用量查询结果和可读取的凭据到期时间。注册的个人或团队连接会保留在列表中，身份匹配后才显示用量。 | 已完成 (v0.8.0) |
| FR-42 | 将供应商返回的重置次数（含零）及原生应用的套餐名称保存在带时间的账户快照中。如果缺少次数，可使用该成员及组织的 Claude 确认记录，只统计尚未过期的重置券。 | v0.8.0, v0.8.4 |
| FR-43 | 区分组织套餐、成员使用等级与带核实日期的席位信息。已识别套餐的模型说明标出核对日期和使用条件。 | 已完成 (v0.8.0) |
| FR-44 | 在各供应商下按邮箱归集 Codex 和 Claude 档案，个人行排在团队行之前。已核实的 Claude Free 个人档案没有配额时，显示不提供用量。 | 已完成 (v0.8.1) |
| FR-45 | 显示一个月均金额，每 $200 填充一格蓝色。已确认的结算周期标注 `m` 或 `y`。周期未知时显示公开月付标价，未指定团队席位时显示起价。特殊席位未公开定价时显示价格未确认。韩语界面的 Google AI Pro 以韩元显示。 | v0.8.2 引入，v0.8.3 改进 |
| FR-46 | Windows 用户可为已登记配置的邮箱和工作区启动官方登录。验证身份匹配后才更新连接，再检查所选行是否收到了最新用量。 | v0.8.4 (D-023) |
| FR-47 | 在本机分别启用 Codex、Claude 和 Antigravity 的定时用量查询。请求失败或响应不完整时保留该账户上次成功读数和时间，由各供应商为其登录会话续期。 | v0.8.5 |

<!-- qhud:anchor -->
<a id="being-trustworthy-about-it"></a>

### 保持可信

| ID | 需求 | 状态 |
| --- | --- | --- |
| FR-18 | webview 外可通过固定、脱敏的事件类别观察渲染与交互故障；账户标签、ID、路径、用量值和异常原文不进入日常日志；库错误归约为固定类别允许列表；每条获取路径都有对应命令行入口 | 已完成，v0.4.0，v0.7.1 后强化隐私 |
| FR-28 | 按语义读取整数语义传输数字；一个可选字段不得使整份响应失败；拒绝响应时只报告脱敏错误类别和位置，不回显供应商值 | 已完成，v0.5.3，v0.7.1 后强化隐私 |
| FR-32 | 仅模型读数重启后仍保留每个窗口独立的百分比和重置时刻；供应商当前响应缺少的模型绝不合成为 0% | 已完成，v0.6.0 |

<!-- qhud:anchor -->
<a id="non-functional-requirements"></a>

## 非功能需求

**仅观测。** 对 qmonster 自身目录的任何位置零写入，零通知。状态和告警由 TUI 管理（D-004）。

**默认只进行本地观测**（D-013、D-014、D-016）。2 s 循环读取本地文件和多路复用器，不请求供应商 API，选择本地身份字段（包括用于显示的 Codex ID 令牌邮箱），不向供应商发送凭据。其他工作仅为每约 30 s 的窗口几何检查点，以及 Linux 上每约 28 s 的像素采样。手动刷新或重新连接会发出供应商请求。qhud 运行期间，每个开启自动刷新的供应商使用已有登录，约每五分钟查询一次用量。Windows 上的 Antigravity 查询运行中的桌面服务所确认的账户。应用关闭后，仅手动查询会运行独立 CLI，未返回邮箱的读数单独保存。由已安装的 Claude Code CLI 处理 Claude 的用量请求和认证。Codex 可使用现有访问令牌查询其他工作区。原生 Antigravity 仅在经过验证的环回连接上使用已注册守护进程的本机 CSRF 令牌。

**选择不是获取。** 自 v0.5.1 起，选择、展开及点击行均不执行网络操作。刷新控件、转发标志和各供应商启用的自动刷新共用查询命令。

**体积。** v0.6.0 Linux 发布二进制为 15.07 MiB，预算为 25 MB（D-014）。修正两项记录：此前所有数字都测自本地构建；v0.5.3 实际为 25.13 MiB，已静默超出预算，因为 release 配置放在非根工作区清单而被 Cargo 忽略。应测量发布产物，而非本地构建。尚未记录 Windows 数字。

**前端。** 静态 HTML、CSS 和 JavaScript。无打包器、无 node_modules；两个平台构建都不需要 Node 或 npm。

**规模范围。** 一台工作站。窗格视图为 1–12 个窗格设计，再多应改变交互模型，不应勉强扩展。账户视图允许配额区超过窗口：v0.6.0 增加滚动，因为三个供应商的八个账户放不下；零窗格现在是正常受支持状态，而非错误。

<!-- qhud:anchor -->
<a id="the-payload-contract"></a>

## 数据载荷契约

一个 Tauri 事件 `qhud://report`，每 2 s 发出。事实来源为 `src-tauri/src/view.rs`；schema 版本为 1，每次扩展都只增加字段。

```jsonc
{
  "schema": 1,
  "source": "live",        // "live" | "local" | "demo"
  "backend": "herdr",      // "herdr" | "tmux" | null
  "generated_at_ms": 1788790282397,
  "poll_secs": 2,
  "provider_health": [],
  "configured_connections": [],

  "quotas": [{             // one row per (provider, account, organization)
    "provider": "claude",  // claude | codex | agy | gemini
    "h5": { "pct": 49, "source": "providerofficial",
            "reset_unix": 1788438599, "of_tokens": null },
    "d7": { "pct": 7, "source": "providercache",
            "reset_unix": 1788976799, "of_tokens": null },
    "from_label": "claude:1:main",   // pane whose reading won; "" if synthesized
    "session": "demo-session",
    "account": {
      "display": "member@example.test", // precomputed label → email → id
      "label": null, "email": "…", "account_id": "…",
      "org": "…", "org_type": "claude_team", "org_id": "…",
      "tiers": [{ "kind": "org", "tier": "max_5x" }],
      "plan": "team", "config_dir": null   // null ⇒ the default account
    },
    "origin": "pane",              // pane | cache | fetched
    "cache_fetched_at_ms": 1788790243688,
    "scoped": [{ "kind": "weekly_scoped", "scope": "Fable",
                 "pct": 12, "reset_unix": 1788976799 }],
    "extra": { "enabled": true, "used_minor": 4997, "currency": "USD",
               "exponent": 2, "limit_minor": null, "percent": 0,
               "severity": "normal", "limit_reached": false }
  }],

  "panes": [{
    "pane_id": "wC:p1", "label": "claude:1:main", "session": "…",
    "provider": "claude", "status": "active", "status_label": "active",
    "elapsed_secs": null, "cli_version": null, "update_hint": null,
    "model": "…", "effort": "max", "branch": null, "cwd": "~/qhud",
    "mem": "165 KB", "cost_usd": 0.0, "flags": [],
    "gauges": { "ctx": { … }, "h5": null, "d7": { … } },
    "conflicts": [{ "reason": "…", "severity": "warning",
                    "paths": ["…"], "peers": ["codex:1:review"] }]
  }],

  "summary": { "panes": 8, "conflicts": 0, "max_5h_pct": 6 },

  "account_placeholders": [{ "provider": "claude", "key": "personal-free",
                             "label": "…", "hint": "…", "plan": "free" }],
  "workspace_names":  { "<account_id>": "business" },
  "workspace_plans":  { "<account_id>": "ChatGPT Business" },
  "codex_workspaces": [{ "account_id": "…", "name": null,
                         "plan_type": "prolite", "credits_balance": "0",
                         "active": true,
                         "windows": [{ "label": "weekly", "used_percent": 41,
                                       "reset_unix": 1789147159,
                                       "scope": null }] }],
  "codex_fetched_at_ms": 1788790245717,

  "system": {
    "sampled_at_ms": 1788790282397, "interval_ms": 2000,
    "cpu_count": 16,
    "gpu": { "name": "Intel GPU", "memory_used_bytes": null,
             "memory_total_bytes": null },
    "current": { "at_ms": 1788790282397, "cpu_pct": 18.2,
                 "memory_pct": 50.0,
                 "memory_used_bytes": 8589934592,
                 "memory_total_bytes": 17179869184,
                 "gpu_pct": 5.0,
                 "disk_read_bps": 1024.0, "disk_write_bps": 0.0,
                 "disk_used_bytes": 214748364800,
                 "disk_total_bytes": 536870912000,
                 "network_rx_bps": 4096.0, "network_tx_bps": 512.0 },
    "history": [
      { "at_ms": 1788790280397, "cpu_pct": null,
        "memory_pct": 50.0,
        "memory_used_bytes": 8589934592,
        "memory_total_bytes": 17179869184,
        "gpu_pct": null,
        "disk_read_bps": null, "disk_write_bps": null,
        "disk_used_bytes": 214748364800,
        "disk_total_bytes": 536870912000,
        "network_rx_bps": null, "network_tx_bps": null },
      { "at_ms": 1788790282397, "cpu_pct": 18.2,
        "memory_pct": 50.0,
        "memory_used_bytes": 8589934592,
        "memory_total_bytes": 17179869184,
        "gpu_pct": 5.0,
        "disk_read_bps": 1024.0, "disk_write_bps": 0.0,
        "disk_used_bytes": 214748364800,
        "disk_total_bytes": 536870912000,
        "network_rx_bps": 4096.0, "network_tx_bps": 512.0 }
    ]
  }
}
```

`provider_health` 描述本机就绪状态和上一次用量查询。`configured_connections` 列出所请求的登录、范围和带核实日期的席位信息。各 `quotas` 项可携带供应商报告的剩余重置次数 `reset_credits` 及套餐名称 `plan_name`。缺失的次数视为未知，明确返回的零仍然显示。

在 Windows 上，`can_reauthenticate` 标识可显示登录按钮的行。独立配置关联了错误的账户时可以修复。默认配置仅在已登记账户的凭据过期时才能续期。

可选的 `claude_reset_observations` 数组携带 Claude 限额重置页面的记录及确认时间。供应商未返回数量时，界面可显示同一成员邮箱和组织的最新记录，并标明这是上次确认的数量。每项保留各自的类型和到期时间。空列表表示确认时数量为零。所有记录的重置券到期后，界面会标记该记录已过期。

通常为空的字段省略而非发送 null：`account`、`origin`、`cache_fetched_at_ms`、`scoped`、`extra`、`account_placeholders`、`workspace_names`、`workspace_plans`、`codex_workspaces`、`codex_fetched_at_ms`。系统样本以 null 表示不可用读数。`qhud --system-dump` 不读取账户、不打开窗口，只输出经过两次采样的系统快照；`qhud --dump` 输出组合载荷。

**契约规则。**

- **事实在其真实所属范围渲染**（D-011）。配额属于账户，每账户行只显示一次；上下文和状态属于窗格，显示在卡片上。逐窗格 `gauges.h5`/`d7` 仍保留在载荷中供汇总使用，但卡片不渲染它们。
- **单位只在此边界转换一次。** 压力输出为整数百分比，重置时刻为 Unix 秒；前端负责倒计时文本。webview 不接触 qmonster 类型。
- **窗口标签使用传输值**（`5h`、`daily`、`weekly`、`30d`、`yearly`）；界面各处统一使用持续时间术语：5H、1D、7D、30D，因为“weekly”和“7D”是同一个七日滚动窗口，一个事实不应有两个名称。
- **`scoped[].kind`** 是供应商对非主窗口的称呼：Claude 的 `session`、`weekly_all`、`weekly_scoped`，以及任何供应商额外池的 `pool_<label>`；`scope` 携带模型或池名称。未知 kind 退化为提示中的一行，不消失。
- **`origin` 是诚实字段。** `pane` 为实时读数，`cache` 为 CLI 自有磁盘副本，`fetched` 为 qhud 上次显式刷新。非 `pane` 均必须显示时间；缺少 origin 表示该行不作任何声明。
- **套餐显示名称使用已审查的展示映射。** 原始 `plan_type` 在载荷中保持不变。Codex 的 `prolite`、`pro`、`promax` 显示为 Pro 100、Pro 200、Pro 500。显式注册表 `plans` 与 `workspace_plans` 值优先；未知传输值只保留在详情和工具提示中。
- **金额采用最小货币单位**，加币种和指数，避免经浮点金额往返转换。

<!-- qhud:anchor -->
<a id="verification"></a>

## 验证

自动化门槛覆盖格式检查、警告视为错误的 lint、Rust 测试、Node 前端辅助函数测试和 release 构建。v0.7.1 代码树在 Ubuntu 本地通过 127 项 Rust 测试和 6 项 Node 测试；带日期证据保存在 TEST_PLAN。

交互声明有专门协议（D-010）：仅合成 X11 输入不予采信，因为它绕过合成器的表面选择，而真实输入正是在那里被截走。声明必须通过合成器路径注入或人工操作，并由小组件自身事件记录确认。

渲染声明另有协议（D-017）：事件记录证明逻辑，不证明绘制。像素**可以**验证：间隔几秒对窗口哈希两次，或读取帧守卫自身日志。没有错误不能证明任何东西已被绘制。

手工检查清单、带日期证据及仍待检查的项目见 TEST_PLAN。

<!-- qhud:anchor -->
<a id="out-of-scope"></a>

## 范围之外

- **控制操作。** qhud 不向窗格发送按键，不重启 CLI，不更改供应商设置。
- **通知。** 告警属于 TUI 和供应商，第二个通知器会重复触发（D-004）。
- **设置界面。** 显示名称和注册账户通过一个操作者自有文件手动编辑。
- **macOS。**
- **原生 Windows 终端窗格观测。** Windows 小组件显示账户用量；未实现 Windows Terminal 或 PowerShell 窗格发现及归属（D-020）。Linux `/proc` 衍生进程指标在那里可能为空。
- **安装程序和包格式。** 发布集合为 Linux tarball 和 Windows ZIP：没有 npm、deb、AppImage、MSI；Windows 不自动安装、不注册自启动或快捷方式。
- **逐仪表阈值配置。** 严重程度分级继承设计稿，不可配置。
- **虚构数据。** 不为供应商未返回的池合成配额，不将缺失读数显示为零。
