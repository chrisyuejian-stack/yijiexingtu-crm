# PR #173 红队审计：邀请码试用对照老板补充与 #169

范围：开放中的 PR #173（`gpt/169-trial-invite-onboarding`，标签 `needs-claude`）。2026-12-12 复核时 head 仍是 `08556dcee05aabef72a212cc5c80489ea846da07`，与本次指定 SHA 相同，没有新提交。base 仍是 `main` `6067ee580c9ebc00173d6b5233dbdde6dddbbc65`。

只读该 head 的 diff、对应测试源码，以及已在 `main` 上的 `limit()`、会话解析和 PR #171 的安装条 CSS。未改业务源码，未连生产 D1，未在本环境重跑 `npm test`。下面每条都标了文件行或测试断言。推不出来的放在「待确认」。

三份材料分开，补充方案不自动覆盖后写的 #169。产品取舍留给 Claude 与主人。

## 时间线

| 时间（UTC） | 材料 | 本次核对 |
| --- | --- | --- |
| 2026-12-10 14:36:30 | Issue #166 评论 7589514361。老板三条：默认 1 位体验学员 + 示例课并可安全清空；一码多人、同码同号一次，且会场同 Wi-Fi 不得误杀；手机与 iPad 优先 | 评论 `created_at` |
| 2026-12-10 15:12:56 | PR #168 合并，写入 `docs/audit/pwa-invite-onboarding-grok-plan-supplement.md` | `merged_at` |
| 2026-12-10 15:58:34 | Issue #169 创建。正文写「基于已合并方案与合并裁决」，并自行规定种子、跨码终身 3 次和两套拒绝型限流 | `created_at` |
| 2026-12-10 16:03–16:21 | #169 上 GPT 的三条实现备注（认领、重复手机号统一 429、同一幂等键重放仍核口令）。没有把补充方案 §1 / §2.2 / §2.3 改回去 | 评论 7592109486、7592316401、7592669004 |
| 2026-12-11 16:59:17 | PR #173 打开 | `created_at` |

#169 晚于补充方案约 46 分钟。实现跟的是 #169 正文，不是补充方案。下面「与 #169 一致」的条目是后写任务契约和老板补充方案不一致，不记成相对 #169 的实现错误。

## 与 #169 一致、与老板补充方案不同

### 1. 示例包没有学员和课次

老板第 1 条和补充方案 §1：兑换时写入 1 名「体验学员（示例）」、1 节 `planned` 示例课，以及方案草稿、成长报告草稿，并扩展 `trial_demo_refs.entity`。

#169 正文：只登记 `leads` / `plans` / `content_items`；预置 1 条 `source='trial_demo'` 的线索「体验学员（示例）」、1 份 `student_id IS NULL` 的方案草稿、1 份 `status='draft'` 且 `doc_json.trial_demo` 的文案草稿；写明绝不写 `students` / `packages` / `credits` / `lessons` / `payments` / `payroll`。

实现：

- `migrations/0032_trial_invites.sql:30` 的 CHECK 只有 `leads`、`plans`、`content_items`。
- `src/server/trial.js:28-33` 的载荷是线索名「体验学员（示例）」、方案标题「体验学习方案（示例）」、朋友圈文案，并设 `content.trial_demo=true`。没有学员、老师、课次或成长报告。
- `src/server/repo.js:2739-2742` 只插入这三行。方案插入列不含 `student_id`；`migrations/0021_course_plans.sql:3-6` 允许 `student_id` 为空，且该列或 `source_lead_id` 至少一个非空，这里写了 `source_lead_id`。方案、文案的 `status` 都走表默认 `'draft'`（`0021_course_plans.sql:4`、`migrations/0022_content_and_ai.sql:2`）。
- `tests/trial-invites-169.test.mjs:27` 断言 `students`、`packages`、`package_transactions`、`lessons`、`student_payments`、`teacher_payments` 均为 0。

归类：跟随 #169。与老板第 1 条、补充方案 §1 冲突。未改动的 `src/server/growth-ai.js:75-78` 在非反馈路径上按 `report_id` 取报告再找学员；种子没有报告行，也没有学员行。零录入点成长报告 AI 因此走不通。这是契约改写了老板约束。

### 2. 同一手机号跨邀请码终身最多 3 次

补充方案 §2.1 作废跨码的 30 天 / 终身限额，不同邀请码互不占用。

#169 正文：同号跨不同码终身最多 3 次，只查 `invite_redemptions`。

实现：`src/server/repo.js:2780` 的扣次 UPDATE 含 `(SELECT COUNT(*) FROM invite_redemptions WHERE phone_hmac_platform=?5)<3`。`tests/trial-invites-169.test.mjs:71` 用同一手机号成功开通 3 个码，第 4 个码返回 429 `trial_unavailable`。

归类：跟随 #169。与补充方案 §2.1 冲突。

### 3. 有效码按 IP 拒绝，阈值是 200 次/小时

补充方案 §2.3：有效码不按 IP 拒绝；同一 IP 对同一 `code_id` 一小时成功超过 400 次只写审计。

#169 正文：`trial-ok-ip:<ip>` 200 次/小时，并写这是为了百人会场不被误杀。

实现：`src/server/trial.js:55` 在确认码启用、未过期、未用尽之后调用 `limit('trial-ok-ip:'+ip, 3600000, 201, 3600000)`，返回真则 `unavailable()`（429）。`src/server/repo.js:7097-7117` 在 `count >= threshold` 时返回真，并在加计时把锁设为 `lockMs`（这里是 1 小时）。因此前 200 次继续，第 201 次拒绝。`tests/trial-invites-169.test.mjs:81` 只断言同一 IP 100 次成功开通。

归类：数字跟随 #169 的「200 次/小时」。与补充方案 §2.3 的「不拒绝、400 只记审计」冲突。第 201 次本身没有测试打到，见「待确认」。

### 4. 同码同号、新幂等键返回 429，口令正确也不重签

补充方案 §2.2：同一码、同一手机、不同 `idem_key`，口令与已有主管一致则不增加 `used_count`，签发该机构新会话并返回原 `slug`；口令不一致才 429。

#169 正文：只有同一 `idem_key` + 同手机号才重签；同码同号重复统一 429。16:10 UTC 的实现备注再次写「重复手机号统一 429」。

实现：

- 同一 `idem_key`：`src/server/trial.js:51-52` 按幂等哈希找到赎回后调用 `signTrial`。`trial.js:38` 用 `digestPassword` 比对口令，不一致则 429。`tests/trial-invites-169.test.mjs:38-39` 断言重放返回原 body、`used_count` 仍为 1，错误口令为 429。
- 新 `idem_key`：`repo.js:2780` 用 `NOT EXISTS(... code_id=?1 AND phone_hmac_platform=?5)` 挡住扣次。失败后 `trial.js:58` 仍按新哈希找 `trialReplay`，找不到就 429，不会拿旧赎回去比对口令。`tests/trial-invites-169.test.mjs:40` 断言新 `idem_key` 为 429 `trial_unavailable`。同码另一个手机号仍 201。

归类：跟随 #169。与补充方案 §2.2 冲突。同一幂等键会核口令，这一点与 #169 和 16:21 UTC 的实现备注一致。

### 5. 配额默认值

补充方案保留段写默认快 20 / 深 4、日 8 / 2，硬顶 30 / 6 / 8 / 2。#169 的列默认是快 30、深 8、日 10、日深 3，范围更大。`migrations/0032_trial_invites.sql:8-9` 与 `src/server/trial.js:11` 用的是 #169 的默认和范围。归类同上：跟随 #169，与补充方案保留段不同。

## 失败锁会拒绝随后的合法有效码

#169：无效码/失败 `trial-fail-ip:<ip>` 为 10 次 / 15 分钟，锁定 30 分钟。补充方案 §2.3：先判断码是否当前可用，只有对不上可用码才计入猜解桶（30 次/小时，锁 1 小时）；有效码路径不按 IP 拒绝。

实现顺序（`src/server/trial.js`）：

1. `:47` 用 `limit('trial-fail-ip:'+ip, 900000, 10, 1800000, false)` 只检查、不加计。已锁定或 15 分钟窗口内 `count >= 10` 则直接 429。这一步在读邀请码之前。
2. `:50` 资料格式错误 `fail(422)`，位于下面的 `try` 内。
3. `:54` 才判断码是否启用、未过期、未用尽。
4. `:60` 对 `status < 500` 的异常调用 `limit(..., 900000, 10, 1800000)` 加计。`repo.js:7105-7116` 在第 10 次把 `locked_until` 设为现在起 30 分钟。

因此 422、坏码、过期码、用尽、同码同号重复、跨码第 4 次，都会给这个 IP 的失败桶加一。锁上之后，后面带着合法有效码的开通也在 `:47` 被拒绝，到不了 `:54`。

测试：`tests/trial-invites-169.test.mjs:82-84` 对 `bad-ip` 打 10 次坏码，随后同一 IP 的有效码为 429，换 `fresh-ip` 的同一有效码为 201。`:39` 另断言一次错误口令使 `trial-fail-ip:169-test-ip` 的 `count` 变为 1。422 与这些 429 走同一个 `catch`。

预览不进这把锁：`:45` 在 `:47` 之前返回。#169 没有要求预览计数；补充方案 §2.3 要求预览的不可用码也计入猜解桶。

归类：阈值 10 / 15 分钟 / 锁 30 分钟，以及「锁住后同 IP 的有效码也 429」，与 #169 正文和上述测试一致，不记成相对 #169 写错了数字。它与补充方案 §2.3 冲突。#169 把「确保百人会场不被误杀」写在有效码 200 次/小时那一句上；失败锁仍会在共享 IP 上积累 10 次格式错误或重复提交后，把后面的合法注册挡 30 分钟。要不要改，由 Claude 与主人定。

同 IP 100 次成功开通（测试 `:81`）不会进失败桶，因为成功响应不进 `:60`。误杀发生在失败积累之后，不是发生在连续成功的前 200 次。

## 已核对，鉴权与登记与 #169 一致

- 控制台邀请码接口只在平台 owner 之后进入。`src/server/identity.js:184-185`：`admin.role!=='owner'` 为 403，然后才 `trialOps`。`tests/trial-invites-169.test.mjs:135` 把管理员改成 `consultant` 后，列表和创建都是 403。
- 租户引导只允许主管。`src/server/trial.js:65` 无 `supervisor` 则 403。测试 `:134` 教务会话对 onboarding 与 clear 均为 403。非试用机构的 GET onboarding 返回 `{is_trial:false}`（同函数、测试 `:133`）。
- 跨租户会话读不到引导。`src/server/tenant.js:32-36`（本 PR 未改这段）：哈希属于别的机构则 404。本 PR 把该路径放进需登录名单（`src/server/worker.js:428`），因此会走到这段。测试 `:132` 用别的机构的 `channel_session` 访问本机构引导，状态 404。
- 同一幂等键重放核口令，见上一节。会话 Cookie 路径为 `/{slug}/`（`trial.js:39`）。`must_change` 列为 0（`repo.js` 的 users 插入与测试 `:25`）。
- `migrations/0032_trial_invites.sql` 只有新建 5 张表和 2 个索引，不改 `0001`–`0031`。`UNIQUE(code_id,phone_hmac_platform)` 在 `:16`。
- 备份：`src/server/backup-model.js:2616` 登记 5 张表，`invite_codes` 为 `tenant:false`；`src/server/repo.js:956` 把这 5 个名字放进 `identityBackupNames`。测试 `:123` 断言快照里都有行。
- 清理：`src/server/purge-schema.js:3` 在 `tenants` 之前登记 `trial_demo_refs`、`trial_onboarding`、`trial_profiles`、`invite_redemptions`，不含平台表 `invite_codes`。测试 `:124-126` 按这个名单删本租户行后 `used_count` 仍为 1，`PRAGMA foreign_key_check` 为空。
- 到期暂停在每日备份之前、独立 `try/catch`：`src/server/backup.js:252`。

## 附注：已合并 PR #171 的触控尺寸（不阻断 #173）

PR #171 已合并，merge commit 即当前 `main` `6067ee58`。#173 不改这些样式。对照的是补充方案 §3.2：安装条主按钮和关闭按钮最小 44×44 CSS 像素。

`src/tenant/v2.css` 的声明：

- `:7602-7607` `.v-pwa-btn` 的 `min-height` 为 30px。
- `:7628-7634` `.v-pwa-close` 为 30×30。
- `:7761-7768` 在 `max-width: 760px` 下按钮 `min-height` 34px，关闭按钮 32×32。
- `:7599` 按钮间距 `gap: 8px`，达到补充方案的相邻间距。
- `:7737-7739` 引导抽屉里的 `.v-pwa-guide-actions .ui-button` 为 `min-height: 44px`。

安装条上的主按钮和关闭按钮，在默认宽度和 760px 以下都小于 44px。本次只核对样式声明，没有在浏览器里量点击盒。此项不作为 #173 的合并阻塞。

## 给 GPT 的修订建议（待 Claude 与主人决定）

本节只是建议。在 Claude 与主人选定契约之前，不要改业务代码，本文也不另开 Issue。

若维持 #169 正文：上面第 1–5 节和失败锁都不必当缺陷改。建议在裁决里写明：共享 IP 上 10 次 422 或 429 会锁 30 分钟，锁定期内合法有效码也会 429。

若改回老板评论和补充方案，再让 GPT 改实现：

1. 示例包改为学员、示例课、方案草稿、成长报告草稿，并扩大 `trial_demo_refs.entity`。`0032` 若已在任何环境执行，增量用新编号，不改 `0001`–`0031`。
2. 去掉 `repo.js:2780` 的跨码 `COUNT(*)<3`。同码同号仍保留唯一约束。
3. 有效码不再调用会拒绝请求的 `trial-ok-ip` 限流。若要水位，按补充方案只记审计、不返回 429；400 这个数补充方案自己标为待确认。
4. 同码同号、新幂等键：口令与已有主管一致则重签并返回原 `slug`，不加 `used_count`；不一致才 429。
5. 失败桶只在码当前不可用时加计，并且加计发生在判码之后。422 和同码同号重复不要把共享 IP 锁到连合法有效码都不能开通。

## 待确认

- 本环境没有重跑 `tests/trial-invites-169.test.mjs`。行为结论来自 head 源码和该文件里的断言。
- 有效码第 201 次会 429，是按 `limit()` 的 `count >= 201` 读出来的。测试只打了 100 次成功。
- 连续 10 次 422 之后锁 IP，与坏码共用 `:50` 所在的 `try/catch` 和 `:47` 的预检。测试断言的是 10 次坏码，没有单独的 422 十连击用例。
- 两笔跨码开通同时看到「已有 2 次」时，终身 3 次是否只放行一笔。本次没有做这个并发。
- 方案草稿能否直接点方案 AI。种子有方案行；本次没有调用方案 AI。
- 生产或任何环境是否已经手工执行过这份 `0032`。本次没有连接生产 D1。补充方案第 5 节留过同一问。
- PR #171 安装条按钮的实际点击盒。上面只核对了 CSS 声明。
