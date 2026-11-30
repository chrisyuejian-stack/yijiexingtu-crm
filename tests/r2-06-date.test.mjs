import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";

test("R2-06 教师反馈页眉日期是中文，不再用英文星期和月份", async () => {
  const src = await readFile("src/tenant/yx-growth.js", "utf8");
  assert.doesNotMatch(src, /toLocaleDateString\("en-US"/);
  assert.match(src, /yxgHeroDate\(now\)/);
  const start = src.indexOf("function yxgHeroDate");
  const end = src.indexOf("function yxgDate");
  assert.ok(start >= 0 && end > start);
  const yxgHeroDate = runInNewContext(src.slice(start, end) + "\nyxgHeroDate");
  assert.equal(yxgHeroDate(new Date("2026-11-30T04:00:00Z")), "星期一 · 11月30日");
});
