/*
  Site assistant (chat window on every page).
  - If js/ai-config.js has a Worker address, questions go to a real AI (Groq, model
    openai/gpt-oss-20b) through that Cloudflare Worker. The API key is never on the site.
  - If there is no address, no internet, or the AI does not answer in time, the scripted
    answers from js/assistant-data.js are used (keyword matching, works offline).
  Open with the round button; close with × or Esc. Works with keyboard and touch.
*/
(function () {
  "use strict";
  var D = window.ASSISTANT_DATA;
  if (!D) return;
  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm3 6.5a1.5 1.5 0 1 0 0 .01zm5 0a1.5 1.5 0 1 0 0 .01zm5 0a1.5 1.5 0 1 0 0 .01z"/></svg>';

  var btn = document.createElement("button");
  btn.className = "assistant-btn"; btn.type = "button";
  btn.setAttribute("aria-label", "Open the site assistant"); btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", "assistant");
  btn.innerHTML = ICON;

  var box = document.createElement("section");
  box.className = "assistant"; box.id = "assistant";
  box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Site assistant"); box.setAttribute("aria-hidden", "true");
  box.innerHTML =
    '<header><p>Sanctuary guide<small>' + ((window.AI_CONFIG || {}).endpoint ? "AI assistant (Groq) · scripted answers offline" : "Scripted assistant · works offline") + '</small></p>' +
    '<button type="button" data-close aria-label="Close the assistant">×</button></header>' +
    '<div class="assistant-log" aria-live="polite"></div>' +
    '<div class="assistant-suggest"></div>' +
    '<form><label class="sr-only" for="assistant-q">Your question</label>' +
    '<input id="assistant-q" type="text" autocomplete="off" placeholder="Ask about blue whales…">' +
    '<button class="btn btn-primary" type="submit">Ask</button></form>';
  document.body.appendChild(btn);
  document.body.appendChild(box);

  var log = box.querySelector(".assistant-log"), input = box.querySelector("input"), form = box.querySelector("form");
  var sugg = box.querySelector(".assistant-suggest");

  function add(html, who) {
    var m = document.createElement("div");
    m.className = "msg msg--" + who;
    if (who === "me") m.textContent = html; else m.innerHTML = html;
    log.appendChild(m);
    log.scrollTop = log.scrollHeight;
  }
  function norm(s) { return s.toLowerCase().replace(/ё/g, "е"); }
  function answer(q) {
    var text = norm(q), ru = /[а-яё]/i.test(q), best = null, bestScore = 0;
    D.items.forEach(function (it) {
      var score = 0;
      it.keys.forEach(function (k) {
        k = norm(k);
        if (k.length <= 3 ? new RegExp("(^|[^a-zа-я0-9])" + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([^a-zа-я0-9]|$)").test(text) : text.indexOf(k) !== -1) score += k.length > 3 ? 2 : 1;
      });
      if (score > bestScore) { bestScore = score; best = it; }
    });
    var src = best || D.fallback;
    return ru ? src.ru : src.en;
  }
  var CFG = window.AI_CONFIG || {};
  var useAI = !!CFG.endpoint;
  var history = [];
  function escText(t) {
    return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; })
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>");
  }
  function askAI(q) {
    history.push({ role: "user", content: q });
    var typing = document.createElement("div");
    typing.className = "msg msg--bot"; typing.textContent = "…";
    log.appendChild(typing); log.scrollTop = log.scrollHeight;
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, CFG.timeoutMs || 15000);
    fetch(CFG.endpoint, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history }), signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (d) {
        if (!d || !d.answer) throw new Error("empty");
        history.push({ role: "assistant", content: d.answer });
        typing.remove(); add(escText(d.answer), "bot");
      })
      .catch(function () {
        history.pop();
        typing.remove(); add(answer(q), "bot");      // offline / error: scripted answer
      })
      .then(function () { clearTimeout(timer); });
  }
  function ask(q) {
    q = q.trim(); if (!q) return;
    add(q, "me");
    if (useAI) askAI(q);
    else setTimeout(function () { add(answer(q), "bot"); }, 250);
  }

  D.suggestions.forEach(function (s) {
    var b = document.createElement("button"); b.type = "button"; b.textContent = s.label;
    b.addEventListener("click", function () { ask(s.q); });
    sugg.appendChild(b);
  });
  add(D.greeting.en + "<br>" + D.greeting.ru, "bot");

  function setOpen(open) {
    box.classList.toggle("is-open", open);
    box.setAttribute("aria-hidden", String(!open));
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Close the site assistant" : "Open the site assistant");
    if (open) setTimeout(function () { input.focus(); }, 50); else btn.focus();
  }
  btn.addEventListener("click", function () { setOpen(!box.classList.contains("is-open")); });
  box.querySelector("[data-close]").addEventListener("click", function () { setOpen(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && box.classList.contains("is-open")) setOpen(false); });
  form.addEventListener("submit", function (e) { e.preventDefault(); ask(input.value); input.value = ""; });
})();
