# 协作流程与标签

GitHub 是唯一协作面：任务 = Issue，交付 = PR，状态 = 标签。聊天里说过的话不算数，要写进 Issue 或 PR。
一个 PR 只做一件事，一个角色只改自己的目录。

## 标签
| 标签 | 含义 | 谁打 |
|---|---|---|
| `task` | 任务 Issue | Claude / 审计者 |
| `role:claude` `role:gemini` `role:grok` `role:gpt` | 谁来做 | Claude / 审计者 |
| `routine` | 非阻塞日常任务池（供协同 `Gemini-Lite` 异步认领，不卡主线） | 主控 / Grok |
| `in-progress` | 已被认领 | 认领者 |
| `risk:high` | 高风险：钱、权限、工作流、生产、数据库结构、域名 | 分流自动打 |
| `needs-claude` | 等待 Claude 裁决，不自动合并 | 分流自动打，或任何人 |
| `blocked` | 发现严重问题，阻止合并（必须评论原因） | 作者或审计者 |
| `hold` | 暂缓合并 | 你 |

## 合并规则（`scripts/automerge-policy.mjs`，带测试，默认不合并）
以下任一情况都不自动合并：草稿、CI 未通过、带 `blocked`/`needs-claude`/`hold`/`risk:high` 标签、
改动了高风险路径（迁移、工作流、部署、平台层、依赖、构建脚本、鉴权类服务端文件）、改动文件列表取不到。
其余 CI 全绿的 PR 自动 squash 合并并部署，无需等待跨人互审。

## 独立性与异步防堵塞
实现者不能验收自己的 PR：`blocked`/事后审计结论由 Grok 或实现者以外的角色给出。
主线 `Gemini` 与协同同事 `Gemini-Lite` 按垂直闭环双泳道并行：不拆接力单、不互等审批；`in-progress` 超 24 小时未出 PR 且阻塞主线时，在线方可无锁接手。

## 唤醒方式
- 值班告警：日常 CI 首次失败由 `ci-retry.yml` 自动重跑一次；重跑仍失败或触发 `[Gemini] 部署失败：<短哈希>` Issue 后，采用“谁在线谁闭环”按 `docs/agents/ops.md` 处理（`Gemini` / `Gemini-Lite` 负责构建与前端类，Grok 负责安全与行为类；不确定打 `needs-claude`）。
- Gemini（主线）与 Gemini-Lite（协同同事）：分别按 `docs/agents/gemini.md` 与 `docs/agents/gemini-lite.md` 认领各自泳道任务。
- Grok、GPT：可在 Issue/PR 评论里 `@cursor`、`@codex` 加任务，或由主人直接唤醒（Grok 全职负责红队事后审计与补测）。
- Claude：订阅 PR 事件，仅处理打有 `needs-claude` 标签的裁决与高风险审核。
