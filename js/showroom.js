// 3D Showroom: a real-time R34 under studio lights. Scrolling moves the camera
// around the car (front, side, wheels, rear, top); at the last stop you can drag to spin it.
// Three.js loads only when the section is near the screen; slow/no-WebGL devices get a photo.
const MODEL = "assets/3d/r34.glb";
const CREDIT = { title: "Nissan Skyline R34 GT-R", author: "Lexyc16", url: "https://sketchfab.com/3d-models/nissan-skyline-r34-gt-r-ff8fb2251dfa4bb9979e7022c5a6666c" };
// Tune per model: which way the nose points (radians around Y) and which materials are paint.
// Lexyc16 R34: paint = Material.001, headlight reflectors = Material.005, tail-lights = Material.009.
const TUNE = { rotY: 0, paint: /^Material\.001$|paint|body|carpaint|exterior/i, front: /^Material\.005$|headl|projector/i, rear: /^Material\.009$|tail|brake/i };


// Camera stops in car units: car is 4.6 long (1 unit = 1 m), nose toward +Z, wheels on y = 0.
// [camera x, y, z], [look-at x, y, z], card
const STOPS = [
  { cam: [4.4, 1.5, 5.2], at: [0, 0.55, 0], k: "BNR34 · 1999–2002", h: "Skyline GT-R", t: "The last Skyline GT-R. Built for only four years, and now one of the most wanted cars in the world.", s: [["Body", "2-door coupé"], ["Built", "1999–2002"], ["Paint", "Bayside Blue"]] },
  { cam: [1.2, 0.85, 6.2], at: [0, 0.5, 1.2], k: "Front", h: "Built to breathe", t: "The wide lower mouth feeds a big front-mount intercooler. The lip and under-tray push the nose down at speed.", s: [["Engine", "RB26DETT"], ["Layout", "Front, straight-six"], ["Cooling", "Front-mount IC"]] },
  { cam: [8.6, 1.15, 0.2], at: [0, 0.6, 0], k: "Profile", h: "Short and square", t: "Shorter than the R33 that came before it, with a stiffer body. Compact, heavy-shouldered, all business.", s: [["Length", "4,600 mm"], ["Wheelbase", "2,665 mm"], ["Weight", "≈ 1,560 kg"]] },
  { cam: [3.7, 0.6, 3.4], at: [0.7, 0.4, 1.2], k: "Corners", h: "Grip at all four", t: "ATTESA E-TS Pro all-wheel drive sends torque where the grip is. Brembo calipers sit behind 18-inch wheels.", s: [["Drive", "ATTESA AWD"], ["Brakes", "Brembo"], ["Tyres", "245/40 R18"]] },
  { cam: [-2.4, 1.25, -5.0], at: [0, 0.6, -1.2], k: "Rear", h: "Four round lights", t: "The four round tail-lights are the GT-R signature. The adjustable wing and V-Spec diffuser keep the rear planted.", s: [["Wing", "Adjustable"], ["Diffuser", "V-Spec"], ["Tail-lights", "4 × round"]] },
  { cam: [2.6, 6.4, 6.2], at: [0, 0.7, 0.2], k: "From above", h: "RB26 under the bonnet", t: "2.6-litre twin-turbo straight-six. Officially 280 PS, the Japanese gentlemen's agreement. Owners know it makes more.", s: [["Power", "280 PS (official)"], ["Torque", "392 Nm"], ["Turbos", "Twin"]] },
  { cam: [5.0, 1.7, 4.6], at: [0, 0.5, 0], k: "Your turn", h: "Spin it yourself", t: "Drag to turn the car, pick a factory colour, switch the lights on. When you're ready, the real ones are in stock.", s: [], end: true },
];
const PAINTS = [
  ["Bayside Blue", "#1f4fd6"], ["Millennium Jade", "#7f8b76"], ["Midnight Purple", "#33245e"],
  ["Sonic Silver", "#a3a7ae"], ["White Pearl", "#e9e7e2"], ["Black Pearl", "#121318"],
];

const root = document.getElementById("showroom");
if (root) init();

function init() {
  root.style.setProperty("--stops", STOPS.length);
  root.innerHTML = `
    <div class="sr-sticky">
      <div class="sr-stage" id="srStage">
        <img class="sr-poster" id="srPoster" src="assets/3d/r34-poster.jpg" alt="Nissan Skyline GT-R R34 in Bayside Blue" onerror="this.remove()">
        <div class="sr-load" id="srLoad"><i></i><span>Warming up the showroom…</span></div>
      </div>
      <div class="sr-head">
        <p class="kicker">02 — Showroom</p>
        <h2>Walk around a GT-R</h2>
      </div>
      <aside class="sr-card" id="srCard"></aside>
      <div class="sr-rail" id="srRail">${STOPS.map((s, i) => `<button data-stop="${i}" aria-label="${s.k}"><span>${s.k}</span></button>`).join("")}</div>
      <div class="sr-tools" id="srTools">
        <div class="sr-paints">${PAINTS.map((p, i) => `<button data-srpaint="${i}" style="--c:${p[1]}" title="${p[0]}" class="${i ? "" : "on"}"></button>`).join("")}<span id="srPaintName">${PAINTS[0][0]}</span></div>
        <button class="sr-btn" id="srLights" aria-pressed="false">Lights</button>
      </div>
      <p class="sr-hint" id="srHint">Scroll to walk around ↓</p>
      <p class="sr-credit">3D model: <a href="${CREDIT.url}" target="_blank" rel="noopener">“${CREDIT.title}” by ${CREDIT.author}</a> · CC BY 4.0</p>
    </div>`;

  const card = document.getElementById("srCard");
  const rail = [...root.querySelectorAll("[data-stop]")];
  let shown = -1;
  function showCard(i) {
    if (i === shown) return;
    shown = i;
    const s = STOPS[i];
    card.classList.remove("in");
    void card.offsetWidth;
    card.innerHTML = `<p class="sr-k">${s.k}</p><h3>${s.h}</h3><p>${s.t}</p>` +
      (s.s.length ? `<dl>${s.s.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>` : "") +
      (s.end ? `<a class="btn btn-red" href="#inventory">See GT-Rs in stock</a>` : "");
    card.classList.add("in");
    rail.forEach((b, k) => b.classList.toggle("on", k === i));
    root.classList.toggle("at-end", !!s.end);
  }

  // Scroll progress through the tall section: 0 at its top, STOPS.length - 1 at its end.
  function progress() {
    const r = root.getBoundingClientRect();
    const run = r.height - innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / run));
    return p * (STOPS.length - 1);
  }
  rail.forEach((b, i) => b.addEventListener("click", () => {
    const run = root.offsetHeight - innerHeight;
    scrollTo({ top: root.offsetTop + run * (i / (STOPS.length - 1)) + 2, behavior: "smooth" });
  }));
  addEventListener("scroll", () => showCard(Math.round(progress())), { passive: true });
  showCard(0);

  // Only bring in WebGL for capable devices, and only when the section is close.
  const canGL = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } })();
  const lowEnd = (navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ""))) ||
    (navigator.deviceMemory && navigator.deviceMemory < 2);
  if (!canGL || lowEnd) { root.classList.add("sr-static"); document.getElementById("srLoad")?.remove(); usePhoto(); return; }

  const io = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) { io.disconnect(); start(progress, showCard).catch(fail); }
  }, { rootMargin: "800px 0px" });
  io.observe(root);
}

function fail(err) {
  console.warn("[showroom]", err);
  root.classList.add("sr-static");
  document.getElementById("srLoad")?.remove();
  usePhoto();
}

// Fallback: a real R34 from the stock list instead of an empty stage.
function usePhoto() {
  const stage = document.getElementById("srStage");
  if (stage.querySelector("img")) return;
  const car = (window.CARS || []).find((c) => /R34/.test(c.title) && c.images?.length);
  if (car) stage.insertAdjacentHTML("afterbegin", `<img class="sr-poster" src="${car.images[0]}" alt="${car.title}">`);
}

async function start(progress, showCard) {
  const [THREE, { GLTFLoader }, { DRACOLoader }, { RoomEnvironment }] = await Promise.all([
    import("three"),
    import("three/addons/loaders/GLTFLoader.js"),
    import("three/addons/loaders/DRACOLoader.js"),
    import("three/addons/environments/RoomEnvironment.js"),
  ]);

  const stage = document.getElementById("srStage");
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

  // Studio: a dark floor that fades out, soft contact shadow, a red rim light from behind.
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: 0.55, metalness: 0.1, transparent: true, alphaMap: radial(THREE, [[0, "#fff"], [0.55, "#888"], [1, "#000"]]) }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.4), new THREE.MeshBasicMaterial({ map: radial(THREE, [[0, "rgba(0,0,0,.85)"], [0.6, "rgba(0,0,0,.45)"], [1, "rgba(0,0,0,0)"]]), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.005;
  scene.add(shadow);
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 8, 5); scene.add(key);
  const rim = new THREE.PointLight(0xff2a1f, 10, 10, 1.8); rim.position.set(-3, 2.6, -4.5); scene.add(rim);
  const fill = new THREE.PointLight(0x5b8cff, 6, 12, 1.6); fill.position.set(4, 1, -3); scene.add(fill);

  // The car
  const draco = new DRACOLoader().setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const gltf = await loader.loadAsync(new URLSearchParams(location.search).get("model") || MODEL, (e) => {
    const l = document.querySelector("#srLoad span");
    if (l && e.total) l.textContent = `Rolling it in… ${Math.round((e.loaded / e.total) * 100)}%`;
  });
  const car = new THREE.Group();
  const model = gltf.scene;
  model.rotation.y = +(new URLSearchParams(location.search).get("rot") ?? TUNE.rotY);
  car.add(model);
  // Normalise: 4.6 m long, centred, wheels on the floor.
  let box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  model.scale.setScalar(4.6 / Math.max(size.x, size.z));
  box = new THREE.Box3().setFromObject(model);
  const c = box.getCenter(new THREE.Vector3());
  model.position.sub(new THREE.Vector3(c.x, box.min.y, c.z));
  scene.add(car);

  // Paint: named materials first; otherwise the material covering the most triangles.
  const tris = new Map();
  model.traverse((o) => {
    if (!o.isMesh) return;
    const n = o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3;
    [].concat(o.material).forEach((m) => tris.set(m, (tris.get(m) || 0) + n));
  });
  let paintMats = [...tris.keys()].filter((m) => TUNE.paint.test(m.name));
  if (!paintMats.length) paintMats = [[...tris.entries()].sort((a, b) => b[1] - a[1])[0][0]];
  const paint = new THREE.MeshPhysicalMaterial({ color: PAINTS[0][1], metalness: 0.6, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04 });
  model.traverse((o) => {
    if (!o.isMesh) return;
    if (Array.isArray(o.material)) o.material = o.material.map((m) => (paintMats.includes(m) ? paint : m));
    else if (paintMats.includes(o.material)) o.material = paint;
  });

  // Lights: lamp materials glow (white front, red rear) and fake light pools on the floor
  // (textured additive planes: much cheaper than real spotlights and always visible).
  const lampMats = [...tris.keys()].filter((m) => (TUNE.front.test(m.name) || TUNE.rear.test(m.name)) && m.emissive);
  const pool = (w, l, z, col) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshBasicMaterial({ map: radial(THREE, [[0, col], [0.5, col.replace(/[\d.]+\)$/, "0.35)")], [1, "rgba(0,0,0,0)"]]), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(0, 0.012, z); m.renderOrder = 2;
    car.add(m);
    return m;
  };
  const pools = [pool(3.0, 4.2, 2.3 + 1.9, "rgba(255,240,210,0.9)"), pool(2.6, 2.2, -2.3 - 0.9, "rgba(255,30,20,0.8)")];
  let lightsOn = false, lightsT = 0;
  const lightsBtn = document.getElementById("srLights");
  lightsBtn.addEventListener("click", () => {
    lightsOn = !lightsOn;
    lightsBtn.setAttribute("aria-pressed", lightsOn);
    lampMats.forEach((m) => {
      if (!m.userData.e0) m.userData.e0 = [m.emissive.clone(), m.emissiveIntensity];
      if (lightsOn) { m.emissive.set(TUNE.rear.test(m.name) ? 0xff2010 : 0xfff1d6); m.emissiveIntensity = 3; }
      else { m.emissive.copy(m.userData.e0[0]); m.emissiveIntensity = m.userData.e0[1]; }
    });
    wake();
  });

  // Paint picker with a short colour blend.
  let fromC = paint.color.clone(), toC = paint.color.clone(), blendT = 1;
  root.querySelectorAll("[data-srpaint]").forEach((b) => b.addEventListener("click", () => {
    const [name, hex] = PAINTS[+b.dataset.srpaint];
    fromC = paint.color.clone(); toC = new THREE.Color(hex); blendT = 0;
    document.getElementById("srPaintName").textContent = name;
    root.querySelectorAll("[data-srpaint]").forEach((x) => x.classList.toggle("on", x === b));
    wake();
  }));

  // Drag to spin (only at the last stop, so normal scrolling still works on phones).
  let spin = 0, spinV = 0, dragging = false, lastX = 0;
  const cv = renderer.domElement;
  cv.addEventListener("pointerdown", (e) => { if (!root.classList.contains("at-end")) return; dragging = true; lastX = e.clientX; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", (e) => { if (!dragging) return; spinV = (e.clientX - lastX) * 0.008; spin += spinV; lastX = e.clientX; wake(); });
  cv.addEventListener("pointerup", () => (dragging = false));
  cv.addEventListener("pointercancel", () => (dragging = false));

  let zoomOut = 1;
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    zoomOut = w / h < 0.6 ? 1.55 : w / h < 0.8 ? 1.35 : 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Phones (portrait): widen the view so the whole car fits.
    camera.fov = camera.aspect < 0.8 ? 52 : camera.aspect < 1.2 ? 44 : camera.aspect < 1.65 ? 39 : 32;
    // Wide screens: nudge the car left so the info card on the right never covers it.
    if (camera.aspect > 1.2) camera.setViewOffset(w, h, w * (camera.aspect < 1.65 ? 0.14 : 0.09), 0, w, h); else camera.clearViewOffset();
    // Phones: nudge the car up, above the card at the bottom.
    if (camera.aspect < 0.8) camera.setViewOffset(w, h, 0, h * 0.14, w, h);
    camera.updateProjectionMatrix();
    wake();
  }
  addEventListener("resize", resize);

  // Camera path: smooth blend between stops, eased, plus a slow idle orbit.
  const V = (a) => new THREE.Vector3(...a);
  const cams = STOPS.map((s) => V(s.cam)), ats = STOPS.map((s) => V(s.at));
  const curCam = cams[0].clone(), curAt = ats[0].clone();
  const ease = (t) => t * t * (3 - 2 * t);
  function targetAt(p) {
    const i = Math.min(STOPS.length - 2, Math.floor(p)), t = ease(Math.min(1, Math.max(0, p - i)));
    // Swing around the car instead of cutting through it: lerp in spherical coordinates.
    const a = new THREE.Spherical().setFromVector3(cams[i]), b = new THREE.Spherical().setFromVector3(cams[i + 1]);
    let dθ = b.theta - a.theta; if (dθ > Math.PI) dθ -= 2 * Math.PI; if (dθ < -Math.PI) dθ += 2 * Math.PI;
    const s = new THREE.Spherical(a.radius + (b.radius - a.radius) * t, a.phi + (b.phi - a.phi) * t, a.theta + dθ * t);
    const at = ats[i].clone().lerp(ats[i + 1], t);
    // Narrow screens: step back so the whole car fits the width.
    const cam = new THREE.Vector3().setFromSpherical(s).sub(at).multiplyScalar(zoomOut).add(at);
    return [cam, at];
  }

  let visible = true, raf = 0, clock = new THREE.Clock();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(root);
  function wake() { if (!raf && visible) raf = requestAnimationFrame(frame); }
  function frame() {
    raf = 0;
    const dt = Math.min(0.05, clock.getDelta()), time = clock.elapsedTime;
    const p = progress();
    showCard(Math.round(p));
    const [tc, ta] = targetAt(p);
    const k = 1 - Math.pow(0.0015, dt);
    curCam.lerp(tc, k); curAt.lerp(ta, k);
    camera.position.copy(curCam).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(time * 0.25) * 0.04);
    camera.lookAt(curAt);
    if (!dragging) { spinV *= 0.94; spin += spinV; if (!root.classList.contains("at-end")) spin *= 0.92; }
    car.rotation.y = spin;
    if (blendT < 1) { blendT = Math.min(1, blendT + dt * 2.5); paint.color.copy(fromC).lerp(toC, ease(blendT)); }
    rim.intensity = 10 + Math.sin(time * 0.8) * 2.5;
    lightsT += ((lightsOn ? 1 : 0) - lightsT) * Math.min(1, dt * 6);
    pools[0].material.opacity = lightsT * (0.55 + Math.sin(time * 30) * 0.01);
    pools[1].material.opacity = lightsT * 0.7;
    renderer.toneMappingExposure = 1 - lightsT * 0.12;
    renderer.render(scene, camera);
    wake(); // keep the idle motion alive while visible; pauses automatically off-screen
  }

  resize();
  root.classList.add("sr-live");
  document.getElementById("srLoad")?.remove();
  document.getElementById("srPoster")?.remove();
  window.__showroom = { THREE, scene, camera, renderer, model, materials: [...tris.keys()].map((m) => m.name) };
}

function radial(THREE, stops) {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d"), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  stops.forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
