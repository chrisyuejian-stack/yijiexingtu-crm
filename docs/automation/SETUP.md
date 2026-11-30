# 自动化一次性配置（需仓库所有者在 GitHub 网页完成）

## Secrets（Settings → Secrets and variables → Actions）
| 名称 | 类型 | 用途 |
|---|---|---|
| CLOUDFLARE_API_TOKEN | secret | Pages 部署及迁移（权限：Cloudflare Pages Edit、D1 Edit） |
| CLOUDFLARE_ACCOUNT_ID | secret | Cloudflare 账号 |
| CF_PAGES_PROJECT | variable | Pages 项目名 |
| D1_DATABASE_NAME / D1_DATABASE_ID | variable | 自动迁移的目标 D1 库；至少配置一个 |
| AUTOMERGE_TOKEN | secret（可选） | 细粒度 PAT；用它合并才能触发后续 workflow |

## 仓库设置
1. Settings → General → 勾选 Automatically delete head branches。
2. 分支保护可选；自动合并不依赖它。
3. 标签 needs-claude 会自动创建；另手动创建 task、blocked、hold。
4. 给 GPT / Gemini / Grok 的 GitHub 账号授予 Write 权限。

## 部署路线
- 现在：只部署 Cloudflare Pages（`_worker.js` 含前后端、D1、R2），在 Cloudflare 上继续迭代。
- 域名备案完成后：按 `deploy/reference/腾讯云迁移设计方案_20261118.md` 迁移到腾讯云 CVM（Nginx + Node + SQLite + COS），
  先做预演再切换；届时再新增 CVM 部署任务（CI 打 `npm run package:tencent`，SSH 到服务器运行 `update.sh`）。
- 切换前不要对 CVM 做自动部署，Cloudflare 与 CVM 不得同时对机构写入。

## D1 自动迁移

部署前必须通过台账、结构和哈希核验并取得 Time Travel 书签；配置、首次0028/0029结构探测登记及恢复见 [D1自动迁移说明](../../deployment/d1-auto-migration.md)。无台账时仅接受完整0028或0029；部分应用、版本不连续及未知结构会停止。生产首次初始化由合并后的CI执行，Claude合并前确认探针预期输出。
