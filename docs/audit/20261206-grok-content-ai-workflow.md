# 营销物料空白新建与 AI 助手线性工作流（Grok 独立审查）

基线：`main` `e834bb2`（Issue #142 指定的同一提交）。只读业务源码，本文件是第二方案，不改 `src/`。

验证：Node 22.23.5 用 `vm` 载入 `src/tenant/yx-content.js`，打桩 `document` 后直接调用纯函数。没有登录机构，没有请求真实模型，没有在浏览器里点保存。控制流结论来自源码顺序；活模型时序放在文末「待确认」。

三条用户现象都成立，但不是同一个根。空白正文是入口和渠道归一化写进去的；大纲不能覆盖是插入函数只追加；生成后还要下拉，是结果画在大纲下面且滚动被钉回原处。成功之后仍弹出「不计次数」，来自同一次点击里的后续失败，或另一条仍在飞的请求失败，不是同一次成功响应又把自己标成失败。

## 根因

### 1. 新建带正文，编辑器里没有空白

服务端允许空正文。`prepareContent`（`src/server/content.js` 的保存走 `src/server/content-document.js` 154–173 行）对 `blocks` 默认 `[]`，标题缺省才写成「未命名内容」。空文档能保存。正文是前端在进编辑器之前或第一次绘制时写上的。

四条入口：

| 入口 | 位置 | 实际写入 |
|---|---|---|
| 列表「从四大核心视觉渠道模板开始」 | `yx-content.js` 714–744 行 | 点击即 `POST /api/content`，`title`、`blocks`、`article` 全是 `YXC_STARTERS`（146–260 行）里的示例长文。没有空白按钮。 |
| 列表场景卡「带入结构起草」 | 780–796 行 | `yxcSceneStarter`（418–499 行）。春季测评 × 公众号得到导语 + 两级标题 + 两段「在此补充…」。朋友圈额外 4 张宫格（cover / checklist / photo_caption / qr_end），文案是「每一次认真投入的练习…」。 |
| 「＋ 新建内容」抽屉 | 525–633 行 | `useStarter` 默认 `true`（530 行）。渠道卡片的点击直接 `launch`（611–616 行），勾选「同时带入该渠道示例章节与文案」时带上 `YXC_STARTERS` 的标题和块。只有先取消勾选再进，才把 `blocks` 留空。 |
| 编辑器内 | 1008–1037、1221–1231 行 | 无 id 时若 preset 带了 `blocks` 或 `title`，`dirty = true`。顶栏「更多」只有改状态和删除，没有「清空」或「再开一篇空白」。 |

渠道第一次绘制还会把「空」填满，并且记进撤销基线，撤销回不到空：

- 朋友圈。`yxcRender` 在初始化撤销栈之前调用 `yxcMomentsEnsureCards`（1153–1161 行）。卡片数组为空时，2413–2424 行塞进招生 6 宫格 `YXC_MOMENTS_SUITES[0]`，文案来自 `yxcMomentsDefaultCard`（2218–2280 行）。`vm` 对 `{type:'moments', blocks:[]}` 的结果是 6 张卡：封面「唤醒热爱 · 见证每一次成长蜕变」、清单「为什么家长放心选择我们」、实拍、数据「限 12 席」、家长口碑、扫码。`yxcMomentsSync` 再写成 1 个 paragraph 加 6 个 list。`yxcHistInit` 在这次写入之后才拍照，撤销栈里没有空文档。
- 小红书。同一处对非 canonical 文档调用 `yxcXhsParse` + `yxcXhsSync`（1156–1158、2624–2752 行）。空 `blocks` 被解析成一张「核心亮点速览」，两条「点击直接修改第…条干货要点」，配文是「把家长们最关心的重点整理在上方图卡里啦…」加默认话题。同步后 6 块（divider、标题、列表、divider、「小红书配文」、段落）。同样落在撤销基线里。
- 海报。空块可以留下来，空态在 3727–3730 行。一旦在空文档上切换版式，`yxcSwitchPosterLayout`（2049–2068 行）看到 `blocks.length === 0` 就写入邀请函的导语、流程表和「烦请长按二维码…」，或海报的导语加三条卖点。`vm` 已跑通这两次切换。
- 公众号。归一化不造块。取消示例勾选后可以是空画布。列表模板卡和场景卡不会走这条路。

保存还会改标题。`yxcSave` 5241–5244 行在标题空白时写成「渠道 · 场景 · 月-日」，再 `POST`。用户还没写字，库里已经是一篇有标题的草稿。

### 2. 大纲不能覆盖，新旧叠在一起，落点不明确，跨渠道被拆开

助手不改文档。`yxcRun`（1056–1068 行）只把返回放进 `st.results`，大纲动作额外把 `st.outline` 换成新的 `sections`。画布要等用户点结果卡上的按钮。

大纲按钮写的是「插入小标题」（4988–5007 行），不是覆盖：

```javascript
for (const s of p.sections || [])
  if (!doc.blocks.some((b) => b.type === "heading" && b.text === s.title))
    doc.blocks.push({ type: "heading", text: s.title, level: 2 });
```

标题字符串不完全相等就追加到文末，旧标题和旧段落都留着。`vm`：模板块「科学的阶段成长体系」+ 新大纲「导语 / 阶段目标」→ 文末多两个标题，模板段落仍在。比较用 `===`，`yxcSectionDone`（1084–1087 行）用 `trim()`，同一标题差一个空格时，一边算已有、一边算未写。

「填入」走 `yxcInsertSection`（5505–5514 行）：

- 找到标题完全一致（trim 后）的 heading，把新块插在该节下一个 heading 之前，不删除旧段落。`vm`：「阶段目标」下已有「旧段落，不要被盖掉」，填入后再加「新生成的正文」，两段并列。
- 找不到标题（模板标题和大纲标题通常不同）就 `push` 到文末。`vm`：模板三段还在，文末才是「阶段目标」和「新章节」。
- 不设置 `st.sel`。`yxcAdopt` 之后整页重绘，中间栏滚动恢复到填入前（1146–1148、1257–1264 行）。新块在文末或某一节的底部，画面停在原处。

「已写」只认「同名 heading 后面紧跟一个非 heading」（1084–1087 行）。模板章节标题对不上新大纲，行上继续显示「生成」。`生成下一节` 和「剩余 N 节一起生成」（4700–4708 行）会把这些节再生成一遍，填入时继续往后堆。

四个渠道共用 heading / paragraph 块，绘制时再拆：

| 渠道 | 助手入口 | 写入后发生的事 |
|---|---|---|
| 公众号 | 大纲 + 按节生成（4836–4872 行） | 只追加标题或插到节尾。`versions` 的「用这个版本」（4959–4975 行）会把全文换成 `yxcParas` 的段落，标题结构消失。 |
| 朋友圈 | 没有大纲卡。主按钮是按宫格填词，另有「一键起草三版文案」（4829–4834 行） | 填词直接改卡片（2501–2620 行）。三版文案只把整段文字交给 `yxcMomentsSync` 当配文，六张卡的旧标题、清单、口碑仍在。切到朋友圈时 `yxcMomentsNormalize`（2120–2185 行）把 heading 收进配文、把 list 收成一格一条。 |
| 小红书 | 「一键起草全篇」走 `versions`（4873–4877 行） | `doc.blocks = yxcParas(v)` 后，下一次绘制若没有三级标题「小红书配文」，`yxcXhsSync` 按 2 或 3 条一页拆开，并补默认配文和 `#艺术启蒙 #少儿美育 #体验课预约`。文章结构变成另一套图卡。 |
| 海报 / 邀请函 | 同样走 `versions` | 海报画布按导语、列表、流程表排。`yxcParas` 只有 paragraph。版式切换在块为空时再灌一套固定文案（2049–2068 行）。 |

服务端不负责落点。`contentChannel`（`ai-context.js` 8–18 行）只给模型一段 guidance 和必选标题。`filterAi`（`ai-filter.js` 412–428 行）发现返回的大纲缺了这些标题，就按原文字再 push 一节。没有 `slot`，没有 replace / insert，AI 路由不写 `content_items`。客户端用标题字符串对上这套「公众号式章节」，朋友圈、小红书、海报再各自拆一遍。

### 3. 大纲行上的「生成」没有原地结果，成功后仍可能弹出不计次数

点某一节的「生成」（4868 行）调用一次 `yxcRun(st, "section", {section_key}, …)`，不传 `fresh`。进行中，`yxAiButton`（`yx-ai.js` 97–109 行）把该按钮改成「AI 生成中…」。成功后 `yxcRun` 把建议插到 `st.results` 头部并 `rerender()`。

重绘把整个对话框 `replaceChildren`（1181 行）。结果卡由 `yxcResults` 画在大纲卡片之后（4879 行），也就是语气、资料、大纲的下面。`.yxv-ai-body` 的 `scrollTop` 被设回点击前的值（1259–1264 行，下一帧再设一次）。大纲行仍是「生成」：`yxcSectionDone` 要等用户「填入」之后才变「已写」。用户看到的还是原来的行，生成的段落在面板下半部。

「不计次数」这句是失败文案，不是成功响应上的第二句。

- 服务端非成长类失败统一 `fail(502, "AI暂时无法完成请求，请稍后重试，本次不计次数", timeout ? "ai_timeout" : "ai_unavailable")`（`ai.js` 264–270 行）。响应体是 `{error: 句子, code: 机器码}`（`worker.js` 1188–1198 行），没有 `message`。
- 客户端 `yxAi`（`yx-ai.js` 66、75 行）在没有 `data.message` 时读 `data.code`。`ai_unavailable` 显示「AI 暂时没能完成，本次不计次数。请稍后再试一次。」`ai_timeout` 显示「AI 写得比较久没完成，本次不计次数。…」。对当前响应形状，`vm` 得到的就是这两句。轮询条件 `code === "in_progress"` 也能对上。
- 同一次 `yxcRun` 只有在 `yxAi` 返回之后才写入 `st.results`。单次「生成」若返回 200，这次点击的 `catch` 不会再弹这句。若返回 502，结果卡不会从这次响应画出来。

能同时看到「新卡片」和这句提示的路径：

1. 「一键起草全篇」（4837–4846 行）和「剩余 N 节一起生成」（4704–4707 行）顺序 `await`。前几节已经 `rerender` 出卡片（仍在折叠线下面），后面一节 502 时，整个按钮的 `catch` 弹不计次数。前面的卡片还在，后面的节不再跑。没有按行的失败状态。
2. 飞行中的按钮会被另一次重绘换成新的「生成」。语气、页签、渠道、场景都会 `rerender()`（4631、4644、4772、4796 行）。`yxcRun` 不记录进行中的作业，也不看 `st.closed`（990–993 行只给别的定时器用）。旧请求继续；新按钮可以再发一条。服务端同时最多 2 条 pending（`ai.js` 177 行，`repo.js` `aiAcquire` 2744 行），第三条是「同时最多进行两个AI请求」。两条都在飞时，先完成的把卡片画出来，后失败的弹不计次数。后完成的大纲还会覆盖 `st.outline`（1067 行），没有「以最后一次点击为准」。
3. 计次已经扣下，仍告诉用户不计次。`aiFinish`（`repo.js` 2761–2766 行）把 hold 结成 `settled` 并给 `ai_quota_daily.used + 1`。`catch` 里只有成长类会在 `status === 'done'` 时改回放（`ai.js` 265 行）。内容类直接 `aiFailure`。`aiFailure`（2769 行）看到 hold 不是 `held` 就返回，请求保持 `done`。然后仍 `fail(502, …本次不计次数)`。同一幂等键上另一个还在等 409 的调用，会在下一轮拿到 `done` 回放并把卡片画出来；先收到 502 的那次弹toast。这条是源码顺序，本次没有让 `aiReplay` 抛错做活体验证。

幂等键按 `route + JSON.stringify(body)` 复用（`yx-ai.js` 33–36 行），终态才删除（74 行；`rate_limited` 保留）。节的「生成」不传 `fresh`，相同 body 会撞上同一键：第二个调用得到 409 `in_progress` 并轮询，最多约 60 次 × 2.5 秒。`finished.lost` 也用这个 `in_progress`（`ai.js` 262 行），丢失方会继续等一个可能已经失败或被接管的请求。网络错误重试 3 次（48–55 行）是对的；它和上面的第二次点击不是一回事。

`yxcRun` 在调用模型前，若无 id 或 `dirty`，先 `yxcSave`（1057、5239–5265 行）。保存成功会先弹「已保存」。示例正文先落库，模型失败后再弹不计次数。画布上仍是那篇示例，看起来像「内容已经有了，AI 却说不能用」。

## 其他边界

- `const code = data.message ? data.error : data.code`（`yx-ai.js` 66 行）今天能工作，是因为响应没有 `message`，机器码在 `code`，句子在 `error`。一旦错误体带上 `message`，`code` 会变成那句中文，409 不再轮询，`YXAI_ERR` 也对不上。不要改成读 `data.error` 当机器码。
- 大纲快速档时限 45 秒，节 / 三版 / 改写 / 宫格填词是 120 秒（`ai-policy.js` 3–5 行）。一键全篇是 1 次大纲加 N 次节，串行，总时长随节数涨。任一步超时都走上面的 502。
- 朋友圈填词在成功后直接改画布并弹成功（2620–2621 行），不经过「填入」。和大纲的「只出建议」是两套交互。404 才回退到 `rewrite`（2522–2550 行）；502 不会回退。
- 切换渠道清空 `st.results`（4778、1345 行），不清 `st.outline`。回到公众号时，大纲还是上一渠道的章节，画布已经是朋友圈或小红书拆过的块。
- AI 路由不写业务文档，这块没有越权写库。建议 id 仍要在保存时被 `contentSuggestionIds` 核对（`content.js` 101–102 行）。第二方案不要让模型响应直接 `PUT` 文档。

## 第二方案：空白新建，按槽位分步落笔

目标是一条能看懂的线：先有一张真的空画布，助手每次只推进当前这一步，写入画布必须再点一次，并且点之前就写明写到哪。不要在四个页签底部堆结果卡，也不要靠标题字符串猜测结构。

### 空白和示例分开

新建只有三种显式入口，默认是第一种。

1. 空白。不带 `YXC_STARTERS`，不带 `yxcSceneStarter`。`blocks` 为 `[]`。朋友圈 `moments_cards` 为 `[]`。小红书不跑「补默认干货」。海报不在空文档切换版式时灌文案。
2. 用这套示例。保留现在的四张模板卡，按钮写「使用示例」，不要写成唯一的新建。
3. 按场景起草。保留场景卡，按钮写「带入该场景结构」，正文仍由 `yxcSceneStarter` 来，但和空白并列，而不是点一下就创建。

抽屉里渠道卡片只负责选中。进入编辑器的是底部主按钮，默认「空白进入」。示例勾选默认关闭，打开后主按钮改成「带着示例进入」。

编辑器顶栏增加「清空为空白」。确认后：记一笔撤销，再把块、大纲、结果卡清掉，并打上空白标记。空白标记要让下面三个函数在标记为真时直接返回，不要补营销文案：

- `yxcMomentsEnsureCards` 不再套用招生 6 宫格。空白是 0 张卡，用户点「＋ 实拍图 / ＋ 亮点字卡」再长出来。
- `yxcXhsParse` / `yxcXhsSync` 不再发明两条干货和默认话题。空白是一张空的封面页加空配文。
- `yxcSwitchPosterLayout` 只改 `type` 和风格包，不在 `blocks.length === 0` 时写入导语和流程表。

撤销栈在写入示例或默认卡之前拍照。现在是先填满再 `yxcHistInit`，所以撤销回不到空。空白文档的第一张快照必须是空的。

`yxcSave` 不要在标题为空时拼「渠道 · 日期」。交给服务端已有的「未命名内容」（`prepareContent` 167 行）。不要为空白加列、不要新迁移。

### 助手改成一条步进，结果留在当行

右侧不再把「起草 / 改写 / 核对 / 配图」的结果都堆在滚动区底部。主线是一条列表，每一行自己带状态：`idle`、`running`、`ready`、`placed`、`failed`。状态放在 `st.ai.job` 和每一节上，重绘之后还在。

1. 意图。一句话、语气、长度、勾选资料。这一步不写画布。
2. 大纲。只对当前渠道的槽位出清单（见下表）。生成中，大纲区显示「正在写大纲」，按钮禁用。返回后就地列出各槽位，不追加标题到画布。
3. 某一槽位「生成」。该行变成「生成中」，别的槽位的生成按钮禁用。返回后，段落展开在这一行下面，并 `scrollIntoView`。不调用会恢复旧 `scrollTop` 的整页重绘来「揭晓」结果；若必须重绘，重绘后把滚动对准这一行，而不是写回旧的 `scrollTop`。
4. 落笔。每一张就绪的卡片只有三个动作，文案写明位置：「覆盖此槽」「加在此槽现有文字后面」「放弃」。没有第四种「插入到文末某处」的隐式行为。覆盖删除该槽现有块再写入；追加插在该槽末尾。写入前 `yxcHistCommit`，一次撤销去掉这次落笔的全部块。写入后 `st.sel` 指向新块，中间画布滚到该块。
5. 失败停在同一行：「这一节没有生成，本次未计次」或「已生成但没有送回，再取一次」。不弹一个和别的行对不上的全局 toast 就算结束。一键全篇改成按行循环：一行失败，记在该行，继续下一行。

改写、核对、配图留在次级入口，仍是「先选中再建议」。它们不要再占用大纲行的结果区。朋友圈「按模板填词」和这条线对齐：先在宫格行上展示新文案，再点「覆盖此格」。不要成功后直接改卡又只在底部留一句成功。

### 槽位，而不是标题字符串

服务端 `contentChannel` 成为槽位表，过滤器和前端用同一份。模型可以改标题文字，不能改槽位 id。客户端禁止再用 heading 文本相等来判断「已写」或落点。

| 渠道 | 槽位 | 落笔目标 |
|---|---|---|
| 公众号 `article` | `lead`、`body`、`cta` | 该槽的 heading + 后续块，直到下一个槽 |
| 朋友圈 `moments` | `caption`，以及 `card:0`…`card:8`（tpl 仍是现有 cover / checklist / photo_caption / quote / metric / qr_end） | 配文 paragraph；对应 `moments_cards[i]` 的 kicker / title / body / items。不把 heading 塞进 `blocks` 再让归一化去拆 |
| 小红书 `xhs` | `cover`、`slide:0`…`slide:7`、`caption` | 封面钩子、该页标题和列表、三级「小红书配文」后的段落 |
| 海报 `poster` | `kicker`、`points`、`cta` | 导语 quote、列表、结尾 paragraph |
| 邀请函 `event_invite` | `invite`、`when_where`、`agenda`、`rsvp` | 导语、时间地点、流程 table、结尾 |

跨渠道切换时丢弃对不上的 `st.outline`，并提示「大纲是上一渠道的，需要重新生成」。不要把公众号章节交给 `yxcMomentsNormalize` 或 `yxcXhsSync` 去「适配」。

### 一次只飞一条，失败和计次说的是同一件事

- 有 `st.ai.job` 时，所有生成按钮禁用。不要依赖按钮节点上的 `disabled`：整页重绘会换一个新按钮。
- 每次点击分配 `job.token`。响应回来时 token 不一致或 `st.closed` 就丢掉，不写 `st.results`，不盖 `st.outline`。
- `fresh: true` 只用于用户点的「重新生成」，并让上一 token 失效。节生成不要和「再试一次」共用一个没有界面的幂等键；同一节的重试由用户点「再试」，客户端再发新键。
- 批量是多个 job 串行，不是一个大 `try` 包住 N 次 `yxcRun`。
- 内容类的 `catch` 与成长类对齐：若该请求已经是 `done`，把回放当成功返回，不要再 502。hold 已是 `settled` 时，禁止使用「本次不计次数」。计次与否以 hold 的最终状态为准。

## 职责和接口

前端只请求同源 `/api/...`。下面的字段都是可选追加，旧客户端不传时行为与现在相同。不改迁移，不改鉴权模型，AI 路由继续只返回建议。

### GPT（`src/server/ai.js`、`ai-context.js`、`ai-filter.js`、`ai-policy.js`）

- `contentChannel` 增加上表的 `slots`。大纲过滤：每节必须带 `slot`，且属于该渠道；缺的必选槽由服务端补上空 `points`，不再只靠标题字符串补节。
- `POST /api/ai/content/section` 接受可选 `slot`。响应 `payload` 为 `{section_key, slot, blocks}`，`target` 带上 `slot`。`blocks` 语法保持现在的 heading / paragraph / list / table / quote / image / divider。朋友圈槽位改走已有的 `moments-cards` 形状（caption + cards[]），不要再让节生成返回一串 heading。
- `POST /api/ai/content/outline` 的 `payload.sections[]` 增加 `slot`。`key` 继续稳定、唯一。
- `ai.js` 的内容类 `catch`：`aiRequestId` 看到 `done` 则 `aiReplay` 后 200。否则 `aiFailure`，再 502。新增机器码，句子仍放在 `error`，码放在 `code`：
  - `ai_timeout`：hold 已释放，未计次。
  - `ai_unavailable`：hold 已释放，未计次（协议不合法、响应过大、其他）。
  - `ai_delivered`：hold 已结算，结果在库里。仅当「已经 done 但本次响应没能把 body 送出去、又无法在同一次 catch 里回放」时使用。正常路径应直接 200 回放，不走这个码。
- 不要增加 `POST` 写文档的 AI 路径。保存仍是 `PUT /api/content/:id`。
- 错误 JSON 保持 `{error, code}`。不要另加 `message`，否则现有 `yxAi` 的三元表达式会把轮询打断。

大纲响应示例：

```json
{
  "suggestions": [{
    "id": "ais_example",
    "kind": "content.outline",
    "target": {"content_id": "cnt_example"},
    "payload": {
      "sections": [
        {"key": "lead", "slot": "lead", "title": "导语", "required": true, "points": ["这一季为什么开班"]}
      ]
    },
    "basis": [],
    "warnings": []
  }],
  "warnings": [],
  "usage": {"tier": "fast", "used_today": 1, "limit": 80}
}
```

节响应示例：

```json
{
  "suggestions": [{
    "id": "ais_example_2",
    "kind": "content.section",
    "target": {"content_id": "cnt_example", "section_key": "lead", "slot": "lead"},
    "payload": {
      "section_key": "lead",
      "slot": "lead",
      "blocks": [{"type": "paragraph", "text": "这一季先把体验课的时间说清楚。"}]
    },
    "basis": [],
    "warnings": []
  }],
  "warnings": [],
  "usage": {"tier": "fast", "used_today": 2, "limit": 80}
}
```

请求体在现有 `content_id`、`tier`、`tone`、`instruction`、`references`、`section_key` 上增加可选 `slot`。`Idempotency-Key` 仍是 UUID。前端重试同一逻辑请求时沿用该键；用户点「重新生成」才换新键。

### Gemini（`src/tenant/yx-content.js`、`src/tenant/yx-ai.js`）

- 三个新建入口和「清空为空白」，以及三个归一化函数对空白标记的短路。见上。
- `yxcInsertSection` 改为按 `slot` 找范围：覆盖则删掉该槽范围内的旧块再写入；追加则只在范围末尾插入。删除「标题不完全相等就 push 到文末」。
- 大纲行内状态、生成中的单飞锁、结果就地展开、落笔后选中并滚动画布。重绘不得把 `.yxv-ai-body` 的 `scrollTop` 设回一个盖住新卡片的旧值。
- `yxAiButton` 的错误写到该行，批量循环各自 `try/catch`。一行已经 `ready` 时，不要再因为后面的失败弹全局「不计次数」。
- 忽略过期 token。`yxcRun` 开头若已有 job，直接返回。
- `versions` 在朋友圈不得只改配文却留着旧卡；要么整卡覆盖，要么不要提供「用这个版本」直到槽位接口落地。这一条可以跟槽位同一次做，避免又一条半覆盖路径。

`src/ui/components.js` 的 `button` 不用改。忙态被整页重绘清掉，是调用方没有把作业放进 `st`，不是按钮组件丢了 `disabled`。

### 建议的完成标准

- 取消示例勾选，或点「空白进入」：公众号画布只有空态；朋友圈 0 张卡；小红书没有默认干货和话题；空海报切换版式后块数仍是 0。撤销不能把默认营销文案变回「用户写的」。
- 已有模板正文时，大纲「覆盖此槽」后，该槽旧段落不在；「加在后面」才保留旧段落。朋友圈覆盖某一格不改其他格。小红书覆盖某一页不把文章拆成带默认话题的新卡。
- 点大纲行的生成：该行在返回前保持「生成中」，返回后段落出现在该行内，不需要把面板从顶部再拉到底。失败文案在该行。一键多节时，已成功的行保持就绪，失败行单独标出。
- 同一时刻第二次生成点不下去。先完成的大纲不会被后返回的旧请求盖掉。
- 已结算的请求若还能读到 `done`，接口回 200 和原来的建议，响应里的 `usage` 与「不计次数」不同时出现。

## 待确认

- 没有拿机构会话在页面上点「生成」，也没有打到真实模型。45 秒大纲超时和 120 秒节超时的体感，以及 `aiReplay` 在 `aiFinish` 成功之后抛错的频率，需要有模型密钥的环境再看一次。
- `finished.lost` 返回 409 `in_progress` 之后，轮询方最后拿到的是回放还是失败，取决于接管方的状态。源码如此，本次没有并发打两条相同幂等键。
- 列表模板卡会先 `POST` 再打开编辑器。空白方案若改成「先打开、第一次保存再 POST」，要确认现有 `yxcRun`「无 id 先保存」仍覆盖 AI 所需的 `content_id`。这是 Gemini 实现时的顺序，不是本次发现的另一条数据错误。
