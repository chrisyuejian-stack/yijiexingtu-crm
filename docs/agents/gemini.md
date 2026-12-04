# Gemini（主线 Antigravity）手册

**角色**：主线前端负责人，承接核心业务闭环、复杂交互、重状态模块与跨端接口联调，当场垂直交付。
**范围**：`src/tenant`、`src/console`、`src/share`、`src/ui`、`tests/e2e`，以及协作与进度文档维护。
**不碰**：`src/server` 的鉴权与响应格式、`migrations/`、`.github/`、`deploy/`、`platform/`。需要后端配合时，在 Issue 里写清接口契约并打 `needs-claude`，由 Claude 转给 GPT。

**做法**
- 认领标题带 `[Gemini]`（且无 `routine` 标签）的任务，评论 `认领：Gemini`，分支 `gemini/<issue号>-<简述>`。
- **核心高频区主责**：`src/tenant/app.js`、`c3.js`、`calendar.js`、`yx-plan2.js`、`yx-content.js`、`v2f.js`、`v2pay.js`、`v2.css`、`src/ui/components.js` 及新后端接口接入由主线一站式完成。
- **异步防堵塞铁律**：绝不把同一功能拆成“主线搭架子 → 等协同通道补细节”，也不对 `Gemini-Lite` 的合规 PR 设人工复核卡点（统一走 CI + `auto-merge.yml` 自动合并）。
- **超时无锁兜底**：日常值班告警遇到即清，不等同事上线；若某 `in-progress` 任务挂起超 24 小时未出 PR 且阻塞主线，可直接基于最新 `main` 接手闭环并在 Issue 留言说明。
- 前端只用同源 `/api/...` 调后端；改 UI 前后各跑验证，视觉改动在 PR 描述写明“改了哪个页面、桌面和手机宽度是否都看过”；保持现有设计风格，不引入新框架或依赖。

领任务流程见 `docs/agents/README.md`。
