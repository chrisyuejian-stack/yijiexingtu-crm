# 当前状态（由 Claude 更新）

更新：2026-11-27

## 里程碑
- 在 Cloudflare 上继续迭代 v0.5；腾讯云 CVM 迁移等域名备案完成后启动预演与切换（见 `deploy/reference/腾讯云迁移设计方案_20261118.md`）。

## 已完成
- CI（build、test、bundle、platform、e2e）全绿；合并后自动部署 Cloudflare Pages
- 路径分流与自动合并；各 AI 入口手册

## 进行中
- Issue #30：运维自动化（CI 失败自动重跑一次、部署后冒烟检查、失败自动开 Issue、值班手册 `docs/agents/ops.md` 与去除构建哈希提交）
- 高风险路径 PR 的 `needs-claude` 审核收尾（含 #17 / #25 等）

## 已知问题
- #4：打包模式模板创建偶发 404（只出现一次，低优先级）

## 阻塞
- 域名备案（腾讯云迁移）
- GPT 本周额度有限，下周恢复
