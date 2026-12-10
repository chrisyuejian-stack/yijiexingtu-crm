# Track B UI 对标：学员 / 教师 / 财务 / 设置 / 待办 / 抽屉

只读对照。本仓 `origin/main` `8a123e0`（`8a123e08372872d7972053ae04b96eefa2d786f6`）。参考仓 `chrisyuejian-stack/Codex-GPT` `edbda2d`（`edbda2da3df3377a93878990d6b261191a1ca201`，`src/tenant/fq-*`）。未开浏览器，像素级观感标「待确认」。Track A（`fq.css` 外壳、通用抽屉框、今天页、课表、线索壳）不在本单。

图例：`CSS` 只加页内类、不改文案与接口；`DOM` 要改节点但仍走现有接口；`GPT` 缺字段或接口，前端须降级。

## 0. 文件对照（Issue 名单与实际入口不一致）

| Issue 点名 | 实际入口 | 不要改 |
|---|---|---|
| 学员 `v2s.js` / `c2.js` / `v2p.js` | 名单+详情在 `v2p.js` `studentList` L118、`studentDetailView` L224。`c2.js` `studentBlocks` L775 只在抽屉里。`v2p.js` L743：容器在 `.ui-sheet` 内仍走旧 `studentsPage`。 | `v2s.js` 是班级与固定排课，不是学员名单。 |
| 教师 `v2t.js` / `v2pay.js` | 名单+详情在 `v2p.js` `teachersView` L760、`teacherDetail` L908。课酬标准仍 `pageHooks.rates`。 | `v2t.js` 是续费/补课/线索/点名/跟进。`v2pay.js` 是缴费分配抽屉。 |
| 学员端/教师端壳 | `fq-student.js` / `fq-teacher.js` 对 `v2m.js`（`.v-personal` L48）。 | 不要把端壳写进 `v2t.js`。 |
| 财务 `v2f.js` / `v2pay.js` / `v2m.js` | 后台在 `v2f.js`（收款 L146、课酬 L401、报表 L792）+ `v2pay.js` 抽屉。 | `v2m.js` 只有学员端课时数字 `.v-m-pkg-num`。 |
| 设置 `yx-settings.js` / `yx-home.js` / `app.js` | 基本设置壳 `v2a.js` `institution` L307。艺界分页由 `yx-home.js` `yxNavRework` L22 注册。区块在 `yx-settings.js`。`app.js` `settingsPage` L3583 是被包进去的旧页。 | `yxSettingsSections()` 现返回 `[]`（`yx-settings.js` L62），不要按旧 8 页签理解。 |
| 待办 `v2a.js` | 不在 `v2a.js`。分页在 `v2t.js`（点名 L722、跟进 L756）。今天页拼装在 `v2today.js` `load` L61，稍后写 `localStorage` `v-today-snooze` L26。 | `v2a.js` 是账号、机构设置、操作记录。 |

## 1. 学员与教师

| 页面/组件 | 现状差距 | 迁移 | 风险 / E2E |
|---|---|---|---|
| 学员名单筛选+行 | 数据已齐：`c2/students`、`c2/students/counts`、`balance`/`package_count`/`course_names`/`same_name_count`/`grade`（`v2p.js` L69–185，服务端 `rebuild.js` L41–84）。筛选同为在读/已用完/快用完/全部。差距是皮：本仓 `.v-list` `.v-filter-chip` `.v-list-row` `.v-avatar-mark` `.v-list-tail`；枫琴 `.fq-st-split` `.fq-st-chip` `.fq-st-row` `.fq-st-av` `.fq-st-bal`，选中行左侧 3px 紫条（`fq-students.css` L65–66）。搜索文案本仓「姓名、家长」（`v2p.js` L124），枫琴「搜索姓名、家长、手机尾号」（`fq-students.js` L114）。 | `DOM`：在 `v2p.js` `studentList` 换类名与余额「课时/已用完/快用完」拆行（`fq-students.js` L183–194）。筛选逻辑与 `data-count-key` 保持。文案可后改。 | `tests/ui-v2.test.mjs` L352 锁死 `.v-list-rows` 替换。`tests/p4/modal-budget.mjs` L70 用 `.v-ptabs`。改选择器必须同改测试。按钮「编辑档案」「＋ 课时包」「生成课表图」保持原文（同文件 L86）。 |
| 学员详情头卡+KPI+页签 | 本仓头是 `.v-detail-head.v-panel` + 独立 `.v-kpis`（`v2p.js` L242–392）。枫琴桌面 `.fq-st-profile`，顶上 3px `.fq-st-profile::before` 彩带（`fq-students.css` L86）；手机 `.fq-st-hero` 把四个数字嵌进头卡（`fq-students.js` L434–463）。页签本仓多「家长 / 课程方案 / 成长报告」（`v2p.js` L401–405），枫琴没有。枫琴多「学生视角」整页（`fq-students.js` L955）。「更多」本仓是按钮进 `c2.js` `studentBlocks` 抽屉（`v2p.js` L595）；枫琴把 blocks 画在页签里（`fq-students.js` L230）。`/blocks` 本仓已有（`rebuild.js` L103）。 | `DOM` 头卡与手机英雄区。页签**保留**家长/方案/报告。学生视角见 GPT 行，没接口就不要加按钮。不可排时段可继续抽屉，不必先改成页签。 | `aria-label="学员资料分页"` 两边都有，可留。不要删「家长」「课程方案」「成长报告」文案。手机快捷条本仓 `.v-quick`（`v2p.js` L607）。 |
| 学员新建/编辑抽屉 | 两边都是 `recordForm` → `dialog.business-drawer` + `form.v-std-form`（本仓 `app.js` L1609、L2749）。分组本仓「家长端与 AI」「收费与备注」（`FORM_LAYOUT` L2756–2760）；枫琴改成「学员端与 AI」+「收费方式」分段按钮，提交值仍是 `billing_mode`（`fq-students.js` L49–104）。字段 `nickname`、`parent_consent_media`、`billing_mode` 本仓已有。 | `CSS` + 小 `DOM`：给 `business-drawer` 加类，分段按钮盖在原 `<select>` 上，**不要换提交字段**。英文 `<em>New student</em>`（`fq-students.js` L66）白标不必做。 | 抽屉标题若从「新建学员」改掉，会影响按对话框名找按钮的测试。保存按钮文案不要改。 |
| 教师名单+详情 | 数据已齐：`c3/teachers` 含 `week_count`、`course_names`、`subjects`、`employment`（`repo.js` L5067）；详情用 `data/teachers/:id`、`finance/payroll`、`finance/rates`、`c2/students` 的 `teacher_names`（`v2p.js` L908–926）。布局同为左名单右详情。枫琴多头卡彩带 `.fq-tp-hero::before`（`fq-teachers.css` L99）、统计卡图标、课表按日分组。本仓 KPI 文案「负责学生」（`v2p.js` L1004），枫琴「在读学员」。 | `DOM` 换 `.fq-tp-*` 皮，接口不动。按钮保持「＋ 新建教师」「编辑资料」「导出课表图」「给他排课」「删除教师」。 | `modal-budget.mjs` L87 锁「＋ 新建教师」。空态「没有符合条件的教师。」（`v2p.js` L862）若改成「老师」要改断言处。 |
| 教师编辑抽屉 | 本仓 `recordForm("teachers")`，字段 name/status/employment/phone/subjects/show_in_timetable（`app.js` L2764）。枫琴自绘 `UI.drawer` 并 `view.footer` 放「取消 / 保存老师|新建老师」（`fq-teachers.js` L491–647），另提交 `campuses`。 | 见 GPT。在字段落地前用现有 `recordForm`，只 `CSS` 盖 `dialog.business-drawer`。不要写死「杭州校区」。 | 新建按钮文案保持「＋ 新建教师」，不要改成「新建老师」，否则 `modal-budget` 对不上。 |
| 教师端 / 学员端壳 | 枫琴整页品牌：`.fq-logo` `aria-label="fantasme 枫琴国际艺术"`，标题「枫琴教务中心 · 老师/学员」（`fq-teacher.js` L60、L159；`fq-student.js` L75、L342、L666）。本仓 `v2m.js` 用机构壳 `.v-personal`。 | **不要移植这两份壳的文案和 Logo。** 若要对齐信息架构（今天/课表/点评/我的），`DOM` 只换 `v2m.js` 导航，名字用 `brand.display_name`。色用 `--theme`。 | `balance.spec.mjs` L95–98 锁 `.v-m-pkg-num strong` 文本 `10/2/8`。学员端课时块选择器与数字格式不能改。 |

## 2. 财务、设置、待办

| 页面/组件 | 现状差距 | 迁移 | 风险 / E2E |
|---|---|---|---|
| 财务概览 | 枫琴在财务分组最前加「概览」：月份切换、四步结账（销课 `pending_count`、收款 `metrics.unresolved`、课酬、提交锁定）、确认收入/实收、近 6 个月（`fq-finance.js` L54–120、L393）。这些读数本仓已有：`c3/report` 的 `pending_count`（`v2f.js` L869）、`c3/receipts` 的 `metrics.unresolved`（`repo.js` L5036–5040）、`finance/payroll`、`finance/settlement`。本仓没有这一页，报表在 `reports` L792，收款分页在 L185。 | `DOM` 新概览页，只读现有接口，写入仍走 `v2pay.js` `payForm` 与原结算按钮。旧路由 `#finance-reports`、`#finance-income` 保留。 | `finance-helpers.mjs` L17 与 `modal-budget.mjs` L103–108 锁「＋ 登记缴费」「确认登记缴费」「预收余额」「兑换课时包」「退款 / 调整」。概览可以加按钮，不能改这些原文。`.v-pay-sum`、`.v-pay-balance-top strong`、`.v-pay-new` 是 `v2pay.js` 结构，换皮不要改类名或金额格式。 |
| 财务二级表 | 本仓已是 `.v-fin-bar` + `.v-table` / `.v-fin-table`。枫琴 `.fq-fin-tbl` 是同一批数据的卡片表。 | `CSS` 盖 `.v-fin-table` 即可。待收款、待核对、预收余额三个分页的 `aria` 与按钮留在 `v2f.js` / `v2pay.js`。 | `modal-budget.mjs` L70 用 `[aria-label="收款分页"]`。 |
| 机构设置壳 | 枫琴左侧 7 区：总览、账号与权限、机构与品牌、课程与教室、教务规则、系统、数据与备份（`fq-settings.js` L1–11）。本仓基本设置是 `v2a.js` 的 `.c3-settings > nav`（机构信息/缺勤/教师与学员端/课表视图，L301–326），艺界项在 `yx-home.js` L51–65：机构档案、品牌与图库、成长报告维度、AI 用量、学科模板、修改卡片、报价课程、阶段与节点。主色来自 `renewal-brand.theme_color`，缺省 `#2B4C7E`（`v2a.js` L345）。 | `DOM` 只重排导航与总览卡片，区块仍调用 `yxsBrandEditor`、`yxSettingsPage`、`accountsV`、`logsV`。系统名用机构 `display_name`，禁止写成「枫琴教务中心」（`fq-settings.js` L670、L786）。角色表不要加本仓没有的 `external_consultant`。 | `tests/ui-v2.test.mjs` L393 锁 `.c3-settings > nav` 与 `.c3-settings.is-hoisted`。`modal-budget.mjs` L92「＋ 新建员工账号」。 |
| 待办收件箱 `.fq-todo` | 枫琴一个收件箱：`GET todo/inbox`、`POST todo/snooze`，类型 attendance/lead_followup/renewal/makeup/student_followup/payment_check，分组已逾期/今天/本周晚些时候/更晚（`fq-today.js` L4–31、L715–917）。本仓没有这两个路径。现况是 `v2t.js` 分页 + `v2today.js` 客户端拼 `c2/home`、`c2/unchecked`、`c2/followups`、`c2/makeups`、`todo/summary`，稍后只存在本机 `localStorage`。 | **GPT 先补收件箱**，Gemini 再画 `.fq-todo-cols`。在接口落地前不要删 `v2t.js` 分页，也不要把 `localStorage` 稍后说成已同步。Track A 的今天页统计卡不要在本单重做。旧地址 `todo-unchecked` / `todo-makeup` / `todo-followup` / `todo-renewal` 必须仍能打开。 | `helpers.mjs` L68、`makeup.spec.mjs` L37 导航 `/^待办/` → `todo-unchecked`。`attendance.spec.mjs` 点「待办」。`modal-budget.mjs` L82–96：「修改规则」「安排补课」「＋ 新增跟进」、文案「老师已提交、等确认」「确认并生效」。收件箱可以预选类型，这些按钮原文要留在对应类型下。 |

## 3. 抽屉兼容

本仓 `UI.drawer`（`src/ui/components.js` L2001）建在 `overlay` 上，DOM 固定为：

`dialog.ui-overlay.ui-overlay--drawer.ui-c1-drawer` > `.ui-overlay-mask` + `section.ui-sheet` > `header.ui-sheet-header`（`h2.ui-sheet-title` + 关闭）+ `.ui-sheet-body` + `footer.ui-sheet-footer`。

`subtitle` 是 body 里第一段 `p.ui-muted`（L2012），不在 header。`.ui-sheet` 已是纵向 flex，footer `flex: none`（`components.css` L656–726），空 footer 隐藏。这就是吸底栏，不必另做 `position: sticky`。

| 枫琴钩子 | 是否兼容 | 做法 |
|---|---|---|
| `.fq-drawer-row` / `.fq-drawer-list`（`fq-today.css` L581–594） | 兼容。只是 body 里的行，不替换 sheet。 | `CSS`。用于已推迟、已完成跟进、批量续费。依赖收件箱数据，见 GPT。 |
| `dialog.fq-sc-drawer` / `.fq-sc-lesson-drawer`（`fq-schedule.css` L5、L271–296） | 兼容：给现有 `dialog` 加类，改 header 左边线、body 分区 `.fq-sc-dr-sec`、footer 底色。 | **Track A。** 本单不重做课表抽屉。分区卡片是 body 内多包一层，按钮仍进原 footer。 |
| 学员 `dialog.business-drawer.fq-st-drawer-on`（`fq-students.js` L59–63） | 兼容。标题节点仍是 `.ui-sheet-title`。 | `CSS` + 分段控件。不要 `replaceChildren` 掉关闭按钮。 |
| 教师 `dialog.fq-tp-dr`，footer 自绘按钮（`fq-teachers.js` L492、L647） | DOM 兼容，字段不兼容（`campuses`）。 | 字段落地前不要换掉 `recordForm`。 |
| 线索 `dialog.fq-ld-dr`（`fq-leads.js` L629、L866） | 兼容，仍是 `UI.drawer`。 | **Track A。** 本单只记录：线索回访吸底按钮在 `view.footer`。 |
| 财务缴费 `v2pay.js` 多个 `UI.drawer` | 已是同一套 sheet。枫琴概览不另做财务详情抽屉。 | 保持 `.v-pay-*` 与按钮原文。 |

白标：彩带是 `--fq-ribbon: linear-gradient(90deg,#7a3fc0,#e8352e 55%,#f6a54a)`（`fq.css` L24），并用于 `.fq-st-profile::before`、`.fq-tp-hero::before`、`.fq-tp-dark::before`。`--fq-violet:#6a35b8` 与 `#5a2ba0` 写死在各页 CSS。本仓机构色是 `--theme`（`yx.js` L47，`app.css` L2 默认 `#2b4c7e`）。迁移时把强调色写成 `var(--theme, var(--ui-primary))`。彩带若要留，只能做 2px 中性分隔，或由 `--theme` 派生，禁止把紫红橙渐变写进多租户默认主题。`.fq-logo`、`fantasme`、`枫琴教务中心`、`Student Portal`、`Teacher Portal`、`杭州校区` 全部不移植。

## 4. 交给 GPT 的缺口（其余布局可降级）

| 缺口 | 依据 | 降级 |
|---|---|---|
| `GET /api/todo/inbox`、`POST /api/todo/snooze` | 本仓 `src/` 无这两条路径。现有只有 `todo/summary`（`worker.js` 登记，`tools.js` L279）。 | 维持 `v2t.js` 分页 + `v2today.js` 本机稍后。不要假装已云同步。 |
| `GET/PUT /api/c3/students/:id/student-view` | 本仓无 `student-view`。 | 学员详情不加「学生视角」。`fq-student.js` 端内预览整页不搬。 |
| 教师 `campuses` | 本仓无此字段。教室 `locations.campus` 已有（`app.js` L2640、L2777）。枫琴用「杭州校区」当占位（`fq-teachers.js` L562–589）。 | 教师表单不加校区多选，直到 GPT 定字段与权限（外部顾问按校区过滤本仓也没有 `external_consultant`）。 |
| 教师端/学员端品牌资源 | `fq-logo` 是枫琴字标，不是机构 logo。 | 用现有 `renewal-brand` / `--theme`。 |

已核对、**不必**为 Track B 新开接口：学员列表与 counts、history、blocks、facts（含 `debt_units`/`paid_amount`/`due_unresolved`）、`teacher_names`、`c3/teachers.week_count`、`c3/report.pending_count`、`c3/receipts.metrics.unresolved`、课酬 payroll、机构 `theme_color`/`login_bg`。

## 5. 分工与未验证

- **Gemini**：`v2p.js` 学员/教师皮；`v2f.js` 财务概览；`v2a.js`+`yx-home.js` 设置导航重排；抽屉只加 class。待办收件箱等 GPT 契约后再做。`v2m.js` 只做结构，不引枫琴品牌。
- **GPT**：上表三件。接口先写在 Issue 里再改前端。
- **不要动**：`v2s.js`（班级）、Track A 的今天/课表/线索壳、`migrations/`。
- **待确认**：未在浏览器量过窄屏折行与彩带对比度；Codex 服务端是否真的持久化 `campuses`（本次只检出前端提交体，参考仓未拉 `src/server`）。
