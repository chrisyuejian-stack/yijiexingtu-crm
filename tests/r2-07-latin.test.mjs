import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";

test("R2-07 显示英文名关闭时不出现英文眉题和小节；打开且英文小标开启才显示", async () => {
  const plans = await readFile("src/tenant/yx-plans.js", "utf8");
  const plan2 = await readFile("src/tenant/yx-plan2.js", "utf8");
  const start = plans.indexOf("function yxdLatinOn");
  const end = plans.indexOf("function yxdLum");
  assert.ok(start >= 0 && end > start);
  const yxdLatinOn = runInNewContext(plans.slice(start, end) + "\nyxdLatinOn");
  const base = { doc_version: 2, modules: { basic: { english_enabled: false } }, style: { show_latin_eyebrow: true } };
  assert.equal(yxdLatinOn(base), false);
  assert.equal(yxdLatinOn({ ...base, modules: { basic: { english_enabled: true } } }), true);
  assert.equal(yxdLatinOn({ doc_version: 2, modules: { basic: { english_enabled: true } }, style: { show_latin_eyebrow: false } }), false);
  assert.equal(yxdLatinOn({ style: { show_latin_eyebrow: true } }), true);
  assert.equal(yxdLatinOn({ style: {} }), false);
  assert.match(plan2, /yxdLatinOn\(rd\) \? "Study Plan" : "学习方案"/);
  assert.match(plans, /yxdLatinOn\(rd\) \? "Study Plan" : "学习方案"/);
  assert.match(plan2, /封面眉题（如 声乐学习方案）/);
  assert.doesNotMatch(plan2, /LEARNING PLAN/);
  assert.match(await readFile("src/server/plans.js", "utf8"), /\[\s*"show_latin_eyebrow",\s*false\s*\]/);
  assert.match(await readFile("src/server/plan-v2-convert.js", "utf8"), /english_enabled:false/);
});
