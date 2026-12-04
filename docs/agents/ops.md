# 运维与 CI 值班手册（Gemini / Gemini-Lite / Grok）

所有被叫醒处理 CI、冲突或部署异常的 AI 均按本手册执行；Claude 不参与日常值班，仅裁决 `needs-claude`。

## 1. 值班分工（抢占式闭环，不设离线等待）
- **Gemini / Gemini-Lite（谁在线谁清）**：负责构建失败、前端测试与页面/E2E 回归相关问题，以及部署流水线日常告警核销；任一方在线推进工作时遇到即顺手闭环，绝不等待离线协作者造成堵塞。
- **Grok**：负责安全规则、权限边界、数据完整性与行为类回归失败的复核。
- **无法归属或需改红线/高风险路径**：在对应 Issue 或 PR 评论说明原因并打 `needs-claude`，等待 Claude 裁决。

## 2. 合并冲突处理
- 把最新 `main` 合并进当前 PR 分支：
  ```sh
  git fetch origin main
  git merge origin/main
  ```
- **禁止** `git rebase`，**禁止** `git push --force`。
- 在本地解决冲突、重新执行 `npm run build && npm test` 并提交推送，随后在 PR 评论说明冲突已解决。
- 若旧分支仍有已废弃构建校验文件冲突，统一遵循仓库当前基线（不把生成物哈希冲突带回主干）。

## 3. CI 失败（变红）处理
- 先查看 PR 评论与 Actions 状态：`.github/workflows/ci-retry.yml` 会在第 1 次失败结束时自动 `gh run rerun <id> --failed` 重跑一次，并在 PR 留下“已自动重跑一次”的评论。
- **重跑后仍失败**才认定为真实失败：定位根因并修复，**严禁**跳过、删除或放宽测试断言来凑绿。

## 4. 部署失败 Issue 处理（`[Gemini] 部署失败：<短哈希>`）
- 先打开 Issue 中的 Actions 运行链接与失败步骤：
  - **配置/密钥/外部平台问题**（例如缺少 `CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`、`CF_PAGES_PROJECT`、`PROD_URL` 或 Cloudflare 配额/网络故障）：在 Issue 评论写清缺失变量或具体报错，提醒仓库所有者处理。
  - **代码或构建产物导致的失败（含 `smoke` 冒烟未通过）**：由值班 AI 建分支修复，提交 PR 并在验证通过后关闭该部署失败 Issue。
  - **同一提交只维护一个未关闭 Issue**，不要重复开启同标题 Issue。
