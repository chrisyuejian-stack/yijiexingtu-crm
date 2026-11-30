import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const span = (min, max) => (min === max ? min : min + "–" + max) + " 个月";

test("R2-04 阶段最短和最长一样时只写一个数", async () => {
  assert.equal(span(1, 1), "1 个月");
  assert.equal(span(2, 2), "2 个月");
  assert.equal(span(1, 12), "1–12 个月");
  for (const file of ["src/tenant/yx-settings.js", "src/console/app.js"]) {
    const src = await readFile(file, "utf8");
    assert.match(src, /default_months\.min === s\.default_months\.max \? s\.default_months\.min : s\.default_months\.min \+ "–" \+ s\.default_months\.max/);
  }
});
