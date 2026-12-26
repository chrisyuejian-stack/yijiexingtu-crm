import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { riskyFiles } from "../scripts/automerge-policy.mjs";

test("#189：日常教务五组页面降噪、教师空详情防裁字与跟进空态单栏收拢契约", async () => {
  const [v2today, v2t, v2s, cal, v2Css] = await Promise.all([
    readFile("src/tenant/v2today.js", "utf8"),
    readFile("src/tenant/v2t.js", "utf8"),
    readFile("src/tenant/v2s.js", "utf8"),
    readFile("src/tenant/calendar.js", "utf8"),
    readFile("src/tenant/v2.css", "utf8"),
  ]);

  // 1) 新手引导步骤卡去圆圈数字 ①-④ 与无限闪烁动画，保留完整跳转能力
  assert.match(v2today, /01 · 确认机构品牌主色/);
  assert.match(v2today, /04 · 收尾：一键清空 & 装桌面/);
  assert.doesNotMatch(v2today, /[①②③④] 确认机构品牌主色/);
  assert.doesNotMatch(v2Css, /animation:\s*vTrialGoldRing[^;]*infinite/);

  // 2) 教师/学员分栏空态恢复水平内边距，根治“还没有教师。”首字裁切
  assert.match(v2Css, /\.v-frame \.v-split > \.v-panel\.v-pad,\s*\.v-frame \.v-detail-holder\.v-pad\s*\{\s*padding:\s*20px 22px;/);

  // 3) 跟进任务空列表收拢为单栏，不出现左右双空框；清理课表/固定排课/线索底部说明书式教学文案
  assert.match(v2t, /wrap\.classList\.add\("is-empty"\)/);
  assert.match(v2Css, /\.v-frame \.v-fu\.is-empty > \.v-fu-side\s*\{\s*display:\s*none;/);
  assert.doesNotMatch(v2t, /拖动卡片或点击阶段切换按钮可在相邻阶段间移动/);
  assert.doesNotMatch(v2s, /“生成未来课程”会先预览再写入/);
  assert.doesNotMatch(cal, /点空白格子可直接排课；拖动卡片改时间/);

  // 4) 零高风险路径
  assert.deepEqual(
    riskyFiles([
      "src/tenant/v2today.js",
      "src/tenant/v2t.js",
      "src/tenant/v2s.js",
      "src/tenant/calendar.js",
      "src/tenant/v2.css",
      "tests/ui-refinement-batch2-189.test.mjs",
    ]),
    [],
  );
});
