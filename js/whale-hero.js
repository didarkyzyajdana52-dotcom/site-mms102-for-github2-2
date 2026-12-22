/*
  Home page hero: a 3D blue whale slowly swimming in deep water (Three.js r147).
  - Model: assets/models/whale.glb (Quaternius, CC0), its own swim clip plays through AnimationMixer.
  - The whale glides in place: slow drift, rise and fall, pitch, roll and a gently swinging heading.
  - Depth gradient (CSS), god rays from the surface, slowly rising particles, fog.
  - Camera parallax from the mouse or from tilting the phone.
  - Pause / Play button; starts paused with "reduce motion"; stops drawing when the hero is
    off-screen or the tab is hidden; shows a picture if WebGL or the model is not available.
  Settings: window.WHALE_CONFIG below. To use your own Blender whale, export it as .glb
  (up to 3 MB), put it in assets/models/ and set modelUrl.
*/
window.WHALE_CONFIG = Object.assign({
  modelUrl: null,          // e.g. "assets/models/my-whale.glb" (needs a local server); null = built-in whale.glb
  modelScale: 1,           // bigger / smaller
  modelRotationY: 0,       // extra turn in radians if your model faces the wrong way
  swimSpeed: 1
}, window.WHALE_CONFIG || {});

(function () {
  "use strict";
  var hero = document.querySelector("[data-whale-hero]");
  if (!hero) return;
  var mount = hero.querySelector(".hero-canvas");
  var pauseBtn = hero.querySelector("[data-whale-pause]");
  var loader = hero.querySelector(".loader");
  var hint = hero.querySelector("[data-whale-hint]");
  var CFG = window.WHALE_CONFIG;
  var S = window.Sea3D;

  function fallback(why) {
    hero.classList.add("is-fallback");
    if (pauseBtn) pauseBtn.hidden = true;
    if (loader) loader.hidden = true;
    if (hint) hint.hidden = true;
    if (window.console) console.info("[whale] picture instead of 3D:", why);
  }
  if (!S || !S.hasWebGL()) { fallback("WebGL not available"); return; }

  var T = THREE;
  var renderer;
  try { renderer = S.renderer({ maxDpr: S.isSmall ? 1.5 : 2 }); } catch (e) { fallback(e.message); return; }
  renderer.domElement.setAttribute("aria-hidden", "true");
  mount.appendChild(renderer.domElement);

  var scene = new T.Scene();
  scene.fog = new T.Fog(0x0b3550, 12, 30);
  var camera = new T.PerspectiveCamera(35, 2, .1, 100);
  camera.position.set(0, 0, 14);
  S.lights(scene);

  // ---- god rays: soft vertical light shafts from the surface ----
  var rayTex = (function () {
    var c = document.createElement("canvas"); c.width = 64; c.height = 256;
    var g = c.getContext("2d");
    var v = g.createLinearGradient(0, 0, 0, 256);
    v.addColorStop(0, "rgba(255,255,255,0.9)"); v.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = v; g.fillRect(0, 0, 64, 256);
    g.globalCompositeOperation = "destination-in";
    var h = g.createLinearGradient(0, 0, 64, 0);
    h.addColorStop(0, "rgba(0,0,0,0)"); h.addColorStop(.5, "rgba(0,0,0,1)"); h.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = h; g.fillRect(0, 0, 64, 256);
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  })();
  var rays = [];
  var rayCount = S.isSmall ? 3 : 6;
  for (var i = 0; i < rayCount; i++) {
    var mat = new T.MeshBasicMaterial({ map: rayTex, color: 0x9fe3e0, transparent: true, opacity: .1 + Math.random() * .08, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide });
    var ray = new T.Mesh(new T.PlaneGeometry(1.4 + Math.random() * 1.6, 18), mat);
    ray.position.set(-9 + i * (18 / rayCount) + Math.random(), 3, -4 - Math.random() * 3);
    ray.rotation.z = -.25 + Math.random() * .1;
    ray.userData = { ph: Math.random() * 6, base: mat.opacity, x: ray.position.x };
    rays.push(ray); scene.add(ray);
  }

  var snow = S.particles(S.isSmall ? 120 : 260, { x: 26, y: 14, z: 10 });
  scene.add(snow);

  // ---- whale ----
  var mixers = [], whale = null, holder = new T.Group();
  scene.add(holder);
  var loadPromise = CFG.modelUrl
    ? new Promise(function (res, rej) { new T.GLTFLoader().load(CFG.modelUrl, res, undefined, rej); })
    : S.loadModel("whale");
  loadPromise.then(function (gltf) {
    whale = S.fit(gltf, "whale", 5.4 * CFG.modelScale, mixers);
    whale.children[0].rotation.y += CFG.modelRotationY;
    holder.add(whale);
    if (loader) loader.hidden = true;
    renderOnce();
  }).catch(function (e) { fallback("model failed to load: " + (e && e.message)); });

  // ---- layout ----
  var aspect = 2, anchor = new T.Vector3(3.5, .2, 0), roam = 1;
  function resize() {
    var w = mount.clientWidth || 1, h = mount.clientHeight || 1;
    aspect = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = aspect; camera.updateProjectionMatrix();
    var halfW = Math.tan(T.MathUtils.degToRad(17.5)) * 14 * aspect;
    if (aspect > 1.1) { anchor.set(halfW * .52, .5, 0); roam = Math.min(1, halfW / 9); }
    else { anchor.set(.4, 3.2, -3); roam = .35; }
    renderOnce();
  }
  window.addEventListener("resize", resize);

  // ---- parallax: mouse on desktop, tilt on phones ----
  var target = { x: 0, y: 0 }, look = { x: 0, y: 0 };
  hero.addEventListener("pointermove", function (e) {
    var r = hero.getBoundingClientRect();
    target.x = ((e.clientX - r.left) / r.width - .5) * 2;
    target.y = ((e.clientY - r.top) / r.height - .5) * 2;
  });
  window.addEventListener("deviceorientation", function (e) {
    if (e.gamma == null) return;
    target.x = Math.max(-1, Math.min(1, e.gamma / 30));
    target.y = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
  });

  // ---- animation ----
  var time = 0, last = performance.now(), running = !S.reduceMotion, visible = true, raf = 0;
  function place(t) {
    var a = t * .22 * CFG.swimSpeed;
    // the whale glides slowly in place: a gentle drift, a slow rise and fall,
    // and a heading that swings a little towards and away from the camera
    holder.position.set(
      anchor.x + Math.sin(a * .7) * .9 * roam,
      anchor.y + Math.sin(a) * .45 + Math.sin(t * .9) * .08,
      anchor.z + Math.sin(a * .5) * 1.2 - 1);
    var yaw = -.3 + Math.sin(a * .5) * .35;            // mostly side-on, head to the right
    var pitch = Math.cos(a) * .12;                    // nose follows the rise and fall
    holder.rotation.set(0, yaw, 0);
    holder.rotateZ(pitch);
    holder.rotateX(Math.sin(a * .8) * .1);            // slight roll
  }
  function step(dt) {
    time += dt;
    place(time);
    mixers.forEach(function (m) { m.update(dt * CFG.swimSpeed); });
    snow.userData.step(dt);
    rays.forEach(function (r) {
      r.material.opacity = r.userData.base * (.7 + .3 * Math.sin(time * .5 + r.userData.ph));
      r.position.x = r.userData.x + Math.sin(time * .15 + r.userData.ph) * .4;
    });
  }
  function draw() {
    look.x += (target.x - look.x) * .04;
    look.y += (target.y - look.y) * .04;
    camera.position.x = look.x * .9;
    camera.position.y = -look.y * .5;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  function renderOnce() { place(time); mixers.forEach(function (m) { m.update(0); }); draw(); }
  function frame(now) {
    raf = 0;
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    if (running) step(dt);
    draw();
    loop();
  }
  function loop() { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; visible ? loop() : stop(); }).observe(hero);
  }
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : loop(); });

  function setRunning(on) {
    running = on;
    if (pauseBtn) {
      pauseBtn.textContent = on ? "Pause animation" : "Play animation";
      pauseBtn.setAttribute("aria-pressed", String(!on));
    }
  }
  if (pauseBtn) pauseBtn.addEventListener("click", function () { setRunning(!running); });
  setRunning(running);

  resize();
  loop();
})();
