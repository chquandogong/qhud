<!-- qhud:languages -->
<p align="center">
  <a href="../../ko/docs/README.md">한국어</a> · <a href="../../../README.md">English</a> · <strong>简体中文</strong>
</p>
<!-- /qhud:languages -->

<!-- qhud:anchor -->
<a id="documentation"></a>

# 文档


qhud 全部文档均提供三种语言，涵盖首次安装、架构、决策和发布历史。

Codex Business 团队工作区的用量和连接状态现在合并为一行。个人 Free 用量仍单独显示。 [v0.8.7 发布说明](05-ops/releases/v0.8.7.md)

<!-- qhud:anchor -->
<a id="start-using-qhud"></a>

## 开始使用 qhud

| 文档 | 内容 |
| --- | --- |
| [项目介绍](../../../../README.zh-CN.md) | 功能、截图、平台支持和下载。 |
| [用户指南](GUIDE.md) | 用量/重置语义、命令、多账户、配置及故障排查。 |
| [Windows 设置](05-ops/WINDOWS.md) | WebView2 要求、便携安装和原生 MSVC 构建。 |
| [运维手册](05-ops/RUNBOOK.md) | Linux 设置、GNOME 集成、诊断和发布流程。 |
| [仓库运维](05-ops/REPOSITORY.md) | 分支/标签保护、必需检查、安全处置、发布和个人/团队/公开仓库策略。 |
| [参与贡献](../CONTRIBUTING.md) | 缺陷报告、开发检查、翻译和 pull request。 |
| [安全政策](../SECURITY.md) · [支持](../SUPPORT.md) | 私密漏洞报告和支持渠道。 |
| [更新日志](../CHANGELOG.md) | 各版本变化和带日期的验证说明。 |

<!-- qhud:anchor -->
<a id="understand-the-implementation"></a>

## 理解实现

| 文档 | 内容 |
| --- | --- |
| [项目看板](00-overview/DASHBOARD.md) | 当前版本、带日期证据、待验证项目及待办。 |
| [项目简介](00-overview/PROJECT_BRIEF.md) | 目的、支持范围、需求和非目标。 |
| [规格](03-spec/SPEC.md) | 需求、CLI 标志、环境变量和载荷契约。 |
| [架构](03-spec/ARCHITECTURE.md) | 数据流、模块、身份、供应商获取路径及平台边界。 |
| [决策日志](02-decisions/DECISION_LOG.md) | 设计决策及其证据。 |
| [测试计划](04-quality/TEST_PLAN.md) | 自动检查与带日期的桌面验证。 |
| [风险登记](04-quality/RISK_REGISTER.md) | 已知风险、缓解和观察到的故障。 |
| [假设](01-discovery/ASSUMPTIONS.md) | 当前前提及验证状态。 |

<!-- qhud:anchor -->
<a id="explore-the-project-history"></a>

## 探索项目历史

这些文档保留带日期的调研和决策。早期提案或旧验证缺口是历史陈述，不一定代表当前产品行为。了解现状请先阅读规格和看板。

| 文档 | 记录 |
| --- | --- |
| [Office hours](01-discovery/OFFICE_HOURS.md) | 最初问题界定与讨论。 |
| [调研笔记](01-discovery/RESEARCH_NOTES.md) | 早期技术参考和观察。 |
| [可行性报告](01-discovery/FEASIBILITY_REPORT.md) | 初始实现选项及可行性。 |
| [备选方案](02-decisions/ALTERNATIVES.md) | 曾考虑的方法及取舍。 |
| [交叉验证日志](02-decisions/CROSS_VALIDATION_LOG.md) | 外部评审及采纳的修改。 |
| [复盘](05-ops/RETRO.md) | 开发过程中记录的经验。 |
| [v0.6.0 发布说明](05-ops/releases/v0.6.0.md) | 原生 Windows 支持及配额/重置修复。 |
| [v0.6.1 发布说明](05-ops/releases/v0.6.1.md) | 文档重写与 Ubuntu 验证。 |
| [v0.6.2 发布说明](05-ops/releases/v0.6.2.md) | 从本地登录信息自动显示 Codex 邮箱。 |
| [v0.7.0 发布说明](05-ops/releases/v0.7.0.md) | 低调的系统用量历史、条件 GPU 测量与 About 信息。 |
| [v0.7.1 发布说明](05-ops/releases/v0.7.1.md) | 通过空闲驻留计数器在 Linux 上测量 Intel GPU。 |
| [v0.7.2 发布说明](05-ops/releases/v0.7.2.md) | 窗格读数缺少重置时间时保留倒计时；首个包含 v0.7.1 之后安全工作的版本。 |
| [v0.7.3 发布说明](05-ops/releases/v0.7.3.md) | 自动显示 Pro 100/200/500 方案名称，并包含 v0.7.2 之后的安全、依赖、release workflow 与翻译工作。 |
| [v0.7.4 发布说明](05-ops/releases/v0.7.4.md) | 窄系统条修复、Tauri 2.12.1、`sysinfo` 0.38.4，以及声明最低 Rust 1.90。 |
| [v0.8.0 发布说明](05-ops/releases/v0.8.0.md) | 连接状态、多账户、重置券及支持模型指南。 |
| [v0.8.1 发布说明](05-ops/releases/v0.8.1.md) | 按邮箱分组的个人与团队行，以及 Claude Free 的用量状态。 |
| [v0.8.2 发布说明](05-ops/releases/v0.8.2.md) | 月费标签和团队套餐的公开席位价格范围。 |
| [v0.8.3 发布说明](05-ops/releases/v0.8.3.md) | 单一月均价格、结算周期标记和 Google AI Pro 韩国定价。 |
| [v0.8.4 发布说明](05-ops/releases/v0.8.4.md) | 在 Windows 上重新登录指定账户和工作区，以及 Claude 重置券的确认记录。 |
| [v0.8.6 发布说明](05-ops/releases/v0.8.6.md) | 关闭 Windows 版 Antigravity 后可以手动查询配额，最新读数和此前已确认账号的记录分别显示。 |
| [v0.8.7 发布说明](05-ops/releases/v0.8.7.md) | Codex Business 团队工作区的用量和连接状态现在合并为一行。个人 Free 用量仍单独显示。 |
| [v0.8.5 发布说明](05-ops/releases/v0.8.5.md) | 每五分钟查询用量、按账户显示上次成功时间，并由供应商 CLI 管理会话续期。 |

<!-- qhud:anchor -->
<a id="languages-and-source-fidelity"></a>

## 语言与源文档一致性

仓库默认通过 `README.md` 显示韩语；英语入口为 `README.en.md`，`README.ko.md` 保留为相同的韩语副本以兼容已有链接。其他英文页面保留原路径。韩文和中文镜像在各语言目录内保留这些路径。每页链接到对应语言页面；翻译标题保留供源文档链接使用的锚点。

翻译覆盖全文，不只是概览。保留命令块、API/schema 标识符、需求/决策 ID、日期及验证值。[MIT 许可证](../../../../LICENSE)保持英文原文。

需要修正时，请[创建 issue](https://github.com/chquandogong/qhud/issues/new/choose)或遵循[贡献指南](../CONTRIBUTING.md)。欢迎三种语言。
