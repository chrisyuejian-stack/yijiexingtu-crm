# GPT 实现简报：邀请码、/trial、手机与 iPad 老板引导

给 GPT 写前端用。只覆盖未开工的 Issue #172。后端以未合并的 PR #173（`gpt/169-trial-invite-onboarding`，head `08556dcee05aabef72a212cc5c80489ea846da07`）为准，不按 Issue 正文想象字段。本文不改业务源码。

已读并对照：#172 正文、#166 评论 7589514361、已合并的 `docs/audit/pwa-invite-onboarding-grok-plan.md` 与 `docs/audit/pwa-invite-onboarding-grok-plan-supplement.md`、#169 正文（2026-12-10 15:58 UTC 开出，晚于补充稿所依据的 14:36 UTC 评论）、#173 的 `src/server/trial.js`、`migrations/0032_trial_invites.sql`、`tests/trial-invites-169.test.mjs`，以及 main 上已合并的 PWA 条（`ChannelPwa`，`src/tenant/app.js`）。未读 Gemini 草稿。

分工：GPT 写 `src/console/`、`src/tenant/`、`tests/e2e/`。不要改 `migrations/`、`.github/`、`deploy/`、`platform/`、`package.json`、`build.mjs`、`scripts/frontend-bundle.mjs`、`src/server/`。新逻辑放进已经打进包的文件，避免为了挂脚本去改打包清单。

前端只用同源相对路径。控制台沿用 `src/console/app.js` 的 `api(path)`（`fetch("/api/" + path)`）。机构页沿用 `src/tenant/app.js` 的 `api()`（`fetch(base + "api/" + path, { credentials: "same-origin" })`）。`/trial` 由 `worker.js` 的 `tenantHtmlRoutes` 用 `__BASE__: "/"` 下发，所以这里的 `base` 是 `/`，预览和兑换打到 `/api/trial/...`。

## 1. 和 #172 不一致、按老板约束改的地方

老板三条在 #166 评论 7589514361：默认 1 名体验学员 + 1 节示例课，一键安全清空，零录入就能点方案 AI 和成长报告 AI；一码多号、同码同号一次，会场共享 Wi-Fi 不能被低阈值误杀；手机和 iPad 优先。补充稿把布局写成 390×844、834×1194、1194×834，1440 只回归；引导卡留在 `.v-content` 里，不盖底栏；触控 ≥44px；输入 16px。

| # | #172 写的 | 本简报让 GPT 实现的 | 原因 |
| --- | --- | --- | --- |
| 1 | `enrol` 是示例线索和挂在线索上的方案；`material` 是示例海报和 AI 写文案 | 步的键仍是接口里的 `brand` / `enrol` / `material` / `done`。画面按 `demo_ids` 的键切换，见 §3。老板要的学员+课+草稿方案+草稿成长报告，当前响应给不出 | 老板约束和 #172 冲突。#169/#173 实现的是线索稿，见 §2，不能当成已经被补充稿推翻 |
| 2 | 微信首屏引导之外，底部还有「仍在微信内继续注册」 | 微信和企业微信不渲染表单、密码、人机验证、安装步骤。只有「用系统浏览器打开」和「复制注册链接」 | 补充稿 §3.2 与已合并方案 §2.1。内置浏览器里的会话和 PWA 都不可用 |
| 3 | 手机：贴在 `.v-tabbar` 正上方的 48px 胶囊 + 圆角 Bottom Sheet。iPad/桌面：顶上横向进度卡 | 胶囊和步骤正文都是 `.v-content` 里的普通流，不 `position: fixed`，不用 `UI.overlay`。手机胶囊 `min-height: 48px`。iPad 与 1440 用同一张横向进度卡，放在内容列顶部 | 补充稿要求卡片不盖「今天 / 课表 / 学员 / 待办 / 更多」。底栏是 `position: fixed; z-index: 30`（`src/tenant/v2.css` 约 403–416 行）。固定层和 Bottom Sheet 会挡住它 |
| 4 | E2E 只写桌面和 390×844 | 新用例覆盖 390×844、834×1194、1194×834。1440×900 只确认引导和安装条不改变现有顶栏、底栏测量。不改 `tests/e2e/mobile-layout.spec.mjs` 的选择器，也不改 `playwright.config.mjs` 的项目表 | 补充稿的宽度优先级。现有项目只有 desktop 1440 和 mobile 390；iPad 用用例里的 `page.setViewportSize`，避免把全部旧用例再跑两遍 |

其余 #172 交付仍做：控制台邀请码页、离线二维码、`/trial`、四步、跳过、今天页重进、`GET/PATCH /api/trial/onboarding`、清空、`ChannelPwa.openGuide()`。

## 2. 待确认：示例数据用哪一种

#169 在补充稿之后开出，正文写明依据「合并定稿」并且「绝不写 `students` / `lessons`」。#173 已按这个做完。补充稿不能自动覆盖 #169。主人或 Claude 确认之前，前端两套都要能画，用响应里实际有的键决定，不要在界面上写「等待确认」。

### 2.1 #173 现在实际种下的（线索稿）

兑换事务在 `trialDemoOps` 里插入，并写入 `trial_demo_refs`：

- `leads`：姓名「体验学员（示例）」，`source='trial_demo'`，`stage='new'`。没有电话密文。
- `plans`：标题「体验学习方案（示例）」，`source_lead_id` 指向该线索，`student_id` 为空，草稿，`version` 从 1 起。
- `content_items`：标题「招生体验文案（示例）」，`type='moments'`，`status='draft'`，`doc_json.trial_demo=true`。

测试断言这三行之外，`students`、`packages`、`package_transactions`、`lessons`、`student_payments`、`teacher_payments` 为 0。没有成长报告，没有课次。`demo_ids` 因此只有 `leads`、`plans`、`content_items`。

这套数据打不开「零录入的学员课次」，也打不开成长报告 AI。成长报告 AI 要已有报告行和学员（`src/server/growth-ai.js` 按 `report_id` 取报告）。方案助手可以打开这条线索方案（`GET /api/plans/:id` 在测试里已通过），但它不是学员方案。

### 2.2 若主人确认老板约束，后端要补的字段

仍由 GPT 改后端，并且因为动迁移和开通事务，该 PR 标 `needs-claude`。前端不自己插这些行。

`trial_demo_refs.entity` 今天的 `CHECK` 只允许 `leads`、`plans`、`content_items`。要放宽。#173 尚未进 main；若合并前改，改 `0032` 里这一行 `CHECK`。若 `0032` 已经在某个库执行过，另起 `0033`，不改 `0001`–`0031`。生产不要跑 `wrangler d1 migrations apply`。

`demo_ids` 仍是「实体名 → 一个 id」（`Object.fromEntries`，同名实体只留最后一条）。确认之后至少要有这些键：

| 键 | 行 | 前端用来做什么 |
| --- | --- | --- |
| `students` | 1 名。姓名「体验学员（示例）」，昵称「体验同学」，无电话，`status=active`。不建学员登录 | 今天步跳 `#students` |
| `lessons` | 1 节。`status=planned`，参与人 `attendance=planned`、`deducted=0`、`package_id` 空。课程类型名「体验课（示例）」 | 跳 `#schedule-week` |
| `plans` | 1 份草稿，`student_id` 等于上面的学员，不发分享链接 | 跳 `#yx-plans`。标题仍用「体验学习方案（示例）」 |
| `growth_reports` | 1 份 `draft`。批次里只有该学员。不写 `growth_notifications` | 跳 `#yx-reports` |

课次外键还需要老师、课程分类、课程类型、课次参与人；成长报告通常还要批次。这些可以进 `trial_demo_refs`（`teachers`、`course_categories`、`course_types`、`lesson_participants`、`growth_batches`），供清空判断，前端不给它们单独按钮。仍然禁止课时包、缴费、课酬和任何 `credit_` 表。

清空要改成补充稿 §1.3 的条件（未改名、未点名、未扣课、方案仍是草稿且无分享链、报告仍是草稿）。响应在现有 `{ demo_ids: {}, has_demo: false }` 之外可以加 `kept: [{ entity, entity_id }]`。没加之前，前端用 §6 的笼统文案，不声称「已经全部删除」。

线索和朋友圈草稿可以继续种着。它们不是老板路径的主体。`material` 在学员键齐了之后不再把海报当成必经步骤。

### 2.3 另一处也不要当成已经按补充稿改完

#173 的会场限流和补充稿不同，前端改不了，也不要在界面上区分：

- 有效码：`trial-ok-ip:<ip>`，1 小时 201 次则锁 1 小时，返回和坏码相同的 429。测试证明同 IP 100 人可以通过。超过约 200 人的一场仍会被这把锁挡住。
- 同一手机号跨全部邀请码最多成功 3 次（`COUNT(phone_hmac_platform) < 3`）。老板要的是只限制「同一码 + 同一号」一次，不同码互不影响。
- 无效或失败：`trial-fail-ip:<ip>`，15 分钟 10 次、锁 30 分钟。只加在 `redeem` 的 4xx/429 上。`preview` 不加。锁住之后，这个 IP 连正确的码也会 429。

改这两套桶会动公开开通路径，标 `needs-claude`。确认之前保持 #173 的行为。前端对所有 `429` + `trial_unavailable` 用同一句文案。

## 3. 四步怎么画

只在主管、且 `GET` 返回 `is_trial: true` 时挂卡。`is_trial: false` 或 403（教务等角色测试里是 403）什么都不画。财务今天页走 `oldHome`，不挂。

挂载点是 `src/tenant/v2today.js` 的 `todayV`。这个函数在 `c.replaceChildren()` 之后重画今天页，并在末尾 `c.append(grid)`。卡片在这次 `append` 之后 `c.prepend`。`reload()` 会重进 `todayV`，所以每次重画都要再 prepend 一次，不要插在 `replaceChildren` 之前。不要改 `src/tenant/app.js` 里那个已被 `v2today.js` 覆盖的 `home()`。

`demo_ids` 判断：

- 四个键 `students`、`lessons`、`plans`、`growth_reports` 都是非空字符串：学员稿。
- 否则若 `leads`、`plans`、`content_items` 都是非空字符串：线索稿。这是 #173 合并后的默认。
- 否则：不自动 `POST /api/trial/demo`。该步显示「示例还没准备好」和按钮「重新准备示例」（`POST` 体 `{}`）。成功后重新 `GET`。409 且文案是「示例正在创建，请重试」时，按钮恢复可点，不要循环打。

仓库没有按 id 打开一条方案、一节课或一名学员的 hash。下面的按钮只设置已经存在的 hash，不新增路由，也不直接调 AI。试用机构里通常只有这一条示例，列表页能看见。

| 步 | 学员稿（键齐了才用） | 线索稿（#173 的默认） |
| --- | --- | --- |
| `brand` | 看机构名和主色。名称只读。主色可改，走已有 `PATCH /api/settings/brand` | 同左 |
| `enrol` | 「打开示例学员」→ `#students`。「打开示例课」→ `#schedule-week`。没有输入框 | 「打开示例线索」→ `#enrol-leads`。「打开示例方案」→ `#yx-plans` |
| `material` | 「打开方案助手」→ `#yx-plans`。打开标题「体验学习方案（示例）」后，编辑器右侧已有 `aria-label="方案助手"`（`src/tenant/yx-plan2.js`）。「打开成长报告」→ `#yx-reports`，编辑器里已有 AI 起草。引导自己不发 `/api/ai/...` | 「打开示例文案」→ `#yx-content`，标题「招生体验文案（示例）」，类型是朋友圈。「打开示例方案」→ `#yx-plans` |
| `done` | 显示 `days_left`、清空、安装 | 同左 |

`brand` 的名称来自已经加载的 `brand.display_name`。机构自己不能改名称：`PATCH /api/settings/brand` 只接受 `version`、`primary_color`、`qr_image_id`（`src/server/tool-settings.js`，多出来的键会 400「机构只能修改主色与咨询二维码」）。名称、Logo 在「机构设置」里是说明文字，不是表单。可选链接「在机构设置里看」设置 `location.hash = "settings-institution"`（`src/tenant/v2a.js` 默认打开「机构信息」，并调用已有的 `yxsBrandEditor`）。引导上的改色：先 `GET /api/settings/brand`，提交 `{ version, primary_color }`。409 时用返回的最新对象再填一次，不要盲重试。

步骤正文用下面的中文，不要再写一套。

- 进度名：确认品牌 / 看示例 / 试一次 AI / 完成。
- `brand`：标题「先确认这是你的机构」。正文「名称在注册时已经写好。主色会出现在登录页和课表上，可以现在改，也可以先下一步。」按钮「保存主色」「下一步」「跳过」。
- `enrol` 学员稿：标题「示例学员和示例课已经在」。正文「不用新建。打开看一眼即可。」
- `enrol` 线索稿：标题「示例线索和课程方案已经在」。正文「这是一条体验线索，以及挂在这条线索上的草稿方案。不用新建。」
- `material` 学员稿：标题「用现成草稿点一次 AI」。正文「方案助手在课程方案里，成长报告的 AI 起草在成长报告里。都不用先填学员或排课。」
- `material` 线索稿：标题「看一眼示例文案和方案」。正文「朋友圈草稿和课程方案草稿已经写好。AI 在各自的编辑页里，这里不重复生成。」
- `done`：标题「可以开始用了」。正文见 §6 的剩余天数。按钮「清空示例」「安装到桌面」。没有「下一步」。

跳过：`PATCH`，`steps[当前步] = false`，`skipped: true`，`step` 进到下一步。`material` 上跳过则 `step: "done"`，不传 `completed_at`（服务器在步变成 `done` 且没传该字段时写入当前毫秒）。下一步：`steps[当前步] = true`，`skipped` 保持上一次的值，`step` 前进。`steps` 只能含 `brand`、`enrol`、`material` 三个布尔键，不能出现 `done` 或 `ai`。

今天页重进：人在别的 hash 时，底栏或侧栏的「今天」回到 `#today`，`todayV` 会按最新 `GET` 把卡画在内容顶部。不另做全局浮层。`step === "done"` 且 `completed_at` 非空时不画卡。若 `step !== "done"`，卡一直在；标题行右侧再放一枚「继续体验」，点击只展开当前步，不发请求。

跨设备：以 `GET` 为准。`localStorage` 键 `yjxt_onboarding:` + slug，只存 `{ step, version }` 供第一次绘制，`GET` 返回后覆盖。409 时丢掉本地缓存，用 `details.latest`（没有则再 `GET`），提示「另一台设备刚更新了进度，已按最新的显示」。

清空成功后不要立刻 `POST /api/trial/demo`，否则会把刚清掉的示例种回来。本页用 `sessionStorage` 键 `yjxt_trial_cleared:` + slug 记住「刚刚清空」，本次会话里隐藏「重新准备示例」。刷新后若 `has_demo` 仍为 false，才允许那个按钮。

## 4. 三档布局

不改 760px 这条壳的断点，不改 `.v-head` 高度，不改 `.v-tabbar` 的定位和 `z-index`，不改 `.v-content` 现有的底部留白（窄屏是 `104px` 加安全区，后面还有一处 `110px`）。新样式用 `.v-trial-guide` 和 `.v-trial-page` 前缀。

触控：主按钮、跳过、继续体验、关闭、复制、安装，最小 44×44 CSS 像素，相邻间距至少 8px。所有输入 `font-size: 16px`，避免 iOS 聚焦放大。

### 390×844（手机竖屏，底栏在）

`/trial`：单列，左右 16px，再加 `env(safe-area-inset-*)`。输入宽 100%。主按钮宽 100%、高至少 44px。监听 `visualViewport`：聚焦时把当前输入滚进可视区，按钮的 `bottom` 跟可视区下沿，并加上 `env(safe-area-inset-bottom)`。键盘收起后按钮回到安全区上方。

引导：`.v-content` 的第一个子节点。顶上一条胶囊，`min-height: 48px`，左边当前步名称，右边「下一步」或「跳过」。只展开当前步，不要四步正文同时撑开。`position` 保持 `static` 或 `relative`。验收时在每枚 `.v-tab` 的中心 `elementFromPoint`，点到的必须是底栏按钮，不是引导卡。

### 834×1194 与 1194×834（iPad 竖屏、横屏）

宽度大于 760，现有壳是侧栏 + 顶栏，底栏 `display: none`。不要为 iPad 新做一套壳。

`/trial`：单列，表单最大宽度 560，水平居中。不要做成多列表格。主按钮至少 44px，不必拉满屏。外接键盘不会缩小 `visualViewport`，按钮留在表单下方，不悬空盖住输入。

引导：内容列顶部的横向四步，最大宽度 560，不和 `.v-side` 的盒子相交。当前步正文在这排下面，同样不超过 560。横屏底部的系统横条算进 `safe-area-inset-bottom`。

安装条：说明和按钮尽量同一行。按钮加到 44px 之后，这一行可以高于补充稿写的 72px。仍然不吸顶（现有 `.v-pwa-bar` 是 `position: relative`）。

### 1440×900（只回归）

同一张横向卡，最大宽度 720，仍在 `.v-content` 里。不新做桌面向导。不改 `mobile-layout.spec.mjs`。安装条继续是 `body` 的第一个子节点、在 `.v-frame` 之前，这是已合并的 #171 的位置，不要改成吸顶。

## 5. /trial 注册页

在 `src/tenant/app.js` 启动函数里，`/s/` 判断之后、`api("me")` 之前：`location.pathname === "/trial"` 时走注册页并 return。否则未登录的 `me` 会 401，把人送到登录页。

查询串 `code` 预填，最多取 16 位。空码不请求预览，提示「请输入邀请码」。有码时 `GET /api/trial/preview?code=`，输入停止 300ms 后再打一次，不要循环。

预览：

- `{ ok: true, trial_months, note, subjects: [{ key, name }] }`。四键是 `music_interest` 音乐兴趣、`music_exam` 音乐艺考、`art_interest` 美术兴趣、`art_exam` 美术艺考。界面显示「试用 N 个月」和学科单选，默认第一项。`note` 是后台备注，公开页不显示。
- `{ ok: false }` 或码不合法：只显示「邀请码暂不可用，请核对后再试」。不说不存在、停用、过期或用尽。不禁用提交，提交仍以服务器为准。

表单字段与 #173 的校验对齐（不要用旧方案里的姓名 50 字或主题色默认 `#6A35B8`）：

| 字段 | 约束 | 控件 |
| --- | --- | --- |
| `org_name` | 1–100，去首尾空格后不能空 | 「机构名称」 |
| `name` | 1–100 | 「你的姓名」 |
| `phone` | `^1[3-9]\d{9}$` | `type="tel"`，「手机号」 |
| `password` | 8–64，含字母和数字，不能是弱密码，不能包含手机号里连续 4 位及以上 | 「密码」。说明用服务器那句：「密码须为 8–64 位，含字母和数字，不能使用弱密码或手机号片段」 |
| `subject` | 上面四个键之一 | 单选，大点击区 |
| `theme_color` | `#` 加 6 位十六进制。不传时服务器写入 `#2b4c7e` | 几个至少 44px 的色块，默认 `#2b4c7e`，另给一个 16px 的文本框改色 |
| `turnstile` | 仅当 `<meta name="turnstile-mode">` 不是 `off` | 复用登录页的显式渲染，`action` 必须是 `"trial"`。登录页写的是 `"login"`，照抄会 400 |
| `idem_key` | 16–200 位 | 见下，不给用户看 |

不提交 `slug`。页面上要有「已有账号，去登录」，链接是同源 `/login`（根登录，不是某家机构的路径）。

`idem_key`：`sessionStorage` 键 `yjxt_trial_idem`，值为 `{ key, phone }`。`key` 用 `crypto.randomUUID()`（36 位）。同一次提交和失败后的再试都用同一把。用户改了手机号再提交时换一把新的：同一把钥匙配另一个手机号，服务器一律 429，不会开第二家。成功后 `location.assign(next)`，不要自己拼 `/{slug}/app/`。

提交中按钮禁用，防止弱网双击。成功是 201，同一把钥匙重放是 200，体都是 `{ slug, api_base, next }`，两种都跳 `next`。

微信（UA 含 `MicroMessenger`、`WXWork` 或 `wxwork`，与 `ChannelPwa` 相同）：整页只有一张卡。标题「请用系统浏览器打开」。正文「微信里注册会把登录困在内置浏览器里。请点右上角「···」，选择在 Safari 或系统浏览器中打开。」按钮「复制注册链接」。复制当前地址，保留 `code`。没有「仍在微信内继续注册」。iPad 上的微信同样不给表单。

## 6. 错误、剩余天数、清空、安装

公开兑换的错误体是 `{ error: 中文, code }`（`trial.js` 的 `coded()` 把身份契约关掉了）。机构内引导若未走身份契约，也是 `{ error: 中文, code, details? }`。控制台走身份契约，4xx 会被收成 `{ error: 代码, message: 中文, details? }`。现有 `api()` 两种都显示中文。用 `status` 和 `code` 分支，不要解析中文来判断种类。

| 情况 | 界面只说 |
| --- | --- |
| 429 且 `code === "trial_unavailable"` | 「暂时无法开通，请核对邀请码或稍后再试」。坏码、用尽、同码同号、跨码第 4 次、会场 IP 锁、失败 IP 锁、同一把钥匙换了手机号、重放时密码不对，都是这一句。不要写「已经注册」或「密码错误」 |
| 422 `validation_failed` | 「请检查注册资料与密码格式」。先在浏览器里按 §5 拦下，少打几次。连续格式错误也会计入失败锁 |
| 400 `turnstile_failed` | 「请完成人机验证」。重置组件，换一把新 token，钥匙可以沿用 |
| 网络没有状态码 | 「网络不稳定，请再点一次开通」。钥匙不变 |
| 引导 409 `version_conflict` | 用 `details.latest` 刷新，提示见 §3 |
| 引导 422 | 「引导进度格式不正确」。这是客户端把 `steps` 写错了，不要重试同一份体 |
| 示例 409 | 「示例正在创建，请重试」 |

`days_left` 用 `GET` 的数字，不要在浏览器里重算。大于 0：「试用还剩 N 天」。等于 0：「试用今天到期」。

清空：先确认「只清空还没改过的示例。你改过名字、点过名或改过草稿的，会留下来。」`POST /api/trial/demo/clear`，体是 `{}`（服务器会 `await body(req)`，省略体会失败）。#173 的实现会删掉全部登记，只软删仍是原样的线索、线索草稿方案和朋友圈草稿；改过 `source` 或 `version` 的业务行留下，但响应仍是 `{ demo_ids: {}, has_demo: false }`，看不出留下了谁。所以成功后只说「未改过的示例已清空。改过的内容会留下来。」有 `kept` 数组时，再按它的长度补一句「有 N 项已改过，已保留」。没有示例时按钮禁用，文案「当前没有可清空的示例」。

安装：`done` 上的「安装到桌面」调用 `globalThis.ChannelPwa.openGuide()`。没有这个函数就不画按钮。`ChannelPwa.isStandalone()` 为真时，按钮改为「已在桌面中打开」并禁用。不新写一套安装说明。`更多` 里已有的「安装到桌面」同样调用 `openGuide`，两边保持同一个入口。

## 7. 已合并安装条要补的触控

`ChannelPwa` 已在 main：`mount`、`setName`、`refresh`、`openGuide`、`canOfferManual`、`isStandalone`、`detectEnv`。条是 `[data-pwa-banner]`，关 14 天的键是 `yjxt_pwa_dismiss:` + slug。`/trial` 没有机构 manifest，`isEligiblePage()` 要求路径含 `/app` 且页面上有 manifest，所以注册页不会出现安装条。这是对的，不要在 `/trial` 上引导安装。

缺口：`.v-pwa-btn` 最小高度 30px，窄屏媒体查询里是 34px；`.v-pwa-close` 是 30×30，窄屏是 32×32（`src/tenant/v2.css` 约 7602 与 7761 行）。引导层里的 `.v-pwa-guide-actions .ui-button` 已经是 44px，不用动。

本单只把 `.v-pwa-btn` 和 `.v-pwa-close` 的两处最小尺寸都改成 44px，包括 `max-width: 760px` 里的覆盖。390 宽时允许按钮换到下一行，条可以高于 72px。不改插入位置、不改关闭键、不改 `data-pwa-banner`、不改判别顺序。

## 8. 控制台邀请码

只加在 `src/console/app.js` 的 `shell()` 里、`owner` 为真的那组 `items`。放在 `["tenants", "机构管理", ...]` 后面：`["trial-invites", "邀请码", (c) => trialInvitesPage(c), false]`。顾问的导航数组里没有这项。不要新做菜单层级或记住一个不存在的点击路径。页面内部用现有的 `drawer()` 和 `el()`（`textContent`），不要 `innerHTML`。

接口都在控制台主机，仅 owner。顾问 403。

`GET /api/ops/trial-invites?offset=` → `{ items, total }`。每页 50，没有 `next_offset`，用 `offset + 50 < total` 决定「下一页」。每项是表的全部列再加 `url`：

`id`、`code`、`note`、`trial_months`（1–3，默认 1）、`use_limit`（1–5000，默认 100）、`used_count`、`code_expires_at`（`YYYY-MM-DD`）、`enabled`（0 或 1）、`fast_budget`（1–100，默认 30）、`deep_budget`（0–20，默认 8）、`fast_daily`（1–20，默认 10）、`deep_daily`（0–5，默认 3）、`staff_seat_limit`（1–20，默认 5）、`student_seat_limit`（0–200，默认 50）、`version`、`created_at`、`created_by`、`updated_at`、`updated_by`、`url`。

`url` 是 `https://{TENANT_HOST}/trial?code=` 加上编码后的码。二维码编码这个字符串本身。没有 `url` 就不画码、不拼主机名。

`POST /api/ops/trial-invites` 创建，201，返回同一形状。表单不提交 `code`，让服务器生成 8 位、避开 0/O/1/I 的码。不提供自定义码输入（服务器虽接受 4–16 位，自定义码才会碰上 409「邀请码已存在」）。不传的数字用上面的默认。到期日不传时服务器用今天加 30 天；界面给一个日期，最远今天加 366 天。超出月数等整数范围是 400，`code` 为 `REQUEST_REJECTED`，中文如「试用月数格式不正确」。到期日不合法是 422 `validation_failed`「邀请码到期日不正确」。

`PATCH /api/ops/trial-invites/:id` 必须带列表里的 `version`。可改月数、上限、到期日、`enabled`、备注（≤200）、四项额度、两个席位。不能改码。409 `version_conflict` 时 `details.latest` 是最新对象，用它重开抽屉，提示「记录已修改，请刷新」。停用只阻止新的开通，不暂停已经开出的机构；停一家仍走现有机构页里的停用，本页不做成批停用。

没有按 id 取单条码的 GET（`GET /api/ops/trial-invites/:id` 是 404）。编辑用列表行。

`GET /api/ops/trial-invites/:id/tenants?offset=` → `{ items, total, next_offset }`。`next_offset` 为 `null` 时没有下一页。每项：`id`、`name`、`slug`、`status`、`expires_at`、`phone_last4`、`created_at`、`step`。只显示尾号四位。列表按钮文案「已开通机构」，画在同一页的表里，不新开侧栏项。

空列表：「还没有邀请码」。主按钮「新建邀请码」。

二维码：页面内用 canvas 画，字节模式、纠错 M、静区 4 模块，深色 `#1b1528`、底白。下载 PNG 1024×1024，文件名 `邀请码-{code}.png`。不请求外部二维码服务，不加 npm 依赖。旁边用文本显示 `url`，按钮「复制链接」。

到期日直接显示 `code_expires_at`。`created_at` 的毫秒用北京时间显示到分钟。备注用文本，不当成 HTML。

## 9. 后端改动清单（与前端分开）

前端单不要夹带这些。确认之前 #173 保持原样。

需要主人或 Claude 点头、并标 `needs-claude` 的：

1. 示例从线索稿改成 §2.2 的学员、课次、学员草稿方案、草稿成长报告。改 `trial_demo_refs` 的 `CHECK`（迁移）和兑换事务（开通路径）。
2. `trialDemoClear` 按未改动条件删除，并可选返回 `kept`。同一条开通相关路径。
3. 若要符合「会场 Wi-Fi 不误杀」和「不同码不占用同一手机号」：去掉或抬高 `trial-ok-ip` 的 201 次拒绝（补充稿是超过 400 次只写审计、不 429），去掉跨码 3 次上限，只留 `UNIQUE(code_id, phone_hmac_platform)`。这是公开鉴权路径。

不在本前端单、也不要顺手改的：AI 终身配额、到期暂停、备份登记、`must_change=0`。#173 已经做了。

## 10. 前端文件

- `src/console/app.js`：导航一项 + 邀请码页 + 离线二维码。
- `src/console/app.css`：仅这个页的表格、色块和二维码尺寸。
- `src/tenant/app.js`：`/trial` 分支、注册页、`idem_key`、微信卡。`action: "trial"`。
- `src/tenant/v2today.js`：今天页 prepend 引导卡。
- `src/tenant/v2.css`：`.v-trial-page`、`.v-trial-guide`，以及 §7 的 44px。
- `tests/e2e/trial-onboarding.spec.mjs`：新文件。

按钮文案避开现有 E2E 的精确名字（「登录」「导入模板」「＋ 新建方案」「＋ 新增班型」）。根节点：`data-trial-page`、`data-trial-guide`、`data-trial-step`。

## 11. 验收

1. 390、834×1194、1194×834 上，`/trial` 是单列；输入 16px；主按钮至少 44px。微信 UA 下三档都没有密码框，也没有「仍在微信内继续注册」。
2. 预览不显示 `note`，不显示剩余次数。`ok: false` 只有「邀请码暂不可用，请核对后再试」。
3. 人机验证组件的 `action` 是 `trial`。`TURNSTILE_MODE=off` 时不渲染组件。
4. 双击只发出一把 `idem_key`。成功后地址等于响应里的 `next`。改手机号后再提交会换钥匙。
5. 坏码、用尽、同号再注册，界面同一句「暂时无法开通，请核对邀请码或稍后再试」。
6. 390 上引导在 `.v-content` 内，不是 `fixed`；底栏五个标签的中心点不被挡住。834 与 1194 上引导不和 `.v-side` 重叠，最大宽度 560。
7. #173 的线索稿：`enrol` 只出现线索和方案两个跳转，hash 为 `enrol-leads` 与 `yx-plans`。没有「打开示例学员」。
8. 若响应同时带有 `students`、`lessons`、`plans`、`growth_reports`：`enrol` 跳 `students` 与 `schedule-week`，`material` 跳 `yx-plans` 与 `yx-reports`，引导不请求 `/api/ai/`。
9. 跳过后再用另一枚会话 `GET`，`step` 与 `skipped` 一致。409 后界面变成 `details.latest`。
10. 清空后文案不说「全部删除」。刚刚清空的这次会话不会自动 `POST /api/trial/demo`。
11. `done` 调用的是 `ChannelPwa.openGuide`。standalone 下按钮禁用。安装条按钮和关闭钮至少 44px，条仍不吸顶。
12. 控制台只有超级管理员的侧栏多出「邀请码」。创建请求不含 `code`。二维码内容等于该行的 `url`。机构表只有尾号四位。409 用 `details.latest` 刷新。
13. `tests/e2e/mobile-layout.spec.mjs` 的选择器和断言不动。1440 上现有顶栏分页、底栏测量仍按原用例。
14. `npm run build && npm test`。本简报不要求在设计 PR 里跑。
