"use strict";

var SITE = "https://kurabee-jp.github.io";
var logic = window.BeeToolLogic;
var contributors = [];

function todayStr() {
  var d = new Date();
  var m = ("0" + (d.getMonth() + 1)).slice(-2);
  var day = ("0" + d.getDate()).slice(-2);
  return d.getFullYear() + "-" + m + "-" + day;
}

function renderStatus(bee) {
  var card = document.getElementById("status-card");
  if (!bee) { card.hidden = true; return; }
  card.hidden = false;
  document.getElementById("bee-name").textContent = bee.name;
  document.getElementById("bee-rank").textContent = bee.rank;
  document.getElementById("bee-points").textContent = bee.points_total;
  document.getElementById("bee-accuracy").textContent =
    (bee.accuracy_score_pct != null) ? bee.accuracy_score_pct + "%" : "―";
  var prog = logic.rankProgress(bee.points_total || 0);
  document.getElementById("rank-bar").style.width =
    Math.round(prog.ratio * 100) + "%";
  document.getElementById("rank-next").textContent = prog.next
    ? ("次の階級「" + prog.next + "」まで " +
       (prog.toNext != null ? "あと " + prog.toNext + " ポイント" : "任命制"))
    : "最上位の階級です";
  document.getElementById("bee-medals").textContent =
    (bee.medals && bee.medals.length)
      ? "勲章：" + bee.medals.join("／") : "";
}

function loadData() {
  fetch(SITE + "/contributors.json")
    .then(function (r) { return r.json(); })
    .then(function (data) {
      contributors = data.contributors || [];
      var sel = document.getElementById("bee-select");
      sel.innerHTML = "";
      contributors.forEach(function (b) {
        var o = document.createElement("option");
        o.value = b.id;
        o.textContent = b.name;
        sel.appendChild(o);
      });
      chrome.storage.local.get({ beeId: null }, function (s) {
        var id = s.beeId || (contributors[0] && contributors[0].id) || "";
        sel.value = id;
        renderStatus(contributors.find(function (b) { return b.id === id; }));
      });
    })
    .catch(function () {
      document.getElementById("bee-select").innerHTML =
        "<option value=''>台帳を読めませんでした</option>";
    });

  fetch(SITE + "/wanted.json")
    .then(function (r) { return r.json(); })
    .then(function (data) {
      var ul = document.getElementById("wanted-list");
      ul.innerHTML = "";
      (data.wanted || []).forEach(function (w) {
        var li = document.createElement("li");
        li.textContent = w.title + "（" + (w.items || []).length + "品目）";
        ul.appendChild(li);
      });
      if (!ul.children.length) {
        ul.innerHTML = "<li>現在募集中のテーマはありません</li>";
      }
    })
    .catch(function () {
      document.getElementById("wanted-list").innerHTML =
        "<li>募集テーマを読めませんでした</li>";
    });
}

document.getElementById("bee-select").addEventListener("change", function (e) {
  var id = e.target.value;
  chrome.storage.local.set({ beeId: id });
  renderStatus(contributors.find(function (b) { return b.id === id; }));
});

document.getElementById("copy-instruction").addEventListener("click", function () {
  var sel = document.getElementById("bee-select");
  var name = sel && sel.value ? sel.value : "";
  var text = logic.buildInstruction(name);
  navigator.clipboard.writeText(text).then(function () {
    document.getElementById("instruction-result").innerHTML =
      '<div class="small">コピーしました。自分のClaudeのチャットに貼ってください。</div>';
  });
});

document.getElementById("capture").addEventListener("click", function () {
  var resultBox = document.getElementById("capture-result");
  resultBox.innerHTML = "";
  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    var tab = tabs && tabs[0];
    if (!tab || !tab.id) return;
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: function () {
        return {
          title: document.title || "",
          url: location.href,
          text: (document.body && document.body.innerText || "").slice(0, 20000)
        };
      }
    }, function (res) {
      if (chrome.runtime.lastError || !res || !res[0]) {
        resultBox.innerHTML =
          "<div class='err'>このページからは取り込めませんでした。</div>";
        return;
      }
      var page = res[0].result;
      var price = logic.extractPriceYen(page.text);
      var sel = document.getElementById("bee-select");
      var bee = contributors.find(function (b) { return b.id === sel.value; });
      var sub = logic.buildSubmission(
        { title: page.title, url: page.url, priceYen: price },
        bee ? bee.name : "", todayStr());
      var ta = document.createElement("textarea");
      ta.rows = 10;
      ta.value = JSON.stringify(sub, null, 2);
      resultBox.appendChild(ta);
      var note = document.createElement("div");
      note.className = "small";
      note.textContent = price != null
        ? "価格候補 " + price.toLocaleString() + " 円を入れました。カテゴリと種別を埋めて、募集ページの窓口へ貼ってください。"
        : "価格は自動で見つかりませんでした。price_jpy を手で入れてください。";
      resultBox.appendChild(note);
      ta.select();
    });
  });
});

loadData();
