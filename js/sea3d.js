/*
  Shared 3D helpers for the home hero and the 3D Graphics page (Three.js r147, classic scripts).
  - hasWebGL(): can this browser draw 3D?
  - loadModel(name): loads a Quaternius model. It first uses the copy embedded in
    js/models/models-embedded.js (works even when the page is opened as file://),
    otherwise it loads assets/models/<name>.glb over HTTP.
  - fit(gltf, length, mixers): clones the model, scales it to `length` units, centres it,
    turns it so the head points to +X and starts its swim animation (AnimationMixer).
  - renderer(), lights(): renderer with sRGB output + ACES tone mapping, and the shared lighting.
*/
(function () {
  "use strict";
  var T = window.THREE;

  // which way each model's head points in the file (checked by eye)
  var HEAD = { whale: 1, dolphin: 1, fish1: 1, manta_ray: 1 };

  function hasWebGL() {
    if (!T) return false;
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (e) { return false; }
  }

  function b64ToBuffer(b64) {
    var bin = atob(b64), len = bin.length, bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  var cache = {};
  function loadModel(name, base) {
    if (cache[name]) return cache[name];
    var loader = new T.GLTFLoader();
    var embedded = window.SANCTUARY_MODELS && window.SANCTUARY_MODELS[name];
    cache[name] = new Promise(function (resolve, reject) {
      if (embedded) {
        loader.parse(b64ToBuffer(embedded), "", resolve, reject);
      } else {
        loader.load((base || "assets/models/") + name + ".glb", resolve, undefined, reject);
      }
    });
    return cache[name];
  }

  function fit(gltf, name, length, mixers) {
    var m = T.SkeletonUtils ? T.SkeletonUtils.clone(gltf.scene) : gltf.scene.clone();
    var box = new T.Box3().setFromObject(m), size = box.getSize(new T.Vector3());
    m.scale.setScalar(length / Math.max(size.x, size.y, size.z));
    box.setFromObject(m);
    m.position.sub(box.getCenter(new T.Vector3()));
    var turn = new T.Group();
    turn.rotation.y = (HEAD[name] || -1) * Math.PI / 2;
    turn.add(m);
    var holder = new T.Group();
    holder.add(turn);
    if (gltf.animations && gltf.animations.length && mixers) {
      var mixer = new T.AnimationMixer(m);
      var action = mixer.clipAction(gltf.animations[0]);
      action.play();
      action.time = Math.random() * gltf.animations[0].duration;
      holder.userData.mixer = mixer;
      mixers.push(mixer);
    }
    return holder;
  }

  function renderer(opts) {
    opts = opts || {};
    if (T.ColorManagement) T.ColorManagement.legacyMode = false;
    var r = new T.WebGLRenderer({ antialias: opts.antialias !== false, alpha: true, powerPreference: "low-power" });
    r.setClearColor(0x000000, 0);
    r.outputEncoding = T.sRGBEncoding;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.15;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxDpr || 2));
    return r;
  }

  function lights(scene) {
    scene.add(new T.HemisphereLight(0xbfe6ef, 0x1d4660, 1.0));
    var sun = new T.DirectionalLight(0xffffff, 1.1);
    sun.position.set(2, 10, 6);
    scene.add(sun);
    var under = new T.DirectionalLight(0x8fc3d2, 0.45);
    under.position.set(-1, -6, 4);
    scene.add(under);
  }

  // Rising particles ("marine snow" / bubbles)
  function particles(count, spread) {
    var g = new T.BufferGeometry(), p = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
      p[i * 3] = (Math.random() - .5) * spread.x;
      p[i * 3 + 1] = (Math.random() - .5) * spread.y;
      p[i * 3 + 2] = (Math.random() - .5) * spread.z;
    }
    g.setAttribute("position", new T.BufferAttribute(p, 3));
    var pts = new T.Points(g, new T.PointsMaterial({ color: 0xcfeff5, size: .05, transparent: true, opacity: .55, depthWrite: false }));
    pts.userData.step = function (dt) {
      for (var i = 0; i < count; i++) {
        p[i * 3 + 1] += dt * .25;
        if (p[i * 3 + 1] > spread.y / 2) p[i * 3 + 1] = -spread.y / 2;
      }
      g.attributes.position.needsUpdate = true;
    };
    return pts;
  }

  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var isSmall = Math.min(window.innerWidth, window.innerHeight) < 600;

  window.Sea3D = { hasWebGL: hasWebGL, loadModel: loadModel, fit: fit, renderer: renderer, lights: lights, particles: particles, reduceMotion: reduceMotion, isSmall: isSmall };
})();
