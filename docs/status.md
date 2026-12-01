# 当前状态（Gemini 主导阶段更新）

更新：2026-12-01

## 里程碑
- 在 Cloudflare Pages + D1 上继续迭代 v0.5；腾讯云 CVM 迁移等域名备案完成后启动预演与切换（见 `deploy/reference/腾讯云迁移设计方案_20261118.md`）。

## 已完成
- CI（build、test、bundle、platform、e2e）全绿，合并后自动部署 Cloudflare Pages；含运维自动化（#30：CI 失败自动重跑、部署后冒烟检查、自动开 Issue、`docs/agents/ops.md`）。
- 客户可交付审查与多轮整改收口（#45、#61、#63、#66 及 PR #54/#56/#58/#59/#67–#76/#79–#82）：覆盖中文品牌与 404 引导、空态与破坏性操作确认、金额两位小数统一、手机端课表与权限矩阵适配、英文开关、#48 主管独立月结、#50 报表口径锁定、#51 待收说明、#52 权限矩阵同步、#55 跟进任务校验、#57 全计价方式保存。

## 进行中
- Issue #40（PR #78 `hold`）：Pages 部署前自动对 D1 备份并执行新迁移；技术实现已审过，待仓库所有者补齐部署配置后解除 `hold` 合并。

## 阻塞
- #40 / PR #78：需仓库所有者在 GitHub Actions 配置 `D1_DATABASE_NAME` / `D1_DATABASE_ID` 变量，并在 Cloudflare 为 `CLOUDFLARE_API_TOKEN` 补充 `D1 Edit` 权限。
- 域名备案（腾讯云迁移）。
