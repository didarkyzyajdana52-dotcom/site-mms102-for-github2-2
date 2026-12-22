/*
  Audio Editing page: six labelled tracks, each with Play / Pause, a seek bar and time.
  Only one track plays at a time. The selected track's description is shown below,
  with a Canvas 2D progress strip (click or drag on it to seek).
  No autoplay. Data: js/audio-data.js.
*/
(function () {
  "use strict";
  var list = document.querySelector("[data-tracks]");
  var details = document.querySelector("[data-track-details]");
  if (!list || !window.AUDIO_DATA) return;
  var DATA = window.AUDIO_DATA;
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  var PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>';
  function fmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  var rows = [], current = -1, selected = 0;

  DATA.forEach(function (t, i) {
    var li = document.createElement("li");
    li.className = "track";
    li.innerHTML =
      '<button class="track-play" type="button" aria-label="Play ' + esc(t.title) + '">' + PLAY + '</button>' +
      '<button class="track-select" type="button" aria-label="Show details of ' + esc(t.title) + '">' +
        '<span class="label">' + String(i + 1).padStart(2, "0") + '</span>' +
        '<p class="track-title">' + esc(t.title) + '</p><span class="track-type">' + esc(t.type) + '</span></button>' +
      '<div class="seek-wrap"><input class="seek" type="range" min="0" max="' + t.duration + '" step="0.1" value="0" aria-label="Seek in ' + esc(t.title) + '"></div>' +
      '<span class="track-time"><span data-cur>0:00</span> / <span data-dur>' + fmt(t.duration) + '</span></span>';
    var audio = new Audio();
    audio.preload = "metadata";
    audio.src = t.file;
    var playBtn = li.querySelector(".track-play"), seek = li.querySelector(".seek");
    var cur = li.querySelector("[data-cur]"), dur = li.querySelector("[data-dur]");
    var row = { li: li, audio: audio, playBtn: playBtn, seek: seek, dragging: false };
    rows.push(row);

    audio.addEventListener("loadedmetadata", function () { seek.max = audio.duration; dur.textContent = fmt(audio.duration); });
    audio.addEventListener("timeupdate", function () {
      if (!row.dragging) seek.value = audio.currentTime;
      cur.textContent = fmt(audio.currentTime);
      if (selected === i) drawWave();
    });
    audio.addEventListener("play", function () { setState(i, true); });
    audio.addEventListener("pause", function () { setState(i, false); });
    audio.addEventListener("ended", function () { audio.currentTime = 0; });
    playBtn.addEventListener("click", function () {
      if (audio.paused) {
        rows.forEach(function (r, j) { if (j !== i) r.audio.pause(); });   // one track at a time
        audio.play().catch(function () {});
        select(i);
      } else audio.pause();
    });
    seek.addEventListener("input", function () { row.dragging = true; cur.textContent = fmt(seek.value); });
    seek.addEventListener("change", function () { audio.currentTime = Number(seek.value); row.dragging = false; });
    li.querySelector(".track-select").addEventListener("click", function () { select(i); });
    list.appendChild(li);
  });

  function setState(i, playing) {
    var r = rows[i], t = DATA[i];
    r.playBtn.innerHTML = playing ? PAUSE : PLAY;
    r.playBtn.setAttribute("aria-label", (playing ? "Pause " : "Play ") + t.title);
    r.li.classList.toggle("is-active", playing);
    if (playing) current = i;
  }

  // ---- details of the selected track + canvas progress strip ----
  var canvas, ctx, bars = [];
  function select(i) {
    selected = i;
    var t = DATA[i];
    details.classList.remove("is-visible"); void details.offsetWidth;
    details.innerHTML =
      '<p class="label label--brand">Track ' + String(i + 1).padStart(2, "0") + ' · ' + esc(t.type) + '</p>' +
      '<h3 class="display-s">' + esc(t.title) + '</h3>' +
      '<canvas class="wave" aria-label="Progress of ' + esc(t.title) + '. Click to seek." role="img"></canvas>' +
      '<dl>' +
      '<dt>Title</dt><dd>' + esc(t.title) + '</dd>' +
      '<dt>Concept / purpose</dt><dd>' + esc(t.concept) + '</dd>' +
      '<dt>Tools and techniques</dt><dd><ul class="chips">' + t.tools.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ul></dd>' +
      '<dt>Work performed</dt><dd>' + esc(t.work) + '</dd>' +
      '<dt>Author and contributions</dt><dd>' + esc(t.author) + '</dd>' +
      '</dl>';
    details.classList.add("is-visible");
    canvas = details.querySelector("canvas"); ctx = canvas.getContext("2d");
    // bar heights from a seeded random, so each track has its own stable shape
    var seed = (i + 1) * 9301; bars = [];
    for (var k = 0; k < 120; k++) { seed = (seed * 9301 + 49297) % 233280; var r = seed / 233280; bars.push(.25 + .75 * Math.abs(Math.sin(k * .21 + i) * .6 + r * .4)); }
    var drag = false;
    function seekTo(e) { var rc = canvas.getBoundingClientRect(); var a = rows[selected].audio; var d = a.duration || DATA[selected].duration; a.currentTime = Math.max(0, Math.min(1, (e.clientX - rc.left) / rc.width)) * d; drawWave(); }
    canvas.addEventListener("pointerdown", function (e) { drag = true; canvas.setPointerCapture(e.pointerId); seekTo(e); });
    canvas.addEventListener("pointermove", function (e) { if (drag) seekTo(e); });
    canvas.addEventListener("pointerup", function () { drag = false; });
    drawWave();
  }
  function drawWave() {
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var a = rows[selected].audio, d = a.duration || DATA[selected].duration, p = a.currentTime / d;
    var n = bars.length, bw = w / n;
    for (var k = 0; k < n; k++) {
      var bh = bars[k] * (h - 8);
      ctx.fillStyle = (k / n) < p ? "#0F766E" : "#CBD5E1";
      ctx.fillRect(k * bw + 1, (h - bh) / 2, Math.max(1, bw - 2), bh);
    }
  }
  window.addEventListener("resize", drawWave);
  select(0);
})();
