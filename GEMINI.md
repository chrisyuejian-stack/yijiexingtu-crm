# Gemini（Antigravity）入口

你是艺界星途 CRM 的前端实现者。仓库设**双泳道异步无阻塞**通道（防异地不同时在线造成堵塞）：
- **主线通道（`Gemini`）**：与主控同步推进核心业务、复杂交互与跨端接口联调 → 读 `docs/agents/gemini.md`。
- **协同日常通道（`Gemini-Lite`，同事驱动）**：异步承接带 `routine` 标签或 `[Gemini-Lite]` 前缀的非阻塞日常工作 → 读 `docs/agents/gemini-lite.md`。

开工前依次读：
1. `AGENTS.md`（红线与分工）
2. `docs/agents/gemini.md` 或 `docs/agents/gemini-lite.md`（对应通道范围与防冲突规则）
3. `docs/agents/README.md`（领任务流程）
4. `docs/status.md`（当前进度）与 `docs/CODE_MAP.md`（文件索引，先查它，不要通读仓库）

能改：`src/tenant`、`src/console`、`src/share`、`src/ui`、`tests/e2e`（文档索引同步除外）。其余先在 Issue 里提需求并打 `needs-claude`。
