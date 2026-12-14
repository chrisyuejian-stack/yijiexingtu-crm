# 独立方案：老板新手引导 2.0

对照 `origin/main` `f2ec7216a8fbe8a6928ca00e5b81641a0c636489`（Issue 正文里的基线）。已核对当前引导、深链、示例种子和清空 SQL。未读 Gemini 的引导 2.0 草稿、未合并分支和 Issue 评论。本文只定实现契约，不改业务源码。

已落地的是 #173 + #176：`trialGuide` 只挂在今天页，按钮只改 hash，种子是空壳线索、`blankV2` 方案和一句文案，清空把 `version=1` 当成「没动过」。2.0 在这套接口上补实操、深链和成品种子，并改清空判定。步骤枚举、路由和账本边界保持不动。

## 0. 现状（已核对）

| 痛点 | 当前代码 | 结果 |
| --- | --- | --- |
| 引导离开今天页就没了 | `todayV` 末尾调用 `trialGuide`（`src/tenant/v2today.js:675`）。宿主是 `.v-content` 里的 `[data-trial-guide]`，`position: relative`（`src/tenant/v2.css:7829`） | 换 hash 后整页被换掉，卡不在了。进度仍在 `trial_onboarding`，回到 `#today` 会再 `GET` |
| 只讲抽象话 | 三步文案在 `v2today.js:530-544`。品牌步是 `type=text` 的「引导主色」，手填 `#` 加六位（`:532-537`） | 机构设置里已经有原生取色器（`src/tenant/yx-settings.js:1097`），引导没用它 |
| 按钮只到列表 | `links()` 把 id 丢掉，只 `go(hash)`（`v2today.js:509`）。目标是 `#enrol-leads`、`#yx-plans`、`#yx-content` | 线索详情是 `leadDetailV` 抽屉（`src/tenant/v2t.js:1407`），方案编辑器是 `yxPlanEditor`（`src/tenant/yx-plans.js:59`），物料编辑器是 `yxContentEditor`（`src/tenant/yx-content.js:1406`）。都不是 hash |
| 种子是半成品 | `trialDemoPayload`（`src/server/trial.js:27-34`）只写姓名、`blankV2`、一句 paragraph | `blankV2` 的阶段、课程、策略都是空数组和空字符串（`src/server/plan-v2-convert.js:10-13`） |
| 体验后清不掉 | `trialDemoClear` 要求方案、文案、线索都是 `version=1`（`src/server/repo.js:2801-2805`），然后无条件 `DELETE FROM trial_demo_refs` | 任何保存都会 `version+1`。行留下，登记被摘掉，`has_demo` 变 false。测试把这个行为锁死了（`tests/trial-invites-169.test.mjs:48-49` 和 `:122`） |

壳层限制，深链必须遵守：

- `navigate` 把 hash 设成路由键本身（`src/tenant/app.js:1015-1022`）。
- `hashchange` 只接受 `^[A-Za-z0-9-]+$`（`app.js:1482-1488`），并且先 `yxDisposeEditors()`。
- `randomId` 形如 `lead_` + 24 位十六进制（`src/server/core.js:21-24`），含下划线，放进 hash 会被壳丢掉。
- 步骤 CHECK 只有 `brand|enrol|material|done`（`migrations/0032_trial_invites.sql:25`）。`PATCH` 也只接受这四步和三个布尔键（`trial.js:70`）。
- `trial_demo_refs.entity` 只有 `leads|plans|content_items`（`0032:30`）。
- 高风险路径正则不包含 `src/server/trial.js` 和 `src/server/repo.js`（`scripts/automerge-policy.mjs:5`）。本方案不改 `migrations/`、`backup-model.js`、鉴权文件，实现 PR 不应被自动打上 `needs-claude`。

`docs/audit/pwa-invite-onboarding-grok-plan-supplement.md` §1 曾经要求示例学员和示例课。落地代码没有做：兑换只插线索、方案、文案，测试断言 `students`、`packages`、`package_transactions`、`lessons`、`student_payments`、`teacher_payments` 为 0（`tests/trial-invites-169.test.mjs:26-27`）。2.0 沿用这条账本边界，不恢复补充稿里的学员和课次。

## 1. 跨页实操引导

### 1.1 两层 UI，进度仍以服务器为准

保留今天页的 `[data-trial-guide]`。它继续待在 `.v-content` 里，`position` 保持 `relative`，最大宽度 560（≥1366px 为 720）。`tests/e2e/trial-onboarding.spec.mjs:48-49` 量的就是这个。不要把它改成 `position: fixed`，也不要盖住 `.v-tabbar`。

另加一条教练 `[data-trial-coach]`，只在 `step` 为 `brand|enrol|material` 时出现。`step===done` 仍只在今天页展示完成卡和清空（现有 `finish()`）。教练不新建接口。进度继续 `GET/PATCH /api/trial/onboarding`，`version` 冲突继续走现有 409 和 `details.latest`。

一步里面有多下点击。服务器步骤不能加子状态（CHECK 和 `trial.js:70` 会 422）。子拍存在本机 `localStorage` 键 `yjxt_onboarding_beat:` + slug，值是 `{ step, beat }`。`GET` 回来的 `step` 和缓存不一致时，丢掉 beat，从该步第一拍开始。换设备会从该步第一拍重来。这是可接受的，因为步骤本身跨设备同步（现有 E2E 已经测了）。

推进规则：

1. 点中的那个控件请求成功后，beat 自动变成下一拍，轮廓移到下一个控件，教练条文案换掉。失败则停在原拍，文案用接口返回的 `error`。
2. 该步最后一拍成功后，教练主按钮变成「下一步」，再 `PATCH` 到下一步。中途不改 `step`，避免人还在编辑器里被送走。
3. 「跳过」仍是现有 `PATCH`：`skipped: true`，当前步的 `steps[step]=false`，进入下一步。今天页和教练条都保留这个按钮。
4. 品牌步的「跳过」和「下一步」都不要求先改色。改色成功只把 beat 推到「可以去看线索」。

### 1.2 四步各自点哪里

| 步 | 拍 | 页面 | 指出的现有控件 | 成功后 |
| --- | --- | --- | --- | --- |
| `brand` | 1 | `#settings-institution` | `yxsBrandEditor` 里的取色器，标签「主色」（`yx-settings.js:1097`，`type=color`） | 旁边放四个色块，色值用注册页已有的 `#2b4c7e`、`#235e4e`、`#c84b61`、`#6a35b8`（`app.js:310`）。点色块只给这个 `input` 赋值 |
| `brand` | 2 | 同一页 | 包着「主色」的那个 `form` 里的「保存」 | `PATCH /api/settings/brand`，body 仍是 `{ version, primary_color }`（`yx-settings.js:1141-1145`）。成功后主按钮变为「下一步，看示例线索」 |
| `enrol` | 1 | `#enrol-leads` 上的线索抽屉 `.v-ld` | `aria-label="改为跟进中"` 的阶段按钮（`v2t.js:1438`，阶段文案来自 `LEAD_STAGES.contacted`，`src/server/tools.js:28-34`） | `PATCH /api/tools/leads/:id` 成功后，轮廓移到该抽屉里示例方案那一行 `.yxp-item` |
| `enrol` | 2 | 同一抽屉，或直接打开编辑器 | 抽屉里 `yxhRenderLeadPlans` 渲染的方案行（`src/tenant/yx-home.js:1236-1260`） | 调用现有 `yxPlanEditor(id)` |
| `enrol` | 3 | `.yxp-editor` | 顶栏按钮「保存」（`src/tenant/yx-plan2.js:569`） | 人可以改标题或一句策略再保存。保存 200 后主按钮变为「下一步，看营销物料」 |
| `material` | 1 | `#yx-content` 的朋友圈编辑器 | 顶栏「保存」（`yx-content.js:2061`）和九宫格画布 | 打开的是 `demo_ids.content_items` |
| `material` | 2 | 海报编辑器 | 同一编辑器的「保存」 | 打开的是 `demo_ids.content_poster`。没有这个键时，这一拍显示「重新准备示例」，不自动 `POST` |
| `material` | 3 | 教练主按钮 | 「下一步」 | `PATCH` 到 `done`，回到 `#today` |

今天页卡片上的入口改成同一套深链，文案保持短：

- 品牌：「去选主色」。去掉文本框「引导主色」和「保存主色」。
- 招生：「打开示例线索」「打开示例方案」。
- 物料：「打开示例文案」「打开示例海报」。`content_poster` 还没有时不渲染第二个按钮。
- 「打开示例学员」「打开成长报告」那条分支保留。它只在 `demo_ids` 同时带齐 `students`、`lessons`、`plans`、`growth_reports` 四个字符串时出现（`v2today.js:529`）。2.0 的真实响应不带这些键。E2E 用路由 mock 盖过响应（`trial-onboarding.spec.mjs:103`），删掉分支会让这条失败。

「继续体验」仍在今天页。它根据当前 `step` 走该步第一拍的深链，不把 `step` 重置。

### 1.3 布局：不挡顶栏、底栏、编辑器工具条和键盘

已核对的层：

- `.v-head` 在宽屏 `sticky; top:0; z-index:20; min-height:64px`（`v2.css:119-123`）。≤760px 时改为 `position: static`（`:339-344`）。
- `.v-tabbar` 默认 `display: none`（`v2.css:297-298`）。≤760px 才 `position: fixed; bottom: 0; z-index: 30`（`:403-416`）。`.v-content` 已留出 `padding-bottom: calc(104px + safe-area)`（`:400-401`）。
- 方案和物料编辑器是 `position: fixed; inset: 0; z-index: 50`（`src/tenant/yx.css:907-915`），会盖住顶栏和底栏。顶栏是 `header.yxv-bar`，`min-height: 56px`（`src/tenant/yx-theme.css:400`）。
- 线索抽屉是 `ui-c1-drawer`。≤760px 时抽屉宽 `100vw`（`src/ui/components.css:1289-1291`）。

教练条的放置：

- 普通页：插在当前页 `.v-content` 内容顶部，文档流，`position: relative`，`z-index` 不设或低于 20。宽屏最大宽度 560，落在侧栏右侧，和今天页引导卡同一条测量（E2E `:49`）。≤760px 时宽度 100%，底部留白继续靠现有 `.v-content` 的 padding，条本身不贴到 `bottom: 0`。
- 编辑器打开时：把教练条移到 `header.yxv-bar` 的下一个兄弟节点，仍是文档流。高度不超过 88px，按钮可换行。不覆盖 `.yxv-bar`、`.yxv-left` 和右侧 AI 栏。编辑器关掉后条回到页面。
- 抽屉打开时：一条单行说明放在 `.ui-sheet-body` 最上方，目标按钮只加轮廓。不往抽屉上再盖一层 `position: fixed` 的罩层，否则 ≤760px 时阶段按钮点不到。
- 轮廓类名 `v-trial-target`：`outline: 3px solid #b48b56; outline-offset: 3px`。目标滚进可视区（`block: "nearest"`）。轮廓不接收点击。
- 键盘：监听 `window.visualViewport` 的 `resize`。当 `innerHeight - visualViewport.height > 120` 时给教练条加 `is-keyboard` 并 `hidden=true`，避免条盖住正在输入的框。视口恢复后再显示。没有 `visualViewport` 时不做这段（桌面和部分旧 WebView）。不要改注册页已有的 `.v-trial-keyboard` 规则（`v2.css:7844-7845`）。
- 触控：教练上的按钮最小 44×44，间距至少 8px，和现有 `.v-trial-guide button` 一致（`v2.css:7813`）。
- 不改 `.v-head`、`.v-tabbar`、`.v-side` 的定位和 z-index。`tests/e2e/mobile-layout.spec.mjs` 的顶栏和底栏测量保持原选择器。

`hitTabs`（`trial-onboarding.spec.mjs:32-34`）用底栏按钮中心的 `elementFromPoint` 判断没有东西盖住。教练条用文档流，编辑器本来就会盖住底栏（现有全屏层）。新增用例要在编辑器关闭、人回到 `#today` 之后再跑 `hitTabs`。

### 1.4 要改的 E2E，以及不动的部分

`SCN-172` 品牌段现在是：填「引导主色」`#235e4e`，点「保存主色」（`trial-onboarding.spec.mjs:55-56`）。前端 PR 把这一段改成：

1. `data-trial-step` 仍是 `brand`，卡仍在 `.v-content` 内，`position` 仍不是 `fixed`。
2. 点「去选主色」，URL 以 `#settings-institution` 结束。
3. `getByLabel('主色')` 可见，并且 `type` 是 `color`。
4. 回到 `#today` 时步骤仍是 `brand`，再点「下一步」进入 `enrol`。
5. 点「打开示例线索」后 URL 仍以 `#enrol-leads` 结束，并且 `.v-ld` 抽屉可见，标题是示例线索姓名。
6. 其余断言保留：跳过到 `material`、「打开示例文案」可见、「打开示例学员」数量为 0、完成卡、安装按钮、清空确认框、「当前没有可清空的示例」禁用、没有 `/api/ai/` 请求、底栏 `hitTabs`、四档视口 390×844、834×1194、1194×834、1440×900。

另加一条用例，不改上面这条的清空和安装：从招生步点「打开示例方案」，`.yxp-editor` 出现，教练条在 `.yxv-bar` 之下，`.yxv-bar` 的「保存」中心点 `elementFromPoint` 仍是这个按钮。物料步同理检查 `.yxc-editor`。缺示例时出现「重新准备示例」，且在点击之前 `POST /api/trial/demo` 次数为 0（与 `:104` 一致）。

## 2. 深链：一键打开那一条示例

不新增路由，不放宽 `app.js:1485` 的 hash 正则。实体 id 含 `_`，写进 hash 会在启动时被当成非法并落到 `today`（`:1487-1488`）。

沿用线索页已经在用的一次性全局量写法（`v2t.js:405-418` 的 `__yxtLeadChannelFilter`）：

```text
globalThis.__yxtTrialOpen = { page: "enrol-leads" | "yx-plans" | "yx-content" | "settings-institution", id?: string }
location.hash = page
```

先赋值，再改 hash。`hashchange` 会先关掉已开的编辑器，然后 `render`。目标页读完这个对象就删掉，刷新不会再次自动打开。

各页消费：

- `#settings-institution`：`institution()` 默认就是 `brand` 段（`v2a.js:300`、`:332-363`），取色器已经在这一段。不需要 id。
- `#enrol-leads`：`leads()` 拿到列表后，若 id 等于某行的 `id`，先把 `lState.source`、`lState.q`、`lState.channel` 清空，再调用现有 `ChannelC3.leadDetail(c, row)`。
- `#yx-plans`：`yxPlansPage` 把 `yxhPlanState` 的 `status`、`q`、`party` 清空，列表里有这个 id 就 `yxPlanEditor(id)`。
- `#yx-content`：同样先清筛选，再 `yxContentEditor(id)`。

安全降级，全部走现有接口的失败，不新造错误码：

- id 不在当页列表里：再 `GET /api/plans/:id`、`GET /api/content/:id` 或 `GET /api/tools/leads/:id`。404 或该行已软删时，停在列表，教练写「这份示例已经不在了」，并显示现有按钮「重新准备示例」。不要在降级分支里自动 `POST /api/trial/demo`。
- id 与 `demo_ids` 对不上：忽略这次打开，只显示列表。避免把任意 id 从链接里打开后还标成引导目标。页面自己的点击打开任意记录，仍走原逻辑。
- 非试用或 `GET /api/trial/onboarding` 得到 `{ is_trial: false }`：不读 `__yxtTrialOpen`。教务会话本来就是 403（`trial.js:68`），页面不要补请求。
- 编辑器保存 409：用现有「记录已修改，请刷新」，beat 不前进。

从今天页按钮到抽屉，URL 仍然先变成 `#enrol-leads`。现有 E2E 的 `toHaveURL(/#enrol-leads$/)` 因此还能过，随后再断言抽屉。

## 3. 成品示例与清空边界

### 3.1 账本边界

种子和清空只碰这些行：`leads`、`plans`、`plan_contexts`、`plan_revisions`、`content_items`、`content_revisions`、`trial_demo_refs`。

不插入、不更新、不清空：`students`、`lessons`、`lesson_participants`、`packages`、`package_transactions`、`student_payments`、`teacher_payments`，以及任何课时、缴费、课酬表。不建老师账号，不建 `teachers` 行，不建分享链接，不把方案标成 `sent`。

兑换时 `subjectOps` 已经会写入报价课程、阶段类型、报告班型和价目表（`src/server/repo.js:2700-2728`）。那是机构模板，不是示例包。清空不删它们。`tests/trial-invites-169.test.mjs:27` 的六张表计数保持为 0。

跟进文字写在 `leads.note`。线索详情按行解析「日期 + 回访」（`v2t.js:1508-1522`）。本次不写 `followup_notes`：没有核对这张表的外键，不把它放进种子。

一家试用机构只导入注册时选的那一个学科（`trial.js:60` 的 `subjectOps([subject])`，学科只有 `music_interest`、`music_exam`、`art_interest`、`art_exam`）。四个学科是四份文案，按 `d.subject` 选一份，不是一次插四份方案。`trialSubject()` 读 `tenant_subjects` 的第一行（`repo.js:2796`），补建时用它。

### 3.2 为什么用手工标价，而不是价目表课程 id

`subjectOps` 在 SQL 里用 `randomblob` 生成课程 id（`repo.js:2713`），`trialDemoPayload` 又在 `trialRedeem` 之前执行（`trial.js:60`）。种子生成时还没有课程 id。

课程行因此用 `pricing_source: "manual"`、`course_id: null`。单价数字取 `subject-packs.js:210-212` 的 `referencePrice`，单位是元（`planMoney` 乘 100，`src/server/plan-math.js:35-38`）：

| 形式 | 元 / 计价单位 |
| --- | --- |
| `one_to_one` | 200 / 课时 |
| `group` | 120 / 课时 |
| `camp` | 1800 / 期 |
| 名称含「住宿」的 `package` | 600 / 月 |
| 其他 `package` | 300 / 期 |

这些数字和导入后的 `offer_courses.price_cents` 一致，老板在价目表里能对上。`stage_type_id` 保持 `null`，避免引用还没生成的阶段 id。`prepareV2` 允许这种行（`src/server/plan-v2-document.js:113-118`）。`teaching_weeks` 保持 `null`；一旦填了整数，同函数 `:87` 会要求 `weeks_note` 非空。

`qty` 只能有一个键，并且必须匹配 `quantityKeys`（`plan-math.js:66-72`）：`per_unit → {units}`，`per_term → {terms}`，`per_month → {months}`，`package → {packages}`。`price_tbd: false`。元素 id 用 `stk_demo_a`、`grp_demo_a`、`ln_demo_a` 这种稳定字符串，不要用 `tmp_` 前缀。第一次 `PUT` 时，旧文档里的声明已经包含这些 id（`plan-v2-document.js:69-74`），所以种子不必预插 `plan_elements`。

风格包继续用 `planStyle(null)` 的默认方案包。把现有的 `show_unit_price: false` 改成 `true`，报价才会印在方案上。`meta.consultant_id` 写成这次兑换已经生成的主管 id（`trial.js:59` 的 `userId`，传进 `trialDemoPayload`）。打开编辑器不写库；第一次保存由 `plans.js:203-205` 核对这个主管。若该 `PUT` 回环测试得到 404，就改回 `null`，不要再加新字段。

文案禁止学科包里的违禁词：包过、保录、100% 合格、第一、最好（`subject-packs.js:82`）。不写手机号，不写真实学员姓名。

### 3.3 线索（一条）

`trialDemoOps` 现在只插 `name, source, stage`（`repo.js:2739`）。补上这些列，列都在 `migrations/0009_tools.sql` 的 `leads` 上：

| 列 | 值 |
| --- | --- |
| `name` | `林晓桐（示例）` |
| `source` | `trial_demo`（清空用这个标记，不要改成中文来源） |
| `stage` | `new` |
| `grade` | 兴趣类 `小学三年级`；艺考类 `高二` |
| `direction` | 音乐兴趣 `钢琴一对一`；音乐艺考 `声乐主项`；美术兴趣 `创意美术`；美术艺考 `素描色彩速写` |
| `note` | 两行，能被详情时间线解析。例如 `12-14 回访：家长希望每周固定上课，关心频率和总价`，日期用兑换日的北京时间 `MM-DD` |
| `next_followup` | 兑换日的下一个北京时间日期，`YYYY-MM-DD` |
| `trial_at` | 兑换日之后的下一个周六 `10:00`，格式 `YYYY-MM-DDTHH:mm+08:00`（`tools.js:61-68` 认这个格式）。若兑换日就是周六，加 7 天 |
| 电话 | `phone_enc`、`parent_phone_enc` 保持 NULL，`phone_last4` 保持空。不写假手机号 |

列表上的来源药丸会显示原始值 `trial_demo`。前端在线索卡片和抽屉里，当 `source==="trial_demo"` 时显示「示例咨询」。库里的值不变。

`plans.source_lead_id` 继续指向这条线索。`plans` 的 CHECK 要求学员或线索至少有一个（`migrations/0021_course_plans.sql:8`）。`student_id` 保持 NULL。

### 3.4 方案（一份，按四个学科各写一套文案）

从 `blankV2` 填，然后 `computeV2`。`student_id: null`，`source_lead_id` 为线索 id。`modules.basic.student_name` 与线索姓名相同，`grade`、`direction` 与线索相同。`photos.pages` 保持 `[]`（`photoPage.image_ids` 至少 1 张，而新机构没有图库行）。

每个学科三阶段、两到三门课、一段测评、一段策略、一个目标组、一个时间线节点。阶段名用学科包里的名字（`subject-packs.js`）。月份从兑换月的北京时间 `YYYY-MM` 起算，`end_month >= start_month`。`fees.installments` 保持 `per_stage`，`custom` 和 `fixed` 保持空数组，`discount.type` 为 `none`。`teachers` 放一个组：`teacher_id: null`，`proposed: true`，姓名「示例导师」，职称按学科写「钢琴教师 / 声乐教师 / 美术教师」。不插入 `teachers` 表。

| 学科 | 标题 | 阶段（相对起始月） | 课程行 |
| --- | --- | --- | --- |
| `music_interest` | 林晓桐（示例）· 钢琴兴趣路径 | 体验与适应 1 个月；常规学习随后 4 个月；考级冲刺再 2 个月 | 钢琴一对一45分钟，`per_unit`，32 课时，200 元；乐理与视唱练耳，`per_unit`，16 课时，120 元 |
| `music_exam` | 林晓桐（示例）· 音乐艺考路径 | 专业测评与基础 2 个月；常规提升随后 4 个月；统考冲刺再 3 个月 | 声乐主项，`per_unit`，24 课时，200 元；乐理，`per_unit`，16 课时，120 元；暑期集训，`per_term`，1 期，1800 元 |
| `art_interest` | 林晓桐（示例）· 创意美术路径 | 体验与适应 1 个月；常规学习随后 4 个月；假期特训再 2 个月 | 少儿创意美术，`per_unit`，16 课时，120 元；素描基础，`per_unit`，16 课时，120 元 |
| `art_exam` | 林晓桐（示例）· 美术艺考路径 | 周末基础 4 个月；统考冲刺随后 3 个月；校考集训再 2 个月 | 素描（石膏 / 头像 / 静物），`per_unit`，20 课时，120 元；色彩（静物 / 风景），`per_unit`，16 课时，120 元；暑期集训，`per_term`，1 期，1800 元 |

测评和策略各写 2–4 句，说明阶段目标和上课方式，并写明「此为示例，可按真实沟通修改」。时间线一条：兴趣类 `type: "grade_exam"` 或 `performance`，艺考类 `type: "art_exam"`，`date` 用该路径最后一个月的 15 日，`source_key: null`。目标组一条，两个 `goal`：`tier` 写「阶段」，`name_en` 用空字符串。

`computeV2` 之后 `computed.total.amount` 必须是大于 0 的数字。兴趣钢琴这条是 `32*200 + 16*120 = 8320`。列表页读的就是这个总额（`yx-home.js:914`）。

GPT 的测试对四个 `subject` 各兑换一次（或直接调用 `trialDemoPayload` 再走保存），`GET /api/plans/:id` 后用现有 `writeDoc`（`tests/fixtures-v2.mjs`）原样 `PUT` 回去，期望 200，且 `computed.total.amount > 0`。这一步证明种子能过 `prepareV2`，而不是只保证 INSERT 成功。

### 3.5 物料（两份）

`contentDto` 优先读 `article_json`（`src/server/content-document.js:180`）。该列默认是字符串 `null`（`migrations/0025_article_metadata.sql:2`）。现在的 INSERT 不写这一列（`repo.js:2741`），所以即使把 `moments_cards` 放进 `doc_json.article`，读出来的 `article` 也是 `null`。

`trialDemoOps` 插入 `content_items` 时必须同时写 `article_json`，值为 `JSON.stringify(doc.article)`。`doc_json` 继续保存 `prepareContent` 的结果，并带 `trial_demo: true`。修订行 `content_revisions` 保持现在的插法。

两份都先过 `prepareContent`。风格用 `planStyle`：库里没有对应行时，它会返回内置包（`repo.js:3027`）。朋友圈用 `stp_content_coral`，海报用 `stp_content_salon`。`image_id` 全部为 `null`。新机构没有图库种子，不能编造图片 id；编了的话保存会 404（`src/server/content.js:99`）。九宫格因此是文案完整、图片槽为空。老板可以之后从图库补图。

朋友圈：`type: "moments"`，标题「新学期体验课 · 九宫格（示例）」。`article.moments_cards` 九张，模板只能是 `cover|photo_caption|checklist|quote|metric|qr_end`（`content-document.js:13`），上限 9 张（`:16`）。六种各一张，再重复 `photo_caption`、`quote`、`checklist` 凑满九张。每张带 `kicker`、`title`、`body` 或 `items`，`pan_y: 50`，`fit: "cover"`。`blocks` 至少一段 `paragraph` 加一条 `list`，方便编辑器有正文可复制。

海报：`type: "poster"`，标题「春季体验课 · 海报（示例）」。`article` 含 `column`、`event_time`（例如「本周六 10:00 · 限额体验」）、`theme: "stp_content_salon"`、`footer: { qr: true, address: true, logo: true }`。`blocks` 用一条 `quote`、一条 `list`、一条 `paragraph`。文案按学科换主课名称，结构相同。

`scene` 保持 `null`。`status` 保持 `draft`。

### 3.6 `demo_ids` 契约（仍是现有 GET，不新开路径）

`Object.fromEntries(refs)` 会把同一个 `entity` 折成一个字符串（`trial.js:69`）。两份文案不能再这样折。

`GET /api/trial/onboarding` 的 `demo_ids` 改为：

```json
{
  "leads": "<lead id>",
  "plans": "<plan id>",
  "content_items": "<moments id>",
  "content_poster": "<poster id>"
}
```

`content_items` 保持字符串，今天页 `typeof === "string"` 的判断（`v2today.js:509`）继续成立。`content_poster` 是额外的键，由文案的 `type` 区分，不是新的 `trial_demo_refs.entity`。没有海报行时省略这个键，不要给 `null`。`has_demo` 仍是「还有登记行」。

`POST /api/trial/demo` 现在在 `refs.length===3` 时直接返回（`trial.js:72`）。改成按内容判断齐全：一条未删线索、一份未删方案、一份 `moments`、一份 `poster`，并且方案 `version=1`、`status='draft'`、`student_id` 为空、`doc_json` 里 `modules.path.stages` 为空数组时，视为未完成，允许就地升级。

升级规则，写在 `trialDemoEnsure`：

- 线索已存在则不新建，缺了才插。
- 方案 id 不变。仅当 `version=1`、`status='draft'`、`student_id` 为空、阶段数组为空时，替换 `doc_json`、对应 `plan_contexts.doc_json`，并追加一条 `plan_revisions`（`action` 仍写 `trial_demo`）。`version>1` 或阶段非空时不覆盖。
- 已有朋友圈则不覆盖。没有海报则再插一行并登记。
- 登记表仍是 `(tenant_id, entity, entity_id)`。两行都是 `entity='content_items'`。
- 测试里的 `COUNT(*) ... trial_demo_refs` 从 3 改为 4（`trial-invites-169.test.mjs:26`）。

已经开通、手里还是空壳的机构，点现有「重新准备示例」就会走到这次升级。不要另做迁移脚本。

### 3.7 清空：版本可以大于 1，真实客户留下

`POST /api/trial/demo/clear` 路径不变。判定不再看 `version=1`，也不再依赖 `doc_json.trial_demo`。用户第一次在编辑器里保存时，`prepareContent` 会丢掉未知字段（`content.js:93`），`trial_demo` 随之消失，所以它不能当清空条件。

对每一条登记，先决定删业务行还是只摘登记。一个 `db.batch` 里做完。软删仍是写 `deleted_at` 并 `version+1`，和现在一样。`plan_revisions` 有不可更新触发器（`0021_course_plans.sql:33`），清空只软删 `plans`，不改修订。

可软删，必须全部满足：

| 实体 | 条件 |
| --- | --- |
| 线索 | `source='trial_demo'`，`student_id IS NULL`，`phone_enc IS NULL`，`parent_phone_enc IS NULL`，并且不存在仍要留下的方案指向它 |
| 方案 | `status='draft'`，`student_id IS NULL`，`source_lead_id` 仍是这次会一起删掉的示例线索，`share_links` 里没有该 `plan_id` 的任何行 |
| 文案 | `status='draft'` |

以下任一成立就留下业务行，只删除对应的 `trial_demo_refs` 行：

- 线索的 `source` 被改掉（现有测试把来源改成 `真实来访`，`trial-invites-169.test.mjs:48`）。
- 线索已有 `student_id`（「转为正式学员」，`v2t.js:1570-1576`）。
- 线索写入了电话密文。
- 方案 `status` 不是 `draft`，或 `student_id` 已填，或已有 `share_links` 行。
- 文案 `status` 是 `ready`、`copied` 或 `published`。
- 方案还指向一条被留下的线索。这样「来源已改成真实来访」的线索不会变成没有方案的空壳，方案也不会被清掉。

改阶段、改备注、改年级、改方向、改方案标题、改正文、把 `version` 加到 1 以上，都不构成留下的理由。这是老板「点过一次就清不掉」的原因，也是要改掉的行为。

姓名被改掉、来源仍是 `trial_demo`、又没有电话和转正时，清空仍会删这条线索。若产品以后要把「改了姓名」也当成真实客户，需要另定规则。本次不把改名算进去，否则引导里改标题也会被误留。

清空响应在现有 `{ demo_ids: {}, has_demo: false }` 上增加 `kept`。`kept` 是数组，元素为 `{ entity, id }`，只列被留下的业务行。没有留下时是 `[]`。前端 `finish()` 已经会在 `Array.isArray(out.kept)` 时加上「有 N 项已改过，已保留」（`v2today.js:514`），把确认框文案改成与真实规则一致：「来源仍是示例、没有电话、没有转成学员、方案仍是草稿且没发出去的，会清掉。你改过的文字也会清掉。已转正、改了来源、填了电话、发出或分享过的方案会留下。」

`POST /api/trial/demo` 在清空之后仍可再准备一套。现有测试 `:50` 的 `has_demo` 从 false 回到 true 保持不变。

测试必须改写法，不能删用例：

- `:48-49`：来源改成 `真实来访` 的线索，`deleted_at` 仍为空。只把文案 `version+1`、`status` 仍是 `draft` 的那条，清空后 `deleted_at` 不为空。另补一条 `status='published'` 的文案，清空后仍在，并出现在 `kept` 里。
- `:122`：只改方案标题的 `PUT` 之后再清空，方案和线索都应被软删。另补：`UPDATE plans SET status='sent'` 后再清空，方案和线索都还在。

## 4. 分工

两个实现 PR 都从当时的最新 `main` 拉分支，描述不超过 10 行，写自己的 `Closes`。不要互相等审。契约以本文 §1.2、§2 和 §3.6、§3.7 为准。后端先合并时，前端还没有 `content_poster` 就只显示原来的「打开示例文案」。前端先合并时，缺少该键就走「重新准备示例」，不报错。

### 4.1 GPT（后端）

只改：

- `src/server/trial.js`：`trialDemoPayload`、`demo_ids` 组装、`POST /demo` 的齐全判断。
- `src/server/repo.js`：`trialDemoOps`、`trialDemoEnsure`、`trialDemoClear`、`trialDemoRowsSql` 里与「空壳方案是否还算示例」相关的条件。
- `tests/trial-invites-169.test.mjs`，以及一份针对四学科 `PUT` 回环和清空矩阵的测试。可以放在同一文件。

不改 `migrations/`、`src/server/backup-model.js`、`src/server/content.js`、`src/server/plans.js`、`src/server/purge-schema.js`。`article_json` 用现有列，在 `trialDemoOps` 的 INSERT 里写入。

`trialDemoRowsSql`（`repo.js:4`）今天会把「版本为 1、没有学员、来源线索已删」的方案从登记读回里隐藏。升级和清空都要显式读 `trial_demo_refs`，不要只靠这个过滤后的列表，否则空壳方案会从补建视线里消失。

验收前在本地跑 `npm run build && npm test`。Node 与 CI 一致，为 24。

### 4.2 Gemini（前端）

只改：

- `src/tenant/v2today.js`：今天页卡片的按钮和确认文案；挂上教练的打开函数。
- `src/tenant/v2.css`：只追加 `.v-trial-coach`、`.v-trial-target`、`.is-keyboard`。不改 `.v-head`、`.v-tabbar` 规则块。
- `src/tenant/v2t.js`、`src/tenant/yx-home.js`、`src/tenant/yx-content.js`：消费 `__yxtTrialOpen`，并在 `source==="trial_demo"` 时显示「示例咨询」。
- `src/tenant/yx-settings.js`：主色字段下增加四个色块按钮，写入已有的 color input。
- `tests/e2e/trial-onboarding.spec.mjs`：按 §1.4 改品牌段并加编辑器条的命中测试。

不改 `src/tenant/app.js` 的 hash 正则和 `navigate`。不改 `src/server/`。教练脚本放在现有租户文件里，不新依赖。

E2E 无 ffmpeg 时 `recordVideo` 会失败（`docs/agents/README.md`）。本地可以临时避开，不要把这个改动提交。

## 5. 红队验收清单

实现 PR 上逐条核对。未做到的不要写成通过。

1. 主管兑换后，`students`、`lessons`、`lesson_participants`、`packages`、`package_transactions`、`student_payments`、`teacher_payments` 行数仍为 0。`trial_demo_refs` 为 4。线索 `phone_enc` 为空，`source='trial_demo'`。
2. 四个注册学科各一条：`GET` 方案的 `modules.path.stages` 至少 3 段，课程行至少 2，`computed.total.amount > 0`，`student_id` 为空。同一文档 `PUT` 回环为 200。
3. `GET` 朋友圈的 `article.moments_cards.length === 9`，海报 `type==="poster"`，两份 `status==="draft"`。`article` 来自 `article_json`，不是 `null`。
4. 文案和方案标题各保存一次（`version>1`，状态仍是草稿）后，`POST /api/trial/demo/clear` 把这两行和示例线索都软删。`share_links` 仍为 0。
5. 把线索 `source` 改成其他值，或写入 `phone_enc`，或 `student_id` 非空：清空后该线索还在，响应 `kept` 含它。指向它的草稿方案也还在。
6. 方案 `status='sent'`，或存在 `share_links` 行，或文案 `status='published'`：清空后这些行还在，登记行被删，`has_demo` 在没有剩余登记时为 false。
7. 教务会话对 `GET /api/trial/onboarding` 和 `POST /api/trial/demo/clear` 仍是 403。其他机构的会话仍是 404 或 `{is_trial:false}`（现有 `:138-140`）。
8. 并发两次 `POST /api/trial/demo` 不产生第二套线索和方案（现有 `:104-109` 的不重复断言保留，计数按 4 行登记理解）。
9. 手机 390×844：底栏五个标签的中心点不被教练条挡住；取色器是色块和 `type=color`，页面上没有「引导主色」文本框。编辑器里「保存」按钮中心点不被教练条挡住。聚焦输入时教练条隐藏，键盘收起后回来。
10. iPad 834×1194 与 1194×834：教练在内容列，不盖住 `.v-side`。1440×900 回归今天页引导卡的位置和宽度。
11. 示例 id 被软删后，引导按钮进入对应列表，不白屏，不自动补建，直到人点「重新准备示例」。
12. 两台设备：一台 `PATCH` 步骤后，另一台点「下一步」得到 409，并显示「另一台设备刚更新了进度，已按最新的显示」。
13. 种子文案和方案正文不含「包过」「保录」「100% 合格」「第一」「最好」，也不含 11 位手机号。
14. `npm run build && npm test` 通过。不跳过、不删除既有用例。`SCN-177` 登录用例不改。

## 6. 待确认

- 生产 D1 的迁移台账。本文不连接生产，也不新增迁移。实现若发现 `article_json` 列不存在，应停下来开 `needs-claude`，不要在应用代码里猜。
- 只改了示例姓名、其余仍是 `trial_demo` 且无电话无转正时，清空会删掉它。见 §3.7。
- `meta.consultant_id` 写入主管 id 之后，第一次 `PUT` 是否 200，以 §3.4 的回环测试为准。
- 部分内置浏览器没有 `visualViewport`。那些环境里教练条不会随键盘上移，输入框靠页面自己的滚动。

## 7. 本文不做什么

不改业务源码、迁移、工作流和部署。不新增 API 路径。不把步骤扩成五步。不把实体 id 写进 hash。不恢复示例学员、示例课和成长报告草稿。不自动调用 AI。不把价目表课程 id 硬编进种子。
