/*
  3D Graphics page: a carousel of three sea animals, each a separate 3D model
  (Quaternius "Animated Fish Pack", CC0) with its own swim animation.
  - Interactive viewer: OrbitControls — drag to rotate, wheel / pinch / + − buttons to zoom
    (limited min / max distance), "Reset view" button.
  - Change animal: ‹ › buttons, the dots, the ← → keys, or a swipe / mouse drag on the bottom bar.
    (Swiping on the 3D view itself rotates the model, so the two never conflict.)
  - One WebGL renderer for the whole carousel; only the active animal is drawn;
    the other models load only when needed. Drawing stops when the viewer is off-screen.
*/
(function () {
  "use strict";
  var root = document.querySelector("[data-carousel]");
  if (!root) return;
  var stage = root.querySelector(".stage");
  var info = root.querySelector(".slide-info");
  var dotsWrap = root.querySelector(".dots");
  var countEl = root.querySelector(".carousel-count");
  var loaderEl = stage.querySelector(".loader");
  var S = window.Sea3D;

  var SLIDES = [
    {
      key: "dolphin", name: "Bottlenose dolphin", latin: "Tursiops truncatus",
      facts: [["Length", "2–4 m"], ["Lives in", "Warm and temperate seas worldwide"], ["Fun fact", "Each dolphin has its own 'signature whistle' that works like a name."]],
      title: "Dolphin · animated model", concept: "Show a toothed cousin of the blue whale and how it swims: the tail moves up and down, not side to side like a fish.",
      tools: ["Blender", "Three.js", "GLTFLoader", "AnimationMixer"],
      work: "Converted the FBX model to .glb in Blender, recoloured it to a grey-blue with a light belly using vertex colours, kept the swim clip, then in Three.js scaled it to 2.6 units, centred it, and added a slow bob and roll on top of the clip.",
      author: "Aisha: model preparation and scene · Aidana: colours and lighting"
    },
    {
      key: "fish", name: "School of fish", latin: "Small schooling fish",
      facts: [["Length", "10–30 cm each"], ["Lives in", "Open ocean and coasts, in schools of thousands"], ["Fun fact", "A school turns together because each fish copies its nearest neighbours."]],
      title: "Fish school · 10 clones", concept: "Show many animals moving together from one model, the way large schools gather where whales feed.",
      tools: ["Blender", "Three.js", "SkeletonUtils.clone", "AnimationMixer"],
      work: "Made 10 copies of one fish with SkeletonUtils.clone so each keeps its own skeleton, gave each copy a different radius, height, speed and animation start time, and moved them on a circle so the school swims around the centre.",
      author: "Aidana: school motion code · Aisha: model export"
    },
    {
      key: "manta_ray", name: "Manta ray", latin: "Mobula birostris",
      facts: [["Wingspan", "up to 7 m"], ["Lives in", "Tropical and subtropical oceans"], ["Fun fact", "Like the blue whale, the giant manta is a filter feeder that eats plankton."]],
      title: "Manta ray · animated model", concept: "Show a giant filter feeder that 'flies' through the water, as a contrast to the whale's long body.",
      tools: ["Blender", "Three.js", "AnimationMixer", "OrbitControls"],
      work: "Converted the model to .glb, slowed its wing-beat clip to 70 % speed so it looks heavy and calm, tilted it slightly while it glides, and set the camera limits so the whole wingspan stays in view when zooming.",
      author: "Aisha: animation timing · Aidana: camera and controls"
    }
  ];

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  var index = 0;
  function renderInfo(i) {
    var s = SLIDES[i];
    info.innerHTML =
      '<div class="animal">' +
        '<p class="label label--brand">Model ' + (i + 1) + ' of ' + SLIDES.length + '</p>' +
        '<h2 class="display-m">' + esc(s.name) + '</h2>' +
        '<p class="small"><i>' + esc(s.latin) + '</i></p>' +
        '<dl class="animal-facts">' + s.facts.map(function (f) { return '<dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd>'; }).join("") + '</dl>' +
      '</div>' +
      '<div class="work-info animal">' +
        '<dl>' +
          '<dt>Title</dt><dd>' + esc(s.title) + '</dd>' +
          '<dt>Concept / purpose</dt><dd>' + esc(s.concept) + '</dd>' +
          '<dt>Tools and techniques</dt><dd><ul class="chips">' + s.tools.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul></dd>' +
          '<dt>Work performed</dt><dd>' + esc(s.work) + '</dd>' +
          '<dt>Author and contributions</dt><dd>' + esc(s.author) + '</dd>' +
        '</dl>' +
      '</div>';
    countEl.textContent = (i + 1) + " / " + SLIDES.length + " · " + s.name;
    dotsWrap.querySelectorAll("button").forEach(function (b, j) { b.setAttribute("aria-current", String(j === i)); });
  }

  // dots
  SLIDES.forEach(function (s, i) {
    var b = document.createElement("button");
    b.type = "button"; b.setAttribute("aria-label", "Show " + s.name);
    b.addEventListener("click", function () { go(i); });
    dotsWrap.appendChild(b);
  });
  renderInfo(0);

  // ---------- 3D ----------
  var has3D = S && S.hasWebGL();
  var T = window.THREE, renderer, camera, controls, scenes = [], mixers = [], built = [];
  var HOME = { dolphin: [0, 1.2, 7], fish: [0, 1.6, 7.5], manta_ray: [0, 2.6, 7] };

  if (has3D) {
    try {
      renderer = S.renderer({ maxDpr: S.isSmall ? 1.5 : 2 });
    } catch (e) { has3D = false; }
  }
  if (!has3D) {
    stage.classList.add("is-fallback");
    if (loaderEl) loaderEl.hidden = true;
  } else {
    renderer.domElement.setAttribute("aria-label", "3D model viewer. Drag to rotate, scroll or pinch to zoom.");
    renderer.domElement.setAttribute("role", "img");
    stage.insertBefore(renderer.domElement, stage.firstChild);
    camera = new T.PerspectiveCamera(38, 1, .1, 100);
    controls = new T.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = .08;
    controls.enablePan = false;
    controls.minDistance = 3; controls.maxDistance = 14;
    controls.target.set(0, 0, 0);

    SLIDES.forEach(function () {
      var sc = new T.Scene();
      sc.fog = new T.Fog(0x0b3a50, 12, 30);
      S.lights(sc);
      sc.add(S.particles(S.isSmall ? 50 : 110, { x: 14, y: 8, z: 10 }));
      scenes.push(sc);
    });

    var resize = function () {
      var w = stage.clientWidth || 1, h = stage.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", resize);
    resize();

    var buildSlide = function (i) {
      if (built[i]) return built[i];
      var s = SLIDES[i], sc = scenes[i];
      var mx = [];
      if (s.key === "fish") {
        built[i] = S.loadModel("fish1").then(function (g) {
          var fish = [];
          for (var k = 0; k < 10; k++) {
            var f = S.fit(g, "fish1", .8, mx);
            f.userData = { a: k / 10 * Math.PI * 2, r: 1.4 + Math.random() * 1.1, y: (Math.random() - .5) * 1.4, sp: .85 + Math.random() * .3, ph: Math.random() * 6 };
            fish.push(f); sc.add(f);
          }
          sc.userData.update = function (t) {
            fish.forEach(function (f) {
              var o = f.userData, a = o.a + t * .45 * o.sp;
              f.position.set(Math.cos(a) * o.r, o.y + Math.sin(t * 1.3 + o.ph) * .12, Math.sin(a) * o.r);
              f.rotation.set(0, Math.atan2(-Math.cos(a), -Math.sin(a)), 0);   // face along the circle
            });
          };
          mixers[i] = mx;
        });
      } else {
        built[i] = S.loadModel(s.key).then(function (g) {
          var len = s.key === "manta_ray" ? 3.6 : 3.4;
          var m = S.fit(g, s.key, len, mx);
          sc.add(m);
          if (s.key === "manta_ray") mx.forEach(function (x) { x.timeScale = .7; });
          sc.userData.update = function (t) {
            m.position.y = Math.sin(t * .8) * .18;
            m.rotation.z = Math.sin(t * .6) * .06;
            m.rotation.x = s.key === "manta_ray" ? Math.sin(t * .5) * .12 : Math.sin(t * .7) * .05;
          };
          mixers[i] = mx;
        });
      }
      return built[i];
    };

    var resetView = function () {
      var p = HOME[SLIDES[index].key];
      camera.position.set(p[0], p[1], p[2]);
      controls.target.set(0, 0, 0);
      controls.update();
    };
    var zoom = function (f) {
      var off = camera.position.clone().sub(controls.target);
      var d = Math.max(controls.minDistance, Math.min(controls.maxDistance, off.length() * f));
      camera.position.copy(controls.target).add(off.setLength(d));
      controls.update();
    };
    stage.querySelector("[data-zoom-in]").addEventListener("click", function () { zoom(.8); });
    stage.querySelector("[data-zoom-out]").addEventListener("click", function () { zoom(1.25); });
    stage.querySelector("[data-reset]").addEventListener("click", resetView);

    // render loop: only the active scene, only while visible
    var clock = 0, last = performance.now(), raf = 0, visible = true, paused = false;
    var frame = function (now) {
      raf = 0;
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!paused) {
        clock += dt;
        (mixers[index] || []).forEach(function (m) { m.update(dt); });
        scenes[index].children.forEach(function (c) { if (c.userData.step) c.userData.step(dt); });
        if (scenes[index].userData.update) scenes[index].userData.update(clock);
      }
      controls.update();
      renderer.render(scenes[index], camera);
      loop();
    };
    var loop = function () { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) loop(); }).observe(stage);
    document.addEventListener("visibilitychange", loop);
    var pauseBtn = stage.querySelector("[data-pause]");
    paused = S.reduceMotion;
    var syncPause = function () { pauseBtn.textContent = paused ? "▶" : "❚❚"; pauseBtn.setAttribute("aria-label", paused ? "Play animation" : "Pause animation"); };
    pauseBtn.addEventListener("click", function () { paused = !paused; syncPause(); });
    syncPause();

    var showLoaded = function (i) {
      if (loaderEl) loaderEl.hidden = false;
      buildSlide(i).then(function () {
        if (i === index && loaderEl) loaderEl.hidden = true;
        // load the next animal in the background
        var n = (i + 1) % SLIDES.length;
        (window.requestIdleCallback || setTimeout)(function () { buildSlide(n); });
      }).catch(function () {
        stage.classList.add("is-fallback");
        if (loaderEl) loaderEl.hidden = true;
      });
    };
    resetView();
    showLoaded(0);
    loop();
  }

  // ---------- switching ----------
  var busy = false;
  function go(i, dir) {
    i = (i + SLIDES.length) % SLIDES.length;
    if (i === index || busy) return;
    busy = true;
    dir = dir || (i > index ? 1 : -1);
    info.style.setProperty("--dir", (dir > 0 ? -16 : 16) + "px");
    stage.classList.add("is-switching");
    info.classList.add("is-switching");
    var half = S && S.reduceMotion ? 0 : 200;
    setTimeout(function () {
      index = i;
      renderInfo(i);
      info.style.setProperty("--dir", (dir > 0 ? 16 : -16) + "px");
      if (has3D) { resetView(); showLoaded(i); }
      requestAnimationFrame(function () {
        stage.classList.remove("is-switching");
        info.classList.remove("is-switching");
        setTimeout(function () { busy = false; }, half);
      });
    }, half);
  }
  root.querySelector("[data-prev]").addEventListener("click", function () { go(index - 1, -1); });
  root.querySelector("[data-next]").addEventListener("click", function () { go(index + 1, 1); });
  document.addEventListener("keydown", function (e) {
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || e.target.closest(".assistant")) return;
    if (e.key === "ArrowRight") go(index + 1, 1);
    if (e.key === "ArrowLeft") go(index - 1, -1);
  });

  // swipe / drag on the bottom bar
  var bar = root.querySelector(".carousel-nav"), sx = null;
  bar.addEventListener("pointerdown", function (e) { if (e.target.closest("button")) return; sx = e.clientX; });
  window.addEventListener("pointerup", function (e) {
    if (sx == null) return;
    var dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
})();
