/*
  Before / After comparison drawn with the Canvas 2D API.
  The original (Before) fills the canvas; the edited version (After) is drawn on top,
  clipped to the right of a divider. Drag the divider with the mouse or a finger,
  or focus the canvas and use the arrow keys (Home / End jump to the edges).
  Usage: var c = new CompareCanvas(canvasElement); c.load(beforeUrl, afterUrl, fitBox);
*/
(function () {
  "use strict";

  function loadImg(src) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { rej(new Error("Could not load " + src)); };
      im.src = src;
    });
  }

  function CompareCanvas(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.pos = .5;
    this.mode = "compare";          // "compare" | "after" | "before"
    this.before = this.after = null;
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "slider");
    canvas.setAttribute("aria-label", "Before and after divider");
    canvas.setAttribute("aria-valuemin", "0");
    canvas.setAttribute("aria-valuemax", "100");
    this._bind();
  }

  CompareCanvas.prototype.load = function (beforeUrl, afterUrl, box) {
    var self = this;
    self.box = box;
    return Promise.all([loadImg(beforeUrl), loadImg(afterUrl)]).then(function (ims) {
      self.before = ims[0]; self.after = ims[1];
      self.pos = .5;
      self.resize();
    });
  };

  // Fit the canvas inside the box while keeping the photo's own aspect ratio.
  CompareCanvas.prototype.resize = function () {
    if (!this.after || !this.box) return;
    var bw = this.box.clientWidth, bh = this.box.clientHeight;
    var ar = this.after.naturalWidth / this.after.naturalHeight;
    var w = bw, h = bw / ar;
    if (h > bh) { h = bh; w = bh * ar; }
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.style.width = Math.round(w) + "px";
    this.canvas.style.height = Math.round(h) + "px";
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w; this.h = h;
    this.draw();
  };

  CompareCanvas.prototype.setMode = function (m) { this.mode = m; this.draw(); };

  CompareCanvas.prototype.draw = function () {
    var c = this.ctx, w = this.w, h = this.h;
    if (!this.after || !w) return;
    c.clearRect(0, 0, w, h);
    if (this.mode === "before") { c.drawImage(this.before, 0, 0, w, h); this._label("Before", 12, "left"); return; }
    if (this.mode === "after") { c.drawImage(this.after, 0, 0, w, h); this._label("After", w - 12, "right"); return; }
    var x = Math.round(this.pos * w);
    c.drawImage(this.before, 0, 0, w, h);
    c.save();
    c.beginPath(); c.rect(x, 0, w - x, h); c.clip();
    c.drawImage(this.after, 0, 0, w, h);
    c.restore();
    // divider and handle
    c.fillStyle = "#fff"; c.fillRect(x - 1, 0, 2, h);
    c.beginPath(); c.arc(x, h / 2, 20, 0, Math.PI * 2);
    c.fillStyle = "#0F766E"; c.fill();
    c.lineWidth = 2; c.strokeStyle = "#fff"; c.stroke();
    c.fillStyle = "#fff"; c.beginPath();
    c.moveTo(x - 5, h / 2 - 6); c.lineTo(x - 11, h / 2); c.lineTo(x - 5, h / 2 + 6);
    c.moveTo(x + 5, h / 2 - 6); c.lineTo(x + 11, h / 2); c.lineTo(x + 5, h / 2 + 6); c.fill();
    if (x > 90) this._label("Before", 12, "left");
    if (x < w - 90) this._label("After", w - 12, "right");
    this.canvas.setAttribute("aria-valuenow", String(Math.round(this.pos * 100)));
    this.canvas.setAttribute("aria-valuetext", Math.round(this.pos * 100) + "% original shown");
  };

  CompareCanvas.prototype._label = function (text, x, align) {
    var c = this.ctx;
    c.font = "500 13px Inter, system-ui, sans-serif";
    var tw = c.measureText(text).width + 16;
    var bx = align === "left" ? x : x - tw;
    c.fillStyle = "rgba(15, 23, 42, .78)";
    if (c.roundRect) { c.beginPath(); c.roundRect(bx, 12, tw, 26, 6); c.fill(); } else c.fillRect(bx, 12, tw, 26);
    c.fillStyle = "#fff"; c.textBaseline = "middle"; c.textAlign = "left";
    c.fillText(text, bx + 8, 25);
  };

  CompareCanvas.prototype._bind = function () {
    var self = this, cv = this.canvas, drag = false;
    function at(e) {
      var r = cv.getBoundingClientRect();
      self.pos = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      if (self.mode !== "compare") self.onModeReset && self.onModeReset();
      self.mode = "compare";
      self.draw();
    }
    cv.addEventListener("pointerdown", function (e) { drag = true; cv.setPointerCapture(e.pointerId); at(e); });
    cv.addEventListener("pointermove", function (e) { if (drag) at(e); });
    cv.addEventListener("pointerup", function () { drag = false; });
    cv.addEventListener("pointercancel", function () { drag = false; });
    cv.addEventListener("keydown", function (e) {
      var step = e.shiftKey ? .1 : .02, used = true;
      if (e.key === "ArrowLeft") self.pos = Math.max(0, self.pos - step);
      else if (e.key === "ArrowRight") self.pos = Math.min(1, self.pos + step);
      else if (e.key === "Home") self.pos = 0;
      else if (e.key === "End") self.pos = 1;
      else used = false;
      if (used) { e.preventDefault(); e.stopPropagation(); self.mode = "compare"; self.onModeReset && self.onModeReset(); self.draw(); }
    });
  };

  window.CompareCanvas = CompareCanvas;
})();
