"use strict";
const assert = require("node:assert");
const { rankProgress, extractPriceYen, buildSubmission } = require("../src/logic.js");

// 階級進捗
assert.strictEqual(rankProgress(0).current, "見習い蜂");
assert.strictEqual(rankProgress(340).current, "働き蜂");
assert.strictEqual(rankProgress(340).next, "一等働き蜂");
assert.strictEqual(rankProgress(340).toNext, 160);
assert.strictEqual(rankProgress(500).current, "一等働き蜂");
assert.strictEqual(rankProgress(1600).current, "門番蜂");

// 価格抽出
assert.strictEqual(extractPriceYen("価格は ¥12,800 です"), 12800);
assert.strictEqual(extractPriceYen("合計 45000円（税込）"), 45000);
assert.strictEqual(extractPriceYen("価格なし"), null);
assert.strictEqual(extractPriceYen(""), null);
assert.strictEqual(extractPriceYen("¥50"), null); // 下限未満は拾わない

// 投稿JSON整形
const s = buildSubmission(
  { title: "商品ページ", url: "https://example.com/item", priceYen: 12800 },
  "ハク", "2026-12-15");
assert.strictEqual(s.price_jpy, 12800);
assert.strictEqual(s.source_url, "https://example.com/item");
assert.strictEqual(s.observed_at, "2026-12-15");
assert.strictEqual(s.contributor, "ハク");
assert.strictEqual(s.status, "seed");

console.log("logic tests: all passed");

// 価格抽出：送料を先に拾わない
assert.strictEqual(extractPriceYen("送料 550円 商品価格 ¥12,800"), 12800);
assert.strictEqual(extractPriceYen("送料は800円、本体価格は45,000円です"), 45000);
assert.strictEqual(extractPriceYen("月額 1,500円 のプラン"), null);
console.log("extra price tests: passed");

// 指示文の生成
const { buildInstruction } = require("../src/logic.js");
const ins = buildInstruction("ハク");
assert.ok(ins.includes("ハク"));
assert.ok(ins.includes("wanted.json"));
assert.ok(!ins.includes("__BEE_NAME__"));
assert.ok(buildInstruction("").includes("（自分の蜂の名前）"));
console.log("instruction tests: passed");
