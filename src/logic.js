// KuraBee 働き蜂ツール - ロジック（純粋関数。ブラウザAPIに触れない）
(function (global) {
  "use strict";

  // 階級ラダー（ポイントは目安。昇格は精査スコアを関門に編集部が決める）
  var RANKS = [
    { name: "見習い蜂", minPoints: 0 },
    { name: "働き蜂", minPoints: 100 },
    { name: "一等働き蜂", minPoints: 500 },
    { name: "門番蜂", minPoints: 1500 },
    { name: "門番長", minPoints: 3000 },
    { name: "管理人", minPoints: Infinity } // 任命制
  ];

  // points から現在階級と次の階級までの進捗を返す
  function rankProgress(points) {
    var current = RANKS[0];
    var next = null;
    for (var i = 0; i < RANKS.length; i++) {
      if (points >= RANKS[i].minPoints && RANKS[i].minPoints !== Infinity) {
        current = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }
    var toNext = null;
    var ratio = 1;
    if (next && next.minPoints !== Infinity) {
      toNext = next.minPoints - points;
      ratio = (points - current.minPoints) / (next.minPoints - current.minPoints);
    }
    return {
      current: current.name,
      next: next ? next.name : null,
      toNext: toNext,
      ratio: Math.max(0, Math.min(1, ratio))
    };
  }

  // ページ本文テキストから価格候補（円）を抜き出す。
  // 送料・手数料など「価格でない金額」を避け、価格らしい文脈の額を優先する。
  function extractPriceYen(text) {
    if (!text) return null;
    var re = /[¥￥]\s*([0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)|([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{3,})\s*円/g;
    var skipWords = ["送料", "配送料", "手数料", "代引き", "代引", "ポイント", "クーポン", "割引", "値引", "月額", "年額", "/月", "／月"];
    var preferWords = ["価格", "税込", "販売価格", "本体価格", "お支払い", "合計", "落札価格", "即決"];
    var fallback = null;
    var m;
    while ((m = re.exec(text)) !== null) {
      var raw = m[1] || m[2];
      var v = parseInt(String(raw).replace(/,/g, ""), 10);
      if (isNaN(v) || v < 100 || v > 100000000) continue;
      var before = text.slice(Math.max(0, m.index - 16), m.index);
      var after = text.slice(m.index + m[0].length, m.index + m[0].length + 8);
      // 金額に最も近いラベルで判定する（送料と価格が並ぶ文でも誤らない）
      function lastPos(words, str) {
        var p = -1;
        for (var k = 0; k < words.length; k++) {
          var q = str.lastIndexOf(words[k]);
          if (q > p) p = q;
        }
        return p;
      }
      var skipPos = Math.max(lastPos(skipWords, before), lastPos(skipWords, after) >= 0 ? 999 : -1);
      var preferPos = lastPos(preferWords, before);
      var skip = skipPos > preferPos;
      if (skip) continue;
      var prefer = preferPos >= 0 || lastPos(preferWords, after) >= 0;
      if (prefer) return v;
      if (fallback === null) fallback = v;
    }
    return fallback;
  }

  // 取り込み結果を投稿用JSON（wanted.json の entry_schema 形式）に整える
  function buildSubmission(input, contributorName, today) {
    return {
      id: "",
      item: input.title || "",
      category: "",
      kind: "",
      price_jpy: (typeof input.priceYen === "number") ? input.priceYen : null,
      shipping_jpy: null,
      total_jpy: null,
      price_note: "",
      source: "",
      source_url: input.url || "",
      observed_at: today,
      contributor: contributorName || "",
      status: "seed"
    };
  }

  var api = {
    RANKS: RANKS,
    rankProgress: rankProgress,
    extractPriceYen: extractPriceYen,
    buildSubmission: buildSubmission
  };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.BeeToolLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
