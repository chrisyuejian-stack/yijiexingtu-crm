import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("Batch 6 (#100)：招生内容中文化眉题与标题检索、成长报告批次进度卡片及紫灰磨砂样式契约", async () => {
  const contentJs = await readFile("src/tenant/yx-content.js", "utf8");
  assert.doesNotMatch(contentJs, /moments:\s*"Moments"|poster_text:\s*"Poster"|YXC_MONTH/);
  assert.match(contentJs, /moments:\s*"朋友圈动态"/);
  assert.match(contentJs, /placeholder:\s*"搜内容标题"/);
  assert.match(contentJs, /月节点/);

  const reportsJs = await readFile("src/tenant/yx-reports.js", "utf8");
  assert.match(reportsJs, /yxr-batch-card/);
  assert.match(reportsJs, /完成进度 /);
  assert.match(reportsJs, /placeholder:\s*"搜批次名称"/);
  assert.match(reportsJs, /placeholder:\s*"搜学员姓名"/);

  const homeJs = await readFile("src/tenant/yx-home.js", "utf8");
  assert.match(homeJs, /清空筛选/);
  assert.match(homeJs, /还没有课程方案，可从空白或学科模板快速创建/);

  const themeCss = await readFile("src/tenant/yx-theme.css", "utf8");
  assert.match(themeCss, /html \.yxr-batch-card/);
  assert.match(themeCss, /backdrop-filter:\s*blur\(12px\)/);
  assert.match(themeCss, /prefers-reduced-motion:\s*reduce/);
});
