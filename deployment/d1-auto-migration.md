# D1 自动迁移与恢复（#40）

合并 main 后：build → migrate → Cloudflare Pages → smoke。部署共用 `concurrency: deploy` 串行执行；迁移失败不会部署，沿用部署失败自动开 Issue。`skip_deploy=true` 仅演练冒烟，不访问数据库。

## 配置

- `CLOUDFLARE_ACCOUNT_ID`、`CLOUDFLARE_API_TOKEN`：令牌除 Pages Edit 外必须具备目标账号的 **D1 编辑**权限。
- 仓库变量 `D1_DATABASE_NAME` 或 `D1_DATABASE_ID`，至少一个；名称不能唯一匹配时须用 ID。
- 缺配置、无权限、无法读取数据库或取得 Time Travel 书签时明确失败，不跳过迁移。

## 首次登记与后续执行

现有手工升级包的只读检查见 `deployment/upgrade-0027-0028/`；旧离线清单现位于 `deployment/final/迁移与步骤清单.json`，它不是线上执行台账。

1. **仅在台账表不存在时初始化。** 0001–0028 仍用一次性本地 SQLite 模型与线上完整结构逐项只读比较；0029 的单条只读探针放在 `scripts/d1-migration-probes.mjs`，检查两个 `unit_minutes` 列及四个同名时长触发器中的 `typeof(NEW.duration)`。探针只定位候选版本，随后仍核对候选版本的全部表、索引、触发器与视图定义。仅忽略 SQLite/Cloudflare 内部对象、台账以及 SQL 格式和注释差异，保留文字常量与 token 边界。
2. **首次仅接受恰好0028或0029，登记连续满足检查的0001–N。** 0029 有列却没有全部新触发器、仅有新触发器却缺列等属于部分应用；缺失0028却已存在0029、额外未知结构或更早版本都停止，零登记、零迁移。失败沿用部署失败 Issue，不猜测、不改业务数据、不重跑历史迁移。
3. 首次通过后取得备份书签，再创建 `schema_migrations(number,sha256,applied_at,source)`；历史登记保存当前仓库 SHA256，`source=bootstrap`，CI实际执行的新迁移为 `source=ci`。日志明确说明“历史内容无法逐字节核对，仅核对结构”，不声称已证明手工执行的原文件字节。已有台账不调用初始化探针，按台账核验哈希和实际结构；缺号、空台账、未知source、文件缺失或哈希变化立即失败。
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

追加验收用 `node --test tests/d1-bootstrap.test.mjs` 的本地 SQLite 夹具：0028登记后正常执行0029、完整0029一次登记而不重跑、部分应用及不连续失败、已有台账不调用初始化探针。全程不连接生产库。

原演示仍用 Wrangler `--local` 和一次性数据库：首次登记0001–0028；临时0029只执行一次；篡改历史文件被拒；带重复测试数据时创建唯一索引真实失败，台账不前进且部署不执行。演示迁移只在 `work/d1-migrate-demo/`，不得复制进 `migrations/`。

## 合并前可核对的0029探针预期输出

本地完整0029夹具的只读结果（未查询生产）：

```json
{"number":29,"unit_columns":2,"duration_triggers":4,"state":"applied"}
```

完整0028为 `unit_columns=0,duration_triggers=0,state=absent`；仍须通过全部0028结构核验。完整0029通过全部结构核验后的初始化日志：

```text
初始化探针 0029：applied，unit_minutes=2/2，duration_triggers=4/4
初始化结构确认：恰好0029；历史内容无法逐字节核对，仅核对结构
已核验0029结构，仅登记0001–0029（source=bootstrap），没有重跑历史迁移
```

按 Issue #40 裁决，生产库首次初始化由 PR 合并后的 CI 执行；Claude 在合并前确认探针预期结果，主人先配置 D1 编辑权限及目标库变量。开发验收只使用本地夹具，不对生产做写入。
