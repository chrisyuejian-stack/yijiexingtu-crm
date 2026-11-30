# D1 自动迁移与恢复（#40）

合并 main 后：build → migrate → Cloudflare Pages → smoke。部署共用 `concurrency: deploy` 串行执行；迁移失败不会部署，沿用部署失败自动开 Issue。`skip_deploy=true` 仅演练冒烟，不访问数据库。

## 配置

- `CLOUDFLARE_ACCOUNT_ID`、`CLOUDFLARE_API_TOKEN`：令牌除 Pages Edit 外必须具备目标账号的 **D1 编辑**权限。
- 仓库变量 `D1_DATABASE_NAME` 或 `D1_DATABASE_ID`，至少一个；名称不能唯一匹配时须用 ID。
- 缺配置、无权限、无法读取数据库或取得 Time Travel 书签时明确失败，不跳过迁移。

## 首次登记与后续执行

现有手工升级包的只读检查见 `deployment/upgrade-0027-0028/`；旧离线清单现位于 `deployment/final/迁移与步骤清单.json`，它不是线上执行台账。

1. 无台账时，用 0001–0028 在一次性本地 SQLite 建模，再与线上 `sqlite_master` 的表、索引、触发器及视图 SQL 逐项只读比较；仅忽略 SQLite/Cloudflare 内部对象和迁移台账。保留文字常量与 token 边界，格式和注释差异可忽略。
2. **首次只接受结构确实处于0028的库。已手工执行0029但无台账时必须停止**，由主人/Claude 核对已执行状态并另行确认初始化台账；脚本不猜测、不改业务数据、不重跑迁移。结构不匹配时部署失败 Issue 会报告差异。
3. 首次通过后取得备份书签，再创建 `schema_migrations(number,sha256,applied_at)`，仅登记历史编号。所有已登记哈希逐项与仓库核对；缺号、空台账、文件缺失或哈希变化立即失败。
4. 后续只执行更大的连续编号；新增文件先在本地模型通过 DDL 预检，拒绝业务数据 DML、附加数据库和改台账。迁移正文与其登记语句放在同一 D1 SQL 文件导入中，不按分号拆开触发器。Wrangler 固定为已验证的 `4.169.1`。
5. 每次执行后再核对台账及结构；重复运行不重新执行。失败或结构漂移即停，不能通过改已发布迁移、补写台账或反复重跑来绕过。

## 备份与恢复

写入前通过 `wrangler d1 time-travel info MIGRATION_DB --json` 取得书签；运行日志包含时间、书签和完整恢复命令。`d1-migration-<run_id>` artifact 保留14天，包含 `backup.json`、仅含绑定元数据的 `wrangler.json`、执行 SQL 和成功结果；不保存令牌或业务数据导出。

失败时先停止相关业务写入，下载 artifact，核对目标库、书签和 Time Travel 保留期。恢复会覆盖该时间点之后的数据，须由主人确认后执行日志中的恢复命令，**不自动恢复**。下载后将命令的 `--config` 路径改为下载的 `wrangler.json` 位置；仍须提供相同账号的 Cloudflare 环境变量。恢复后核对台账、结构和业务数据，再重新部署。

## 本地验收（不访问生产）

```sh
node --test tests/d1-migrate.test.mjs
node scripts/d1-migrate-demo.mjs
```

演示仅用 Wrangler `--local` 和一次性数据库：首次只登记0001–0028；临时0029只执行一次；篡改历史文件被拒；带重复测试数据时创建唯一索引真实失败，台账不前进且部署不执行。演示迁移只在 `work/d1-migrate-demo/`，不得复制进 `migrations/`。

2026-11-30 本地验收通过：9项测试；Wrangler本地四项演示均通过（3次本地快照）；修改后的工作流通过 actionlint 1.7.12 与 YAML 解析。原部署通知 heredoc 的 YAML 缩进一并修复。
