# 独立方案：顶部 PWA 安装条、邀请码试用注册、老板新手引导

盲审。只对照 `origin/main` `cdd564166067db21ce8039743dfadf5742ad9862`（`feat(ui): 参照枫琴暖纸磨砂体系完成一级二级页面视觉对齐与财务结账概览 (#164) (#165)`）。未读 Gemini 的草稿、分支或 PR。本文只定方案，不改业务源码、`migrations/`、`.github/`。

前端一律走现有同源封装：机构壳 `fetch(base + "api/" + path, { credentials: "same-origin" })`（`src/tenant/app.js:271-279`），控制台 `fetch("/api/" + path)`（`src/console/app.js:23-28`）。不新增跨域地址，不把密钥、明文手机号或密码写入日志、审计详情或备份以外的调试输出。

## 0. 四块结论

1. **安装条只加在文档流最上方，不改现有顶栏和底栏几何。** 仓库已有双 manifest：根清单是平台品牌（`src/tenant/pwa/manifest.webmanifest`，由 `src/server/worker.js:1086-1091` 的 `servePwa` 原样下发），机构清单按 slug 白标名称和主题色（`worker.js:205-234`）。`<link rel="manifest">` 只在 `/app` 路由注入（`src/tenant/app.js:8107-8121`）。没有 `beforeinstallprompt`、没有安装条、没有微信判断。安装引导必须等机构壳出现后再做，否则 iOS「添加到主屏幕」会把根清单的 `start_url: /app/` 装进去，图标仍是「艺界星途」而不是机构名。微信内只给「用系统浏览器打开」，不渲染注册表单。关闭状态按设备写 `localStorage`，键带 slug；不要写服务器。
2. **邀请码是平台数据，开通是一条事务，额度是日上限加终身上限。** 今天没有公开注册。机构只能由控制台 `POST /api/tenants`（`worker.js:331-342` → `repo.js:7509-7554`）或 `POST /api/ops/tenants`（`identity.js:192-205` → `repo.js:7792-7815`）创建；主管要再调 `POST /api/tenants/:id/supervisors`（`worker.js:409-415`），密码是临时密码且 `must_change` 默认为 1（`migrations/0001_foundation.sql:29`，拦截在 `worker.js:575-579`）。公开码不能靠保密。防刷靠 Turnstile、IP 限流、手机号试用次数、以及和现有登录一样的单句错误。并发超发靠同一条 `db.batch` 里的条件 `UPDATE ... WHERE used_count < use_limit`，后继插入带 `changes()=1`（本仓已用这个写法，见 `repo.js:7586`）。AI 现有模型只有全日配额（默认快 80 / 深 50，`migrations/0022_content_and_ai.sql:7`）和可空的机构覆盖（`migrations/0019_identity_and_institutions.sql:42-45`），没有终身预算；试用必须两道都加，并写进现有 `mutation_guards`（`repo.js:2782` 一带），不能只在应用层先读后写。
3. **3–5 分钟路径不写课时、不写缴费。** 示例只落线索和内容草稿，并用登记表限制删除范围。引导进度放数据库，按主管用户同步；`localStorage` 只作本机缓存。跳过可重进。到期沿用现有「北京时间当日 23:59:59 之后拒绝」的读时检查（`src/server/tenant.js:29-31`、`src/server/auth.js:62-64`），另加每日任务把状态写成 `paused`，方便后台列表。不自动物理删除。
4. **GPT 做迁移、兑换事务、控制台和额度守卫；Gemini 做安装条、注册页、引导层和 E2E。** 新迁移编号是 `0032`。生产不要跑 `wrangler d1 migrations apply`。实现 PR 会改 `migrations/` 和鉴权，按 `AGENTS.md` 会被打上 `needs-claude`，不会自动合并。

## 1. 基线（已核对 / 没有的能力）

| 能力 | 现状 | 依据 |
| --- | --- | --- |
| 根 manifest | 名称「艺界星途教务中心」，`id`/`start_url`=`/app/`，`scope`=`/`，`display`=`standalone`，主题色 `#1b1528`，图标三个平台 PNG | `src/tenant/pwa/manifest.webmanifest:1-18`；构建复制 `scripts/build.mjs:144-153` |
| 机构 manifest | `name`/`short_name`/`theme_color` 来自品牌；`id`/`start_url`/`scope` 带 `/{slug}/`；图标仍是平台 PNG，不是机构 logo | `src/server/worker.js:205-234`；测试 `tests/pwa.test.mjs:69-130` |
| 停用机构的清单 | 未知或 `paused` 返回 404 | `tests/pwa.test.mjs:125-130`；解析时过期或停用直接当没找到，`src/server/tenant.js:29-31` |
| Service Worker | 不拦截 `/api/`、manifest、控制台、分享页 | `src/tenant/pwa/sw.js:135-144` |
| 壳层安全区 | `viewport-fit=cover`、`apple-mobile-web-app-capable`、apple-touch-icon 已在 HTML；standalone 时只给 `body.ui-root` 加顶部安全区 | `src/tenant/index.html:5-13`；`src/tenant/v2.css:5799-5801` |
| 顶栏 / 底栏 | 桌面 `.v-head` 吸顶、`min-height: 64px`、`z-index: 20`；≤760px 改为不吸顶。底栏默认 `display:none`，窄屏 `position:fixed; bottom:0; z-index:30`，内容区底部留 `104px + safe-area-inset-bottom` | `src/tenant/v2.css:119-129`、`332-344`、`297-298`、`400-416` |
| 壳 DOM | 员工壳是 `.v-frame` > `.v-head` + `.v-tabbar`（`aria-label="底部导航"`） | `src/tenant/app.js:535-554`、`859` |
| E2E 几何 | 桌面 1440×900，手机 390×844。手机用例拿 `.v-tabbar` 的盒子去卡按钮，并检查 `.v-head-tabs` 里当前页是否在可视范围内 | `playwright.config.mjs:29-31`；`tests/e2e/mobile-layout.spec.mjs:71-76`、`93-106` |
| 开通机构 | 控制台创建机构、品牌、模块（`school_db` 默认关）。不建学科包、不建 AI 覆盖、不建用户、不发会话 | `src/console/app.js:369-386`；`src/server/repo.js:7509-7554` |
| 机构管理保存 | `identityOpsSave` 能写学科、AI 日覆盖；新建时 `student_seat_limit` 写死 100000 | `src/server/repo.js:7799-7813` |
| 主管账号 | `createAccount` 生成临时密码并返回；同机构手机号冲突文案是「该手机号已开通账号」；`must_change` 默认 1，除改密等少数接口外全部 403 | `src/server/accounts.js:84-105`；`migrations/0001_foundation.sql:29`；`src/server/worker.js:575-579` |
| 登录限流 | 手机号 15 分钟窗口、IP 1 小时窗口；Turnstile 动作必须是 `login`；失败永远「手机号或密码不正确」。根登录固定做 5 次口令运算 | `src/server/auth.js:67-126`；`src/server/repo.js:7022-7039`；`src/server/identity.js:62-85` |
| 手机号存储 | 机构内 HMAC 唯一；跨机构索引是 `platform_phone_hmac`，只收在职管理角色，不明文 | `migrations/0001_foundation.sql:26-31`；`migrations/0019_identity_and_institutions.sql:15-18`、`47-58` |
| slug | 3–40 位，保留字含 `app` `login` `api` 等，**不含 `trial`**；别名保留 30 天 | `src/server/tenant.js:4-12`；`migrations/0001_foundation.sql:64-69`；`src/server/repo.js:7556-7564` |
| AI 配额 | 日计数 + 占用（hold）在同一条守卫里和「机构仍有效」一起判断 | `src/server/repo.js:2774`、`2780-2801` |
| 到期撤会话 | `0019` 把 `tenant_revoke` 收窄成只在 slug 变化时删会话。停用和到期靠读时拒绝，不靠触发器清会话 | `migrations/0019_identity_and_institutions.sql:2-3`；`src/server/auth.js:62-64` |
| 定时任务 | 每天 `0 19 * * *`（北京时间 03:00）只启动备份；每 5 分钟做 AI 清理和备份续跑 | `platform/scheduler.mjs:2-6`；`src/server/backup.js:250-260` |
| 新手引导 | 无首次登录向导。本机存储现有的是品牌缓存 `fq_brand:` + base、上次机构名、稍后提醒 | `src/tenant/app.js:1974-1990`；`src/tenant/yx.js:231-237` |
| 示例数据 | 有平台方案样例表 `plan_sample_templates`，没有「这家机构的演示范例」标记。线索表已有 `source` 文本列 | `migrations/0009_tools.sql:7`；`src/server/repo.js:2921` |
| 删除覆盖 | 带 `tenant_id` 的表必须出现在 `PURGE_TABLES`，否则删机构测试失败 | `tests/delete-capabilities.test.mjs:169-176`；清单 `src/server/purge-schema.js:2-10` |
| 备份登记 | 新表要进 `backupTables`，并列入 `identityBackupNames`，捕获 SQL 会按列自动生成 | `src/server/backup-model.js:17-18`；`src/server/repo.js:954-962` |

公开页面若放在 `/trial`，而 `trial` 又能通过 `validSlug`，则一旦有人把机构路径建成 `trial`，`resolveTenant` 会把 `/trial` 当成那家机构（`src/server/tenant.js:14-23`）。HTML 精确路由表在解析之前，但今天的表里没有 `/trial`（`src/server/worker.js:505-518`、`1100-1114`）。所以实现时要同时做两件事：把 `trial` 放进 `reserved`，并把 `/trial` 放进 `tenantHtmlRoutes`。

## 2. PWA 顶部安装条

### 2.1 判别矩阵

检测在浏览器里做，不新增接口。顺序固定：先看是不是已经以应用方式打开，再看是不是微信，最后才看能不能一键安装。

| 环境 | 检测（全部在当前页面） | 展示 |
| --- | --- | --- |
| 已安装 / standalone | `matchMedia("(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)").matches` 或 iOS `navigator.standalone === true` | 不渲染条。保留现有 `v2.css:5799-5801` 的顶部安全区，不要再加一层 |
| 微信、企业微信 | UA 含 `MicroMessenger`；企业微信用同一 UA 里的 `wxwork` | 只显示「用系统浏览器打开」和「复制链接」。不渲染注册表单，不调用 `beforeinstallprompt`，不写「添加到主屏幕」步骤。微信做不到安装本站 PWA，在里面注册还会把会话困在内置浏览器 |
| iPhone / iPad Safari，以及 iPadOS 桌面 UA | 非上两行；`/iPad|iPhone|iPod/.test(ua)`，或（`Macintosh` 且 `navigator.maxTouchPoints > 1`） | 只在**已经位于 `/{slug}/app` 且页面上有机构 manifest** 时显示分步条：分享 → 添加到主屏幕 → 添加。iOS 没有 `beforeinstallprompt`。不在 `/trial` 上引导安装 |
| Android Chrome / Edge | 非微信；监听到 `beforeinstallprompt` | 按钮「安装应用」，点击调用事件的 `prompt()`。用过一次就按浏览器规则不再出现。1.5 秒内没有事件，且 UA 是 Android Chrome（`Chrome` 且无 `Edg`）或 Edge Android（`EdgA` 或 Android 上的 `Edg`），改成文字：「菜单 → 安装应用或添加到主屏幕」 |
| 桌面 Chrome / Edge | 窗口宽 > 760 且收到 `beforeinstallprompt` | 同一条一键安装，高度仍是一行。没有事件就不显示，避免在桌面 Safari 上堆说明 |
| 其他内置浏览器（QQ、微博、抖音等） | 待确认。仓库里没有这些 UA 的分支 | 第一版不要猜 UA。没有 `beforeinstallprompt`、又不是 iOS Safari 时，用和微信相同的「复制链接，用系统浏览器打开」 |

复制的链接是当前地址，查询串里的 `code` 原样保留。

### 2.2 放哪里，才不碰顶栏、底栏和 E2E

- 条是 `body.ui-root` 的第一个子节点，在 `.v-frame` 之前，普通文档流，**不吸顶**。桌面 `.v-head` 已经 `position: sticky; top: 0`（`v2.css:119-122`）。若安装条也吸在 `top: 0`，滚动后会和顶栏叠在一起。不吸顶时，条只占首屏上方约 44px，滚走后顶栏行为与现在一致。
- 不改 `.v-head` 的 `min-height`、不改 `.v-tabbar` 的定位和 `z-index`、不改 `.content.v-content` 的底部 `104px + safe-area`。`mobile-layout.spec.mjs` 用底栏盒子卡住按钮（93-106 行），用顶栏分页的盒子判断当前项是否可见（71-76 行）。条在这两棵子树外面，这两次测量不用改选择器。
- 按钮文案不要用现有 E2E 的精确名字（例如「登录」「导入模板」「＋ 新建方案」「＋ 新增班型」）。根节点加 `data-pwa-banner`。关闭按钮的可访问名称用「关闭安装提示」。
- 分享页、`/s/`、`/share` 继续排除，和现有 SW 注册条件一致（`app.js:8108-8111`）。
- 浏览器模式下 `safe-area-inset-top` 通常是 0（浏览器自己画了顶栏）。条上可以写 `padding-top: env(safe-area-inset-top, 0px)`，在 Safari 标签页里是空操作，不会把现有首屏再往下顶一截。standalone 时条不存在，安全区仍只由 `v2.css:5800` 负责。

### 2.3 多租户 manifest 边界

- `/trial` 和根登录没有机构，不能链到 `/{slug}/manifest.webmanifest`。这里不要引导安装。根清单的 `start_url` 是 `/app/`（静态文件第 6 行），装完打开的是根入口，不是新机构。
- 进入 `/{slug}/app` 后，现有代码会插入 `href = base + "manifest.webmanifest"`（`app.js:8113-8121`）。安装条只在这个 link 存在时进入 iOS 分步或 Android 一键。机构清单的 `id` 已是 `/{slug}/app/`（`worker.js:217-219`），和根应用不会合成一个图标。
- 白标到名称和 `theme_color` 为止。图标仍用 `/assets/icon-192.png` 等平台文件（`worker.js:224-228`）。品牌 logo 是 data URL（`worker.js:134-166` 的 `imageValue`），manifest 图标需要可拉取的 URL，不要把 data URL 塞进 `icons`。机构专属图标本次不做。
- SW 已经跳过 manifest（`sw.js:138`），清单保持 `no-cache`（测试 `tests/pwa.test.mjs:35`、`97`）。安装条不要改 SW 缓存名单。
- 停用或过期机构的清单今天就是 404。条在拿不到 manifest link 时不显示安装步骤。

### 2.4 关闭和「已安装」记在哪

- 记在这台设备的 `localStorage`，键 `yjxt_pwa_dismiss:` +（当前 slug，根页面用 `root`）。同一主机上多家机构共用 origin，必须带 slug，和 `fq_brand:` + base 的分法一样（`app.js:1978`）。
- 值是 `{ "at": <毫秒> }`。关闭后 14 天内不再出现；过期再出现。不写 Cookie（会话 Cookie 是 HttpOnly 的 `channel_session`，`auth.js:28-37`），不同步到服务器。清站点数据会再看到，这是预期。
- 「已安装」不能从普通标签页可靠读出，尤其是 iOS。不要做服务端已安装标记，也不要调用未在本仓验证过的 `getInstalledRelatedApps` 作为第一版条件。当前页面已经是 standalone / fullscreen / minimal-ui 时不显示，这就够了。

## 3. 邀请码试用

### 3.1 为什么不能复用现有开通接口

现有两条开通都在控制台主机上，并且要先过管理员会话；`/api/ops/` 还要求平台 owner，Access 开启时还要过 Cloudflare Access（`identity.js:179-182`，`worker.js:1061-1063`）。`createAccount` 的冲突文案会告诉调用方这个手机号已经有账号（`accounts.js:86`），不能拿到公开接口上。`createUser` 不接收 `must_change`，插入后默认要改密（`repo.js:6584-6615` 的列清单里没有把 `must_change` 写成 0）。演讲现场要填自己的密码并直接进 `/{slug}/app/`，所以兑换是一条新事务，不套 `createAccount`。

会话用机构路径 Cookie：`channel_session`，`Path=/{slug}/`（`auth.js:36-37`）。不要发根登录的 `__Host-yx_session`（`identity.js:13`）。根 Cookie 的壳是 `/app/`，和机构 manifest 的 `start_url` 不是同一个应用。兑换响应 `Set-Cookie` 之后，页面 `location.assign("/" + slug + "/app/")`。

密码走 `validatePassword`（`src/server/crypto.js:126-138`）：8–64 位、含字母和数字、拒绝弱密码和手机号里连续 4 位以上的片段。`must_change=0`。响应里不回传密码。

### 3.2 表（新迁移 `migrations/0032_trial_invites.sql`）

当前 `migrations/` 最大编号是 `0031_todo_snoozes.sql`。只新增 `0032`。禁止改 `0001`–`0031`，包括 `deployment/final/` 里的历史副本。

生产应用见 §3.7。下面是设计，不是已执行的 SQL。

`invite_codes`（平台表，无 `tenant_id`）：

- `id` 文本主键（`ivc_` 前缀，沿用 `randomId`）。
- `code` 大写存储，`UNIQUE COLLATE NOCASE`。字符集 `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`，固定 8 位，避开 0/O/1/I。明文保存，因为后台要反复显示给 PPT 二维码；它不是口令。
- `trial_months` 整数，`CHECK` 1–3。
- `use_limit` 整数，`CHECK` 1–5000。不允许 NULL。公开大屏码不能做「无上限」。
- `used_count` 整数，默认 0，`CHECK(used_count >= 0)`。不要加 `used_count <= use_limit`：后台把上限调到已用次数以下时，只是停止新开通，不能让 `UPDATE` 因为约束失败。
- `code_expires_at` 文本日期 `YYYY-MM-DD`，非空。兑换按北京时间当日结束判断，和机构 `expires_at` 同一口径（`tenant.js:30`）。创建时不得超过「今天 + 366 天」。
- `enabled` 0/1，默认 1。
- `note` 活动备注，默认空串，`length <= 200`。
- `fast_budget` / `deep_budget` / `fast_daily` / `deep_daily`：默认 20 / 4 / 8 / 2。硬顶 30 / 6 / 8 / 2，`CHECK` 住。日上限再高也只是把终身预算提前烧完；硬顶防止后台误填成全局默认的 80/50。
- `staff_seat_limit` 默认 3（1–20），`student_seat_limit` 默认 30（0–200）。不要走 `identityOpsSave` 里写死的 100000（`repo.js:7799`）。
- `version` 与 `created_at/by`、`updated_at/by`。

`invite_redemptions`（有 `tenant_id`，一家机构一行）：

- `tenant_id` `UNIQUE`，引用 `tenants(id)`。
- `code_id` 引用 `invite_codes(id)`。
- `phone_hmac_platform`：用现有 `platformPhoneIndex`，不要用带 `tenant_id` 的 `phoneIndex`（机构还不存在，而且那个 HMAC 不能跨机构计数）。
- `phone_last4`、`idem_key` 的 SHA-256（`UNIQUE`）、`created_at`、`ip`（与 `auth_log` 一样只作审计）。
- 索引 `(phone_hmac_platform, created_at)`、`(code_id, created_at)`。
- 不存明文手机号、密码、Turnstile token。

`trial_profiles`（一家试用机构一行，正式机构没有这行）：

- `tenant_id` 主键。
- `code_id`、四项额度里的终身预算快照、`fast_used`/`deep_used` 默认 0、开通时复制的 `expires_at`、`created_at`。
- 日限额仍写现有 `tenant_ai_overrides`（`id='limits'`），这样 `aiConfig` 的 `COALESCE(o.fast_daily_limit, s.fast_daily_limit)`（`repo.js:2774`）不用改语义。终身计数只在新表。

`trial_onboarding`：`(tenant_id, user_id)` 主键，外键到 `users`。`step` 取 `brand|enrol|material|ai|done`，`skipped`，`completed_at`，`version`，`updated_at`。

`trial_demo_refs`：`(tenant_id, entity, entity_id)` 主键。`entity` 只允许 `leads` 和 `content_items`。

### 3.3 接口契约

控制台（仅平台 owner，走现有 `identityOps`，在 `identity.js:185` 的 `/api/ops/tenants` 404 之前匹配；Access 开启时仍先 `requireAccess`）：

| 方法与路径 | 作用 |
| --- | --- |
| `GET /api/ops/trial-invites?offset=` | 码列表：码、月数、上限、已用、码到期日、启停、备注、四项额度。不含手机号 |
| `POST /api/ops/trial-invites` | 生成。不接受客户端传入的 `code`，服务器掷骰。返回 `{ id, code, url }`。`url` 是 `https://{TENANT_HOST}/trial?code=` |
| `PATCH /api/ops/trial-invites/:id` | 改月数、上限、码到期日、启停、备注、额度（仍受硬顶）、席位、`version`。冲突 409，带最新对象，和机构管理的版本冲突一样 |
| `GET /api/ops/trial-invites/:id/tenants?offset=` | 已开通机构：`id`、`name`、`slug`、`status`、`expires_at`、开通时间、手机尾号四位。不要电话全文 |

停用码只阻止新兑换，不暂停已经开通的机构。后台若要停用某家，走现有 `POST /api/ops/tenants/:id/suspend`（`identity.js:207-220`）。本次不加「一键停用该码下全部机构」。

机构主机上的公开接口（`TENANT_HOST`，在 `identityRoot` 里、`identity.js:46` 那条 `/api/public/` 硬 404 之前单独列出。不要放在 `/api/public/` 下面，那条前缀今天会被直接 404）：

`GET /api/trial/preview?code=`

- 可用：`{ "ok": true, "trial_months": 1, "subjects": [ { "key", "name" } ] }`。学科四键来自 `subjectPacks`：`music_interest`（`src/server/subject-packs.js:89`）、`music_exam`（118）、`art_interest`（139）、`art_exam`（170）。只回名称和月数。
- 不可用：`{ "ok": false }`。不要区分码不存在、停用、过期、用尽。不要回剩余次数、备注、已开通机构。

`POST /api/trial/redeem`

请求 JSON：`code`、`org_name`（机构名称，1–100）、`name`（主管姓名，1–50）、`phone`、`password`、`subject`（上面四个键之一）、`theme_color`（`#` + 6 位十六进制，缺省 `#6A35B8`，与 `identity.js:241` 的缺省一致）、`turnstile`、`idem_key`（16–64 位 URL 安全字符）。没有 `slug` 字段；若客户端多传 `slug`，忽略。

成功 201：`{ "slug", "api_base": "/{slug}/api", "next": "/{slug}/app/" }`，加上 `Set-Cookie`。主管角色 `["supervisor"]`，写入 `platform_phone_hmac`，这样以后根登录仍能找到这家机构（索引触发器要求管理角色，`0019:47-51`）。

错误：

- 字段不合法（姓名、密码规则、学科键、颜色、idem 格式）：422，`validation_failed`，指出字段。这不暴露「码是否存在」或「手机号是否已注册」。
- Turnstile 未通过：400，文案「请完成人机验证」。动作必须是 `trial`，不能复用登录的 `action === "login"` 判断（`auth.js:101`、`identity.js:76`）。
- `TURNSTILE_MODE=off`（`src/server/core.js:102-106`）：测试夹具需要能跑。此时不拒绝服务，但 IP 窗口收紧到每小时 3 次，并且每部手机终身只能成功 1 次。`on` 时用 §3.4 的正常限额。
- 码不可用、用尽、手机号超过试用次数、IP 被限：同一个 429，`code: "trial_unavailable"`，文案「暂时无法开通，请核对邀请码或稍后再试」。响应体不要带内部原因。
- 同一 `idem_key` 且手机 HMAC 相同的重放：不再增加 `used_count`，再发一张新的会话 Cookie，返回原来的 `slug`。同一 `idem_key` 换了手机号：429，仍然用上面那句，不返回 409 冲突细节。

学科初始化复用 `identityOpsSave` 在 `repo.js:7805-7813` 里对 `data.subjects` 调用的那套（含后面的 `subjectOps`），只传用户选的一个键。模块集合与 `createTenant` 相同：全部打开，`school_db` 关闭（`repo.js:7540-7550`）。机构 `type` 只用现有控制台枚举（`worker.js:124-126`）：`music_interest`→音乐培训，`music_exam`→音乐艺考，`art_exam`→美术艺考，`art_interest`→其他。枚举里没有「美术兴趣」，兴趣美术靠学科包区分，避免以后控制台 `tenantData` 把类型打回去。

`expires_at` 按北京时间日历月加上 `trial_months`，处理月底溢出（1 月 31 日加一个月落到 2 月最后一天）。码上的月数在兑换时复制进机构和 `trial_profiles`；之后改码不影响已开通的机构。

slug 由服务器生成：`s` 加 8 位小写字母数字，过 `validSlug` 和 `slugTaken`（含 30 天别名）。冲突则整批失败、`used_count` 不增加，客户端用新的 `idem_key` 再试。不要用控制台那种拼音加四位随机（`console/app.js:318-335`），公开机构名会变成可猜的路径。

页面路由：`/trial` 加入 `tenantHtmlRoutes`，并用现有 `tenant.html` 壳（`worker.js:1107-1114` 的替换方式）。`src/tenant/app.js` 在登录页分支旁边识别 `/trial`。微信里这个页面只有打开浏览器的说明。

引导进度（要登录，机构路径下的 `/api/trial/onboarding`）：

- `GET` 返回 `{ step, skipped, completed_at, version }`。没有行则视为 `brand`。
- `PATCH` 带 `version`，把 `step` 推进或标 `done`。版本不符 409。
- `POST /api/trial/demo` 幂等创建 §4 的示例线索和草稿，只创建还没有的实体，返回 id。
- `POST /api/trial/demo/clear` 只删除登记表里、且线索 `source` 仍为 `trial_demo`、内容 `doc_json` 仍带 `trial_demo: true` 的行。用户已经把线索来源改掉的，只从登记表摘掉，不删除业务行。

### 3.4 红队控制

公开码会出现在投影和照片上，保密不是控制手段。

| 风险 | 控制 |
| --- | --- |
| 大屏码被脚本刷机构 | Turnstile 动作 `trial`；IP 写入现有 `security_limits`（`repo.js:7041-7062`），键 `trial-ip:` + 连接看到的 IP，窗口 1 小时、阈值 8、锁定 1 小时。`off` 时阈值 3。不信任请求体里的 IP |
| 一人多开薅额度 | 同一 `phone_hmac_platform`：30 天内最多成功 1 次，终身最多 2 次（只数 `invite_redemptions`，不查 `platform_phone_index`）。查索引会变成「这个手机号是不是某家机构的员工」。`off` 时终身 1 次 |
| 手机号枚举 | 公开接口不返回「该手机号已开通账号」。不可用、超限、重放冲突都是同一句 429。字段格式错误才 422。码预览只有 `ok: true/false`。日志沿用根登录写法：平台日志不写手机号（`identity.js:83`），`auth_log` 只留尾号四位 |
| 并发超发 | 一个 `db.batch`：先 `UPDATE invite_codes SET used_count=used_count+1, version=version+1 WHERE id=? AND enabled=1 AND used_count < use_limit AND code_expires_at 仍有效 AND 不存在相同 idem`；随后机构、品牌、模块、学科、AI 覆盖、`trial_profiles`、用户、`must_change=0`、赎回行都 `WHERE changes()=1`。这和 `repo.js:7586`、`7619` 的写法相同。两路同时抢最后一个名额，只有一路 `changes()=1`。批失败则计数不增加。本仓把 `db.batch` 当作一单提交；实现时要用测试证明抢最后一个名额只会成功一次。若运行时 `changes()` 跨语句不可靠，整单必须改成一条能原子失败的守卫，不能退回「先 SELECT 再 INSERT」 |
| slug 抢注与命名 | 客户端 slug 无效。保留字继续由 `validSlug` 拒绝。生成串避开保留字。`trial` 本身加入保留字，防止公开路由被机构路径占用（§1） |
| 额度 | 日覆盖写入 `tenant_ai_overrides`。终身预算在 `trial_profiles`。预留和结算的守卫（`repo.js:2782` 与 `2800-2801`）增加：没有 `trial_profiles` 的正式机构不受影响；有这行时，`used + 未过期 hold < budget` 才允许，结算时日计数和终身计数同一批加一。失败释放 hold，不加终身计数（现有 `aiFailure` 会释放 hold，`repo.js:2807`）。不要在 Worker 里先读 `used` 再决定调用模型 |
| 到期 | 读时已经拒绝过期机构的页面、清单和 AI（`tenant.js:29-31`、`auth.js:62-64`、AI 守卫里的 `expires_at` 条件）。`0019` 不再因 `expires_at` 更新而删会话，所以不能依赖触发器。每天北京时间 03:00 的现有 cron（`backup.js:250-252` 在 `0 19 * * *` 时）额外跑一段「把 `trial_profiles.expires_at` 已过且机构仍为 `active` 的行改成 `paused`」。这段放在 `startBackup` 之前、自己的 try 里，失败不挡住备份，备份失败也不漏掉下一分钟的 5 分钟任务。`disabled_reason` 写「试用到期」（列在 `migrations/0015_delete_capabilities.sql:3`，租户上是自由文本）。写 `platform_audit`，`detail` 只有码 id 和机构 id。状态变 `paused` 后，`0019:61-67` 的索引触发器会把该机构管理手机号移出 `platform_phone_index` |
| 审计 | 生成、修改、兑换、到期暂停写 `platform_audit`。兑换的 `detail` 是码 id、机构 id、尾号四位，不含手机号和密码。`platform_audit` 已是只追加（`0001:59-60`） |
| 席位 | 主管占管理席。触发器 `0019:95-102` 会在超过 `staff_seat_limit` 时 `RAISE staff_seat_limit`。试用默认 3，够主管再加两人，不够把现场观众都建成员工 |

清除示例和到期暂停都不是物理删除。机构数据仍要主人用现有删除作业清理。新表必须能被那次作业删干净，否则 `tests/delete-capabilities.test.mjs:175` 会看到残留行。`platform_audit` 今天期望删完后该机构只剩 1 条回执（同文件 175 行）。试用开通写的审计带 `tenant_id`，要落在现有 purge 对 `platform_audit` 的删除范围里（表已在 `purge-schema.js:77`），不要另建一张删不掉的审计表。

### 3.5 备份与清理登记

带 `tenant_id` 的四张表（`invite_redemptions`、`trial_profiles`、`trial_onboarding`、`trial_demo_refs`）要：

1. 写入 `src/server/backup-model.js` 的 `backupTables`（`tenant: true`，主键和全部列）。
2. 追加到 `src/server/repo.js:954` 的 `identityBackupNames`，捕获语句会按 958–962 行自动生成。
3. 按子表在前的顺序放进 `src/server/purge-schema.js` 的 `PURGE_TABLES`，位于 `tenants` 之前。赎回行删除后 **不要** 把 `invite_codes.used_count` 减回去，名额已经用过。

`invite_codes` 无 `tenant_id`，`delete-capabilities` 的循环会跳过它（171–172 行）。它仍要进 `backupTables`（`tenant: false`，主键 `id`）和 `identityBackupNames`，否则全量快照缺码。不要把码的备注写成密钥。

不新增自动清空试用机构的任务。到期只暂停。

### 3.6 和正式账本的边界

兑换本身会创建真正的 `tenants`、`users`、品牌、模块、学科和 AI 覆盖。这些是试用机构的正式主数据，不是演示范例。演示范例只追加在线索和内容草稿上，见 §4。不创建学员、课时包、缴费、课次、工资。

### 3.7 生产迁移

- 文件只能是 `migrations/0032_trial_invites.sql`。不修改已发布的 `0001`–`0029`，也不改已经在树上的 `0030`、`0031`。
- 不要对生产执行 `wrangler d1 migrations apply`。那会按目录重放历史。本仓的应用器是 `.github/workflows/deploy.yml:67-68` 的 `node scripts/d1-migrate.mjs`：先对台账和结构，写前取 Time Travel 书签（`deployment/d1-auto-migration.md:12-25`）。
- 本次文档 PR 不带迁移，不会部署。以后的实现 PR 改 `migrations/` 和登录相关服务器文件，会被自动标 `needs-claude`，不能自动合并。
- 生产库现在登记到哪一号，本次没有连接生产 D1，**待确认**。台账未确认前，不要假设合并后 CI 只会安全地执行 `0032`。
- 开发只用本地夹具。新测试挂在现有迁移测试旁边，不把演示 SQL 写进 `migrations/`（`deployment/d1-auto-migration.md:36` 已有这条禁令）。

## 4. 老板新手引导

演讲现场目标是 3–5 分钟，四步，每步一个动作。注册页已经收了机构名、学科和主题色，进系统后第一步只是确认，不是再填一张长表。

| 步 | 老板做什么 | 写入 | 不写入 |
| --- | --- | --- | --- |
| `brand` | 看机构名、学科名、色块，可改一次名称和主题色（现有品牌接口，不新开一套） | `tenant_branding`、`trial_onboarding.step` | — |
| `enrol` | 打开一条已经备好的线索，把阶段从 `new` 改成 `contacted` | `leads` 一行：姓名「体验学员（示例）」，`source='trial_demo'`，`phone_last4=''`，不写电话密文 | 不建 `students`，不建课时包，不建缴费 |
| `material` | 打开一张草稿海报，看到机构名已经印在上面 | `content_items` 一行，`status='draft'`，`doc_json` 含 `trial_demo: true`，`subject` 为所选学科包 | 不标 `published`，不发分享链接 |
| `ai` | 点一次「用 AI 写这张海报」或在额度不够时改点「先用这段示例文案」 | 一次 AI 调用，走现有额度；失败时插入本地示例句，不循环重试 | 不批量、不深模型循环 |
| `done` | 今天页收起引导 | `completed_at` | — |

示例行的 id 同时写入 `trial_demo_refs`。清除按钮调用 §3.3 的 clear。线索若已被改成别的 `source`，视为老板把它收成了真实客户，清除时保留该行。

`plan_sample_templates` 是平台样例（`repo.js:2921`），不是机构账。引导不要为了「看方案」去 `POST /api/plans`。现有 UI 是否一点「新建方案」就会落库，本次没有把整条前端点击链走完，**待确认**。第一版物料步只用内容草稿，不把课程方案算进黄金路径。

进度以 `trial_onboarding` 为准，所以手机浏览器和之后装上的 PWA（`start_url` 为 `/{slug}/app/`）看到同一步。`localStorage` 可以记 `yjxt_onboarding:` + slug 作首屏占位，`GET` 返回后以服务器为准。跳过：`PATCH` 把 `skipped` 置 1 并进入下一步。今天页在 `step !== 'done'` 时放一枚「继续体验」；点了回到当前步。两个设备同时 `PATCH` 用 `version`，409 就重新 `GET`。

引导层是 `.v-content` 里的一块，不是改 `.v-head` / `.v-tabbar` 结构的新导航。手机上不要用会挡住底栏五个标签的全屏罩层；底栏标签是「今天 / 课表 / 学员 / 待办 / 更多」（`app.js:858` 的注释）。窄屏内容区已经为底栏留了空（`v2.css:400-401`）。

直接登录后若 `must_change` 被默认成 1，现有壳会停在「请先修改初始密码」（E2E 已锁定这句，`tests/e2e/authentication.spec.mjs:70`）。试用事务必须写成 0，否则黄金路径被改密页吃掉。

## 5. 分工与验收

GPT（后端、控制台、迁移）。改 `migrations/`、`src/server/` 鉴权路径和 `src/console/`。预计被标 `needs-claude`。

- `0032` 五张表；`backup-model.js`、`identityBackupNames`、`PURGE_TABLES`。
- `reserved` 增加 `trial`；`/trial` 进入 HTML 路由；`identityRoot` 放行两个公开试用接口；`identityOps` 放行四个后台接口。
- 兑换批、幂等、slug 重试、`must_change=0`、学科导入复用、AI 守卫加终身预算。
- 控制台一页：生成、二维码所用 URL、启停、备注、已开通机构。备注用现有 `el()` 的 `textContent`（`src/console/app.js:4-8`），不要 `innerHTML`。
- 每天 19:00 UTC 的定时入口里、备份之前，暂停到期试用机构。
- 测试放 `tests/`，不跳过、不删现有用例。`delete-capabilities` 与备份模型测试要能看见新表。

Gemini（机构前端和 E2E）。只调用 §3.3 的同源路径。

- `data-pwa-banner`：矩阵、14 天关闭、微信页不渲染表单。
- `/trial` 注册页：查询串预填码、`GET preview`、`POST redeem`、成功后跳到 `next`。
- 四步引导和「继续体验」「清除示例」。
- E2E：桌面与 390×844 各一条。安装条不改变 `mobile-layout.spec.mjs` 里底栏与顶栏分页的测量；按钮名称不与「登录」等现有精确名冲突。另加一条：微信 UA 下 `/trial` 没有密码框；standalone 媒体下没有安装条（Playwright 可用 `javaScriptEnabled` 的 init script 模拟 `matchMedia` / `navigator.standalone`，模拟不到的标待确认，不要假绿）。

验收清单（实现 PR 上，不是本文）：

1. 非 standalone 的机构 `/app`：Android 事件路径能调用 `prompt`；iOS 显示三步且没有安装 API 调用；微信只有复制链接。
2. `/trial` 在微信 UA 下没有表单；系统浏览器里码预览不返回剩余次数。
3. 两个并发兑换在 `use_limit` 只剩 1 时只有一个 201，`used_count` 增加 1。
4. 同一 `idem_key` 重放不增加 `used_count`，仍能进入同一 `slug`。
5. 错误码：坏码、用尽、手机号超限，响应 JSON 的 `code` 和 `error` 相同。
6. 请求体里的 `slug` 被忽略；`trial` 不能注册成机构路径。
7. 新机构 `student_seat_limit` 不是 100000；AI 日覆盖和终身预算是码上的快照；第 `budget+1` 次调用在守卫处失败，且不增加 `used`。
8. `expires_at` 当天 23:59:59+08 之前可以登录，之后 `tenant_expired`，manifest 404；日任务把 `status` 改成 `paused` 并留下不含手机号的审计。
9. 走完引导后，`credit` 相关表、`lessons`、`students` 行数为 0；`leads` 与 `content_items` 各有一条示例。清除后这两条软删或硬删（跟随现有删除语义），其它表不动。来源被改过的线索清除后仍在。
10. 第二台浏览器用同一主管登录，`GET /api/trial/onboarding` 的 `step` 与第一台相同。
11. `npm run build && npm test` 通过。删机构测试和 PWA 清单测试保持原断言（根清单 `start_url` 仍是 `/app/`，机构清单仍带 slug，停用仍 404）。
12. 生产迁移按 §3.7，不跑 `migrations apply`。

## 6. 待确认

- 生产 D1 台账是否已经包含 `0030` 和 `0031`。未查生产库。
- `db.batch` 里后一条语句的 `changes()` 在目标 D1 上是否仍指向前一条 `UPDATE`。本仓已这样写；试用事务要用并发测试再证明一次。
- QQ、微博、抖音内置浏览器的 UA 与安装行为。第一版不单独分支。
- `getInstalledRelatedApps` 能否用来隐藏 Android 安装条。第一版不用。
- 课程方案编辑器是否在打开时就 `POST /api/plans`。黄金路径因此先不包含方案。
- 美术兴趣没有独立的机构 `type` 枚举值。方案把它记为「其他」，学科包用 `art_interest`。
- Playwright 对 `display-mode: standalone` 和 `navigator.standalone` 的模拟程度。模拟不了的步骤不要写成必过断言。
- 控制台是否已有二维码绘制依赖。没有的话，后台只展示 URL，由人贴进 PPT 生成二维码，不为本项加 npm 依赖。
