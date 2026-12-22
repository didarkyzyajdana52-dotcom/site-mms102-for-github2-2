/*
  Image Editing page: click a photo to open it in a full-window viewer.
  The viewer keeps the photo's aspect ratio and shows the Before / After comparison of
  THAT photo on a canvas (js/compare-canvas.js). Close with the × button, Esc, or a click
  on the dark background. Previous / Next with the buttons or the ← → keys
  (when the divider has focus, ← → move the divider instead).
*/
(function () {
  "use strict";
  var plates = Array.prototype.slice.call(document.querySelectorAll("[data-plate]"));
  var dlg = document.getElementById("viewer");
  if (!plates.length || !dlg) return;

  var stage = dlg.querySelector(".viewer-stage");
  var canvas = dlg.querySelector("canvas");
  var title = dlg.querySelector("[data-v-title]");
  var label = dlg.querySelector("[data-v-label]");
  var note = dlg.querySelector("[data-v-note]");
  var counter = dlg.querySelector("[data-v-count]");
  var modeBtns = dlg.querySelectorAll("[data-mode]");
  var cmp = new CompareCanvas(canvas);
  var index = 0, opener = null;

  function setModeButtons(m) {
    modeBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-mode") === m)); });
  }
  cmp.onModeReset = function () { setModeButtons("compare"); };

  function show(i, dir) {
    index = (i + plates.length) % plates.length;
    var p = plates[index].dataset;
    title.textContent = p.title;
    label.textContent = p.label;
    note.textContent = p.note;
    counter.textContent = (index + 1) + " / " + plates.length;
    canvas.setAttribute("aria-label", "Before and after: " + p.title + ". Use left and right arrow keys to move the divider.");
    cmp.mode = "compare"; setModeButtons("compare");
    cmp.load(p.before, p.after, stage).then(function () {
      if (dir) {
        canvas.style.setProperty("--from", dir > 0 ? "28px" : "-28px");
        canvas.classList.remove("slide-in"); void canvas.offsetWidth; canvas.classList.add("slide-in");
      }
    });
  }

  function open(i, btn) {
    opener = btn;
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    document.body.style.overflow = "hidden";
    show(i, 0);
    dlg.querySelector("[data-v-close]").focus();
  }
  function close() {
    if (document.fullscreenElement) document.exitFullscreen();
    if (dlg.open) dlg.close();
  }
  dlg.addEventListener("close", function () {
    document.body.style.overflow = "";
    if (opener) opener.focus();
  });

  plates.forEach(function (pl, i) {
    pl.querySelector("button").addEventListener("click", function (e) { open(i, e.currentTarget); });
  });
  dlg.querySelector("[data-v-close]").addEventListener("click", close);
  dlg.querySelector("[data-v-prev]").addEventListener("click", function () { show(index - 1, -1); });
  dlg.querySelector("[data-v-next]").addEventListener("click", function () { show(index + 1, 1); });
  modeBtns.forEach(function (b) {
    b.addEventListener("click", function () { var m = b.getAttribute("data-mode"); cmp.setMode(m); setModeButtons(m); });
  });
  var fsBtn = dlg.querySelector("[data-v-fs]");
  if (fsBtn) {
    if (!document.fullscreenEnabled) fsBtn.hidden = true;
    fsBtn.addEventListener("click", function () {
      if (document.fullscreenElement) document.exitFullscreen(); else dlg.requestFullscreen().catch(function () {});
    });
    document.addEventListener("fullscreenchange", function () {
      fsBtn.setAttribute("aria-pressed", String(!!document.fullscreenElement));
      setTimeout(function () { cmp.resize(); }, 60);
    });
  }

  // click on the dark area around the photo closes the viewer
  dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target === stage) close(); });
  dlg.addEventListener("keydown", function (e) {
    if (e.target === canvas) return;                 // arrows move the divider
    if (e.key === "ArrowRight") { e.preventDefault(); show(index + 1, 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); show(index - 1, -1); }
  });

  // swipe left / right on the dark area to change photo (phones)
  var sx = null;
  stage.addEventListener("touchstart", function (e) { if (e.target !== canvas) sx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (sx == null) return;
    var dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });

  window.addEventListener("resize", function () { if (dlg.open) cmp.resize(); });
})();
