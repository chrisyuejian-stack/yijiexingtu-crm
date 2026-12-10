import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { riskyFiles } from "../scripts/automerge-policy.mjs";

test("#164：枫琴对标页面级视觉精修严格走 --theme 白标派生且零枫琴品牌硬编码", async () => {
  const [v2Css, v2fJs, v2todayJs] = await Promise.all([
    readFile("src/tenant/v2.css", "utf8"),
    readFile("src/tenant/v2f.js", "utf8"),
    readFile("src/tenant/v2today.js", "utf8"),
  ]);

  const polishSection = v2Css.slice(v2Css.indexOf("#164 · 暖纸磨砂一级/二级页面精细视觉对齐"));
  assert.ok(polishSection.length > 500, "v2.css 应包含 #164 页面级精修段落");

  // 1) 白标隔离红线：严禁枫琴专属品牌词与固定紫红橙彩带
  assert.doesNotMatch(polishSection, /枫琴|fantasme|fq-logo|杭州校区|#e8352e/i, "不得在多租户样式中硬编码枫琴品牌或固定红橙彩带");
  assert.match(polishSection, /var\(--theme,\s*var\(--ui-primary\)\)/, "强调色必须派生自机构白标 --theme");

  // 2) 一级/二级核心模块钩子完整覆盖
  assert.match(polishSection, /\.v-frame \.v-metric\b/);
  assert.match(polishSection, /\.v-frame \.v-c0\b[\s\S]*\.v-frame \.v-c5\b/);
  assert.match(polishSection, /\.v-frame \.v-list-row\.is-on\b[\s\S]*inset 3px 0 0 var\(--theme/);
  assert.match(polishSection, /\.v-frame \.v-detail-head\b[\s\S]*border-top:\s*3px solid var\(--theme/);
  assert.match(polishSection, /\.v-frame \.v-lead-card\.is-late/);
  assert.match(polishSection, /\.v-fin-steps\b/);
  assert.match(polishSection, /\.v-frame \.c3-settings > nav\b/);

  // 3) 财务月度四步结账概览条（复用现有 data，零新后端接口）
  assert.match(v2fJs, /class:\s*"v-fin-steps"/);
  assert.match(v2fJs, /"课表销课"[\s\S]*"收款核对"[\s\S]*"教师课酬"[\s\S]*"月结锁定"/);

  // 4) 今天页「明天再说」静默同步至后端 POST /api/todo/snooze
  assert.match(v2todayJs, /api\("todo\/snooze",\s*"POST"/);

  // 5) 本单零高风险路径
  assert.deepEqual(
    riskyFiles([
      "src/tenant/v2.css",
      "src/tenant/v2f.js",
      "src/tenant/v2today.js",
      "tests/fengqin-ui-polish-164.test.mjs",
    ]),
    [],
  );
});
