/*
  Video Editing page.
  - The film plays in a native <video controls> player (play, pause, seek, volume, fullscreen).
  - Extra "Full screen" button uses the Fullscreen API (iPhone: the video's own fullscreen).
  - The shot list jumps to a shot and highlights the shot that is playing now.
  - No autoplay: sound starts only when the visitor presses Play.
*/
(function () {
  "use strict";
  var video = document.querySelector("[data-film]");
  if (!video) return;
  var player = video.closest(".player");
  var fsBtn = document.querySelector("[data-film-fs]");
  var playBtn = document.querySelector("[data-film-play]");
  var shots = Array.prototype.slice.call(document.querySelectorAll("[data-shot]"));

  function fmt(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }

  if (fsBtn) fsBtn.addEventListener("click", function () {
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    if (player.requestFullscreen) player.requestFullscreen().catch(function () {});
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
  });
  if (playBtn) {
    playBtn.addEventListener("click", function () { video.paused ? video.play() : video.pause(); });
    var sync = function () {
      playBtn.innerHTML = video.paused ? '▶ <span class="lbl">Play film</span>' : '❚❚ <span class="lbl">Pause film</span>';
      playBtn.setAttribute("aria-pressed", String(!video.paused));
    };
    video.addEventListener("play", sync); video.addEventListener("pause", sync);
  }

  shots.forEach(function (b) {
    var t = Number(b.getAttribute("data-shot"));
    b.querySelector(".tc").textContent = fmt(t);
    b.addEventListener("click", function () {
      video.currentTime = t + .05;
      video.play().catch(function () {});
    });
  });
  video.addEventListener("timeupdate", function () {
    var cur = 0;
    shots.forEach(function (b, i) { if (video.currentTime >= Number(b.getAttribute("data-shot"))) cur = i; });
    shots.forEach(function (b, i) { b.setAttribute("aria-current", String(i === cur)); });
  });
})();
