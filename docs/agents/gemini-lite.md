# Gemini-Lite（协同同事异步通道）手册

**角色**：协同同事驱动的异步日常维护与局部优化通道。因与主线不一定同时在线，遵循**独立泳道、单次闭环、零阻塞**原则。
**认领标识**：优先认领带 `routine` 标签或标题以 `[Gemini-Lite]` 开头的 `task` Issue；评论 `认领：Gemini-Lite`，分支命名 `gemini-lite/<issue号>-<简述>`。

## 适合承接的非阻塞工作
1. **低耦合模块局部打磨**：`src/console/`、`src/share/`、`src/tenant/v2promo.js`、导入向导等非主线高频页面的文案、空态、防溢出与窄屏适配（单次尽量 ≤2 个文件）。
2. **只读体验走查**：按桌面/手机宽度巡检页面，只提交复现报告（`docs/review/`）或开带复现步骤的新 Issue，不占分支、不锁业务文件。
3. **独立补测**：在 `tests/` 或 `tests/e2e/` 新增独立回归用例文件（新增文件天然零合并冲突）。
4. **文档索引与日常巡检**：运行自检脚本更新 `docs/CODE_MAP.md`、同步 `docs/status.md`、按 `docs/agents/ops.md` 核销已恢复的部署告警 Issue。

## 防撞车与防死锁规则
- **单次在线结单**：领单后尽量在当次会话内提 PR 闭环，避免跨天挂着 `in-progress` 锁单；若超过 24 小时未出 PR 且主线急需推进，主线可无锁接手并在 Issue 知会。
- **避开主线大文件并发大改**：非任务明确指定时，尽量不大幅重写 `src/tenant/app.js`、`c3.js`、`v2.css`、`src/ui/components.js`；提 PR 前必跑 `git fetch origin main && git merge origin/main` 及 `npm run build && npm test`。
- **超纲升级不硬改**：若排查发现需跨 >3 个核心文件、改动 >120 行、触及底层共享组件契约或连续 2 次测试未过，**不要提交半成品**：在 Issue 评论写清定位，去掉 `routine` 标签（转交主线 `Gemini`），自己换下一张日常单。
- **合并零等待**：PR 描述 ≤ 10 行并写 `Closes #<号>`，不碰高风险路径时由 CI + `auto-merge.yml` 自动合并，无需等待主线人工复核。

领任务流程见 `docs/agents/README.md`。
