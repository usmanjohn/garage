/* "Drive the RB26": a small physics + sound model of an R34 GT-R.
   Gear ratios: Getrag 6-speed 3.827/2.360/1.685/1.312/1.000/0.793, final 3.545, 245/40R18. */
(() => {
  const root = document.getElementById("drive");
  if (!root) return;

  const RATIOS = [3.827, 2.36, 1.685, 1.312, 1.0, 0.793];
  const FINAL = 3.545, R_TIRE = 0.3266, MASS = 1640, G = 9.81;
  const IDLE = 900, LIMIT = 8000, SLOWMO = 40;
  const TQ = [[0, 160], [1000, 200], [2000, 250], [3000, 330], [4000, 385], [4400, 392], [5000, 388],
    [6000, 370], [6800, 340], [7500, 300], [8000, 270], [9000, 200]];
  const FIRE = [0, 480, 240, 600, 120, 360]; // crank deg (of 720) each cylinder 1..6 fires: order 1-5-3-6-2-4
  const tq = (r) => {
    for (let i = 1; i < TQ.length; i++) if (r <= TQ[i][0]) {
      const [a, ta] = TQ[i - 1], [b, tb] = TQ[i];
      return ta + (tb - ta) * (r - a) / (b - a);
    }
    return 200;
  };

  root.innerHTML = `
  <div class="section-head">
    <div><p class="kicker">03 — Drive it</p><h2>Push the RB26</h2></div>
    <p class="section-note">A live model built on the real gear ratios and torque curve. Hold the throttle, shift through the gears, and watch the engine breathe. Sound on.</p>
  </div>
  <div class="sim">
    <div class="sim-road" id="road">
      <video id="roadVid" muted playsinline loop preload="none" poster="assets/drive-pov.jpg" aria-hidden="true"></video>
      <canvas class="road-streaks" id="roadStreaks"></canvas>
      <div class="road-fx"></div>
      <div class="road-hud"><span>Driver's view</span><b><i id="roadSpd">0</i> km/h · <i id="roadGear">N</i></b></div>
      <span class="road-credit">Stock POV footage · Mixkit</span>
    </div>
    <div class="sim-engine">
      <div class="sim-label"><span>RB26DETT · cutaway</span><span>shown at 1/${SLOWMO} speed</span></div>
      <svg viewBox="0 0 640 300" id="engSvg" class="eng-svg">
        <g id="turbos">
          <g transform="translate(530 70)"><circle r="34" class="t-case"/><g class="t-wheel" id="tw1">${blades()}</g><text y="56">TURBO 1</text></g>
          <g transform="translate(530 190)"><circle r="34" class="t-case"/><g class="t-wheel" id="tw2">${blades()}</g><text y="56">TURBO 2</text></g>
        </g>
        <path d="M455 70 H496 M455 190 H496" class="pipe" id="exPipe"/>
        <line x1="40" y1="250" x2="440" y2="250" class="crank-axle"/>
        <g id="cyls"></g>
      </svg>
      <div class="ecg">
        <canvas id="ecg" height="70"></canvas>
        <div class="ecg-read"><b id="bpm">0</b><span>engine pulse · bpm</span><em id="fever"></em></div>
      </div>
    </div>
    <div class="sim-dash">
      <canvas id="tach" width="300" height="300"></canvas>
      <div class="dash-digital">
        <div class="dd-speed"><b id="spd">0</b><span>km/h</span></div>
        <div class="dd-gear"><b id="gearBig">N</b><span>gear</span></div>
      </div>
      <div class="bars">
        <label>Boost <span id="boostTxt">-0.6 bar</span><i><b id="boostBar"></b></i></label>
        <label>Water <span id="tempTxt">82 °C</span><i><b id="tempBar"></b></i></label>
      </div>
      <div class="timers"><div><span>0–100 km/h</span><b id="t100">–</b></div><div><span>Best</span><b id="tBest">–</b></div></div>
      <div class="sim-msg" id="simMsg"></div>
    </div>
    <div class="sim-controls">
      <svg viewBox="0 0 220 170" class="shifter" id="shifter" aria-label="Gear shifter">
        <path d="M40 30 V140 M110 30 V140 M180 30 V140 M40 85 H180" class="gate"/>
        ${[["1", 40, 30], ["2", 40, 140], ["3", 110, 30], ["4", 110, 140], ["5", 180, 30], ["6", 180, 140], ["N", 110, 85]]
          .map(([g, x, y]) => `<g class="gate-pos" data-gear="${g}" transform="translate(${x} ${y})"><circle r="20"/><text>${g}</text></g>`).join("")}
        <circle id="knob" r="13" cx="110" cy="85" class="knob"/>
      </svg>
      <div class="pedals">
        <button class="pedal brake" id="brake"><span>BRAKE</span><small>S / ↓</small></button>
        <button class="pedal gas" id="gas"><span>THROTTLE</span><small>hold W / ↑ / Space</small></button>
      </div>
      <div class="toggles">
        <label><input type="checkbox" id="optSound" checked> Sound</label>
        <label><input type="checkbox" id="optAuto"> Auto-shift</label>
        <label><input type="checkbox" id="optLimiter" checked> JDM 180 km/h limiter</label>
        <p class="hint">Shift: Q / E or keys 1–6, N. Japanese-market cars left the factory limited to 180 km/h.</p>
      </div>
    </div>
  </div>`;

  function blades() {
    return Array.from({ length: 9 }, (_, i) => `<path d="M0 0 Q 10 -8 26 ${-4 + (i % 2)}" transform="rotate(${i * 40})"/>`).join("") + `<circle r="6"/>`;
  }

  /* ---------- engine drawing ---------- */
  const cylG = document.getElementById("cyls");
  const cyl = [];
  for (let i = 0; i < 6; i++) {
    const x = 70 + i * 64;
    cylG.insertAdjacentHTML("beforeend", `
      <g class="cyl-g">
        <rect x="${x - 24}" y="40" width="48" height="140" rx="4" class="bore"/>
        <rect x="${x - 22}" y="42" width="44" height="40" class="burn" id="burn${i}"/>
        <circle cx="${x}" cy="36" r="5" class="plug" id="plug${i}"/>
        <line id="rod${i}" class="rod"/>
        <rect id="pis${i}" x="${x - 21}" width="42" height="26" rx="3" class="piston"/>
        <circle id="pin${i}" r="6" class="crankpin"/>
        <text x="${x}" y="290" class="cyl-num">${i + 1}</text>
      </g>`);
    cyl.push({ x, pis: q(`#pis${i}`), rod: q(`#rod${i}`), pin: q(`#pin${i}`), burn: q(`#burn${i}`), plug: q(`#plug${i}`) });
  }
  function q(s) { return root.querySelector(s); }

  /* ---------- state ---------- */
  const S = { v: 0, rpm: IDLE, gear: 0, thr: 0, brk: 0, boost: 0, temp: 82, crank: 0, slip: IDLE,
    t0: null, best: +localStorage.getItem("gdBest100") || null, lastFire: -1 };
  const $ = (id) => document.getElementById(id);
  const opt = { sound: $("optSound"), auto: $("optAuto"), lim: $("optLimiter") };

  /* ---------- sound (synthesised, nothing downloaded) ---------- */
  let A = null;
  function audioInit() {
    if (A || !opt.sound.checked) return;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 2.4); }
    shaper.curve = curve;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 5;
    shaper.connect(lp); lp.connect(master);
    const mk = (type, g) => { const o = ctx.createOscillator(); o.type = type; const gn = ctx.createGain(); gn.gain.value = g; o.connect(gn); gn.connect(shaper); o.start(); return o; };
    const o1 = mk("sawtooth", 0.5), o2 = mk("square", 0.25), o3 = mk("sawtooth", 0.18);
    const whistle = ctx.createOscillator(); whistle.type = "sine";
    const wg = ctx.createGain(); wg.gain.value = 0; whistle.connect(wg); wg.connect(ctx.destination); whistle.start();
    const noise = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    A = { ctx, master, lp, o1, o2, o3, whistle, wg, noise };
  }
  function bov() { // blow-off valve "pssh"
    if (!A || !opt.sound.checked) return;
    const { ctx, noise } = A;
    const src = ctx.createBufferSource(); src.buffer = noise;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2200; bp.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.35 * S.boost, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    src.connect(bp); bp.connect(g); g.connect(ctx.destination); src.start();
  }
  function audioTick(cut) {
    if (!A) return;
    const t = A.ctx.currentTime, f = (S.rpm / 60) * 3; // straight-six: 3 firing pulses per revolution
    A.o1.frequency.setTargetAtTime(f, t, 0.02);
    A.o2.frequency.setTargetAtTime(f / 2, t, 0.02);
    A.o3.frequency.setTargetAtTime(f * 2, t, 0.02);
    A.lp.frequency.setTargetAtTime(250 + S.thr * 2200 + S.rpm * 0.25, t, 0.05);
    const vol = opt.sound.checked && (inView || S.thr) ? (cut ? 0.04 : 0.1 + S.thr * 0.22) : 0;
    A.master.gain.setTargetAtTime(vol, t, cut ? 0.005 : 0.05);
    A.whistle.frequency.setTargetAtTime(1800 + S.boost * 4200, t, 0.1);
    A.wg.gain.setTargetAtTime(opt.sound.checked ? S.boost * S.thr * 0.025 : 0, t, 0.1);
  }

  /* ---------- controls ---------- */
  function setGear(g, manual = true) {
    const target = g === "N" ? 0 : +g;
    if (target > 0 && S.gear !== target) {
      const rpmAfter = wheelRpm() * RATIOS[target - 1] * FINAL;
      if (rpmAfter > 8600) { msg("Money-shift blocked: that gear would over-rev the engine"); return; }
    }
    S.gear = target;
    const pos = q(`.gate-pos[data-gear="${g}"]`);
    const [x, y] = pos.getAttribute("transform").match(/[\d.]+/g);
    $("knob").setAttribute("cx", x); $("knob").setAttribute("cy", y);
    root.querySelectorAll(".gate-pos").forEach((p) => p.classList.toggle("on", p === pos));
    if (manual) tick();
    if (S.v > 1 && target > 0) { road.classList.remove("jolt"); void road.offsetWidth; road.classList.add("jolt"); }
  }
  function msg(t) { const m = $("simMsg"); m.textContent = t; m.classList.add("show"); clearTimeout(msg.t); msg.t = setTimeout(() => m.classList.remove("show"), 2200); }
  function tick() { if (A && opt.sound.checked) { const o = A.ctx.createOscillator(), g = A.ctx.createGain(); o.frequency.value = 120; g.gain.setValueAtTime(0.2, A.ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, A.ctx.currentTime + 0.08); o.connect(g); g.connect(A.ctx.destination); o.start(); o.stop(A.ctx.currentTime + 0.1); } }
  const hold = (el, key) => {
    const on = (e) => { e.preventDefault(); audioInit(); A?.ctx.resume(); S[key] = 1; el.classList.add("down"); };
    const off = () => { if (key === "thr" && S.thr && S.boost > 0.3) bov(); S[key] = 0; el.classList.remove("down"); };
    el.addEventListener("pointerdown", on); el.addEventListener("pointerup", off); el.addEventListener("pointerleave", off); el.addEventListener("pointercancel", off);
  };
  hold($("gas"), "thr"); hold($("brake"), "brk");
  root.querySelectorAll(".gate-pos").forEach((p) => p.addEventListener("click", () => { audioInit(); setGear(p.dataset.gear); }));
  opt.sound.addEventListener("change", () => { if (opt.sound.checked) audioInit(); });

  let inView = false;
  const checkView = () => { const r = root.getBoundingClientRect(); inView = r.top < innerHeight * 0.6 && r.bottom > innerHeight * 0.4; document.body.classList.toggle("in-drive", inView); };
  addEventListener("scroll", checkView, { passive: true }); addEventListener("resize", checkView); checkView();
  addEventListener("keydown", (e) => {
    if (!inView || e.target.matches?.("input, select, textarea")) return;
    const k = e.key.toLowerCase();
    if (["w", "arrowup", " "].includes(k)) { e.preventDefault(); if (!S.thr) { audioInit(); A?.ctx.resume(); } S.thr = 1; $("gas").classList.add("down"); }
    else if (["s", "arrowdown"].includes(k)) { e.preventDefault(); S.brk = 1; $("brake").classList.add("down"); }
    else if (k === "e") setGear(String(Math.min(6, S.gear + 1)));
    else if (k === "q") setGear(S.gear > 1 ? String(S.gear - 1) : "N");
    else if (/^[1-6]$/.test(k)) setGear(k);
    else if (k === "n") setGear("N");
  });
  addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase();
    if (["w", "arrowup", " "].includes(k)) { if (S.thr && S.boost > 0.3) bov(); S.thr = 0; $("gas").classList.remove("down"); }
    if (["s", "arrowdown"].includes(k)) { S.brk = 0; $("brake").classList.remove("down"); }
  });

  /* ---------- physics ---------- */
  function wheelRpm() { return (S.v / (2 * Math.PI * R_TIRE)) * 60; }
  function step(dt) {
    let cut = false;
    const boostTarget = S.thr * Math.min(1, Math.max(0, (S.rpm - 2300) / 2200));
    S.boost += (boostTarget - S.boost) * Math.min(1, dt / (boostTarget > S.boost ? 0.7 : 0.2));
    let force = 0;
    if (S.gear === 0) {
      const target = S.thr ? 8200 : IDLE;
      S.rpm += (target - S.rpm) * Math.min(1, dt * (S.thr ? 2.2 : 1.6));
    } else {
      const ratio = RATIOS[S.gear - 1] * FINAL;
      const locked = wheelRpm() * ratio;
      S.slip += ((S.thr ? 1500 + S.thr * 2600 : IDLE) - S.slip) * Math.min(1, dt * 4);
      S.rpm = Math.max(locked, locked < S.slip ? S.slip : IDLE);
      let T = S.thr ? tq(S.rpm) * (0.5 + 0.5 * S.boost) : -35;
      if (S.rpm >= LIMIT) { T = 0; cut = true; }
      if (opt.lim.checked && S.v * 3.6 >= 180 && S.thr) { T = Math.min(T, 0); cut = cut || "speed"; }
      force = Math.min(T * ratio * 0.88 / R_TIRE, 1.15 * MASS * G);
    }
    if (S.gear === 0 && S.rpm >= LIMIT) cut = true;
    const drag = 0.4 * S.v * S.v + (S.v > 0.1 ? 210 : 0);
    const brake = S.brk ? 1.05 * MASS * G : 0;
    S.v = Math.max(0, S.v + ((force - drag - (S.v > 0 ? brake : 0)) / MASS) * dt);
    if (cut && S.gear === 0) S.rpm = LIMIT - 300 * Math.random();

    if (opt.auto.checked && S.gear > 0) {
      if (S.rpm > 7600 && S.gear < 6) setGear(String(S.gear + 1), false);
      else if (S.rpm < 2200 && S.gear > 1 && (S.brk || !S.thr)) setGear(String(S.gear - 1), false);
    }
    if (S.v < 0.3 && S.gear > 1 && opt.auto.checked) setGear("1", false);

    // heat: the engine runs a fever if you sit on the limiter
    const heat = S.rpm > 6500 && S.thr ? (S.rpm - 6500) / 1500 : 0;
    S.temp += (heat * 6 - (S.temp - 82) * 0.08) * dt;

    // 0-100 timer
    if (S.v < 0.3) S.t0 = null;
    else if (S.t0 === null && S.thr) S.t0 = performance.now();
    if (S.t0 > 0 && S.v * 3.6 >= 100) {
      const t = (performance.now() - S.t0) / 1000;
      $("t100").textContent = t.toFixed(2) + " s";
      if (!S.best || t < S.best) { S.best = t; localStorage.setItem("gdBest100", t); msg(`New best: 0–100 in ${t.toFixed(2)} s`); }
      S.t0 = -1;
    }
    return cut;
  }

  /* ---------- drawing ---------- */
  const tach = $("tach"), tc = tach.getContext("2d");
  function drawTach() {
    const w = 300, c = 150, R = 130;
    tc.clearRect(0, 0, w, w);
    const ang = (r) => (-225 + (r / 9000) * 270) * Math.PI / 180;
    tc.lineWidth = 14; tc.lineCap = "butt";
    tc.strokeStyle = "#1d1d22"; tc.beginPath(); tc.arc(c, c, R - 10, ang(0), ang(9000)); tc.stroke();
    tc.strokeStyle = "#e10600"; tc.beginPath(); tc.arc(c, c, R - 10, ang(8000), ang(9000)); tc.stroke();
    const grd = tc.createLinearGradient(0, 300, 300, 0); grd.addColorStop(0, "#2d6bff"); grd.addColorStop(0.7, "#fff"); grd.addColorStop(1, "#ff2a1f");
    tc.strokeStyle = grd; tc.beginPath(); tc.arc(c, c, R - 10, ang(0), ang(Math.min(9000, S.rpm))); tc.stroke();
    tc.fillStyle = "#bbb"; tc.font = "600 15px 'Chakra Petch'"; tc.textAlign = "center"; tc.textBaseline = "middle";
    for (let i = 0; i <= 9; i++) {
      const a = ang(i * 1000);
      tc.fillStyle = i >= 8 ? "#ff4a3a" : "#bbb";
      tc.fillText(i, c + Math.cos(a) * (R - 38), c + Math.sin(a) * (R - 38));
    }
    const a = ang(S.rpm);
    tc.strokeStyle = "#ff2a1f"; tc.lineWidth = 4; tc.lineCap = "round";
    tc.shadowColor = "#ff2a1f"; tc.shadowBlur = 12;
    tc.beginPath(); tc.moveTo(c, c); tc.lineTo(c + Math.cos(a) * (R - 22), c + Math.sin(a) * (R - 22)); tc.stroke();
    tc.shadowBlur = 0;
    tc.fillStyle = "#ddd"; tc.beginPath(); tc.arc(c, c, 8, 0, Math.PI * 2); tc.fill();
    tc.fillStyle = "#777"; tc.font = "600 11px 'Chakra Petch'"; tc.fillText("× 1000 RPM", c, c + 44);
    tc.fillStyle = "#fff"; tc.font = "700 22px 'Chakra Petch'"; tc.fillText(Math.round(S.rpm / 10) * 10, c, c + 70);
  }

  const ecg = $("ecg"), ec = ecg.getContext("2d");
  let ecgX = 0, beatTimes = [], lastBeatY = 0;
  function ecgBeat() { beatTimes.push(0); }
  function drawECG(dt) {
    const w = ecg.width = ecg.clientWidth * 1, h = ecg.height;
    // keep a persistent buffer by redrawing a short history
    drawECG.hist = drawECG.hist || new Float32Array(600);
    const hist = drawECG.hist;
    const n = Math.max(1, Math.round(dt * 120));
    for (let k = 0; k < n; k++) {
      hist.copyWithin(0, 1);
      let y = 0;
      beatTimes = beatTimes.map((t) => t + 1 / 120).filter((t) => t < 0.12);
      for (const t of beatTimes) y += t < 0.02 ? -t * 50 : t < 0.05 ? -1 + (t - 0.02) * 70 : t < 0.08 ? 1.1 - (t - 0.05) * 40 : 0;
      hist[hist.length - 1] = y;
    }
    ec.clearRect(0, 0, w, h);
    ec.strokeStyle = "rgba(255,255,255,.06)"; ec.lineWidth = 1;
    for (let x = 0; x < w; x += 20) { ec.beginPath(); ec.moveTo(x, 0); ec.lineTo(x, h); ec.stroke(); }
    ec.strokeStyle = S.temp > 104 ? "#ff3b30" : "#25d366"; ec.lineWidth = 2; ec.shadowColor = ec.strokeStyle; ec.shadowBlur = 8;
    ec.beginPath();
    for (let i = 0; i < w; i++) {
      const v = hist[Math.floor((i / w) * hist.length)];
      const y = h / 2 + v * (h * 0.38);
      i ? ec.lineTo(i, y) : ec.moveTo(i, y);
    }
    ec.stroke(); ec.shadowBlur = 0;
  }

  function drawEngine(dt) {
    // visual crank speed: real rpm slowed down SLOWMO times
    const degPerSec = (S.rpm / 60) * 360 / SLOWMO;
    const prev = S.crank;
    S.crank = (S.crank + degPerSec * dt) % 720;
    const crossed = (a) => (prev <= S.crank ? a > prev && a <= S.crank : a > prev || a <= S.crank);
    const cr = 26, rod = 160, yc = 250;
    cyl.forEach((c, i) => {
      const tdc = FIRE[i] % 360; // pistons 1&6, 2&5, 3&4 share crank throws
      const th = ((S.crank - tdc) * Math.PI) / 180;
      const px = c.x + Math.sin(th) * cr, py = yc - Math.cos(th) * cr;
      const pistonY = py - Math.sqrt(rod * rod - Math.pow(px - c.x, 2));
      c.pin.setAttribute("cx", px); c.pin.setAttribute("cy", py);
      c.pis.setAttribute("y", pistonY - 13);
      c.rod.setAttribute("x1", c.x); c.rod.setAttribute("y1", pistonY); c.rod.setAttribute("x2", px); c.rod.setAttribute("y2", py);
      const since = (S.crank - FIRE[i] + 720) % 720;
      const burning = since < 100;
      const glow = burning ? (1 - since / 100) * (0.35 + 0.65 * Math.max(S.thr, 0.25)) : 0;
      c.burn.setAttribute("height", Math.max(0, pistonY - 13 - 42));
      c.burn.style.opacity = glow;
      c.plug.classList.toggle("fire", since < 25);
      if (crossed(FIRE[i])) ecgBeat();
    });
    const spin = S.boost * 2400 + S.rpm * 0.05;
    drawEngine.tr = ((drawEngine.tr || 0) + spin * dt) % 360;
    $("tw1").setAttribute("transform", `rotate(${drawEngine.tr})`);
    $("tw2").setAttribute("transform", `rotate(${-drawEngine.tr * 1.03})`);
    $("exPipe").style.stroke = `rgb(${90 + Math.min(165, (S.rpm / 8000) * 120 + S.boost * 60)}, ${70 + S.boost * 30}, 60)`;
  }

  function drawDash(cut) {
    $("spd").textContent = Math.round(S.v * 3.6);
    $("gearBig").textContent = S.gear || "N";
    $("gearBig").classList.toggle("shift", S.rpm > 7400 && S.gear > 0 && S.gear < 6);
    const boostBar = S.thr ? -0.25 + S.boost * 1.25 : -0.6 + S.boost * 0.4;
    $("boostTxt").textContent = (boostBar >= 0 ? "+" : "") + boostBar.toFixed(2) + " bar";
    $("boostBar").style.width = ((boostBar + 0.6) / 1.6) * 100 + "%";
    $("tempTxt").textContent = Math.round(S.temp) + " °C";
    $("tempBar").style.width = Math.min(100, ((S.temp - 60) / 55) * 100) + "%";
    $("tempBar").classList.toggle("hot", S.temp > 104);
    $("bpm").textContent = Math.round(((S.rpm / 60) * 3 / SLOWMO) * 60);
    $("fever").textContent = S.temp > 104 ? "Fever! Ease off and let it cool" : cut === "speed" ? "180 km/h speed limiter" : cut ? "Rev limiter" : "";
    $("tBest").textContent = S.best ? S.best.toFixed(2) + " s" : "–";
    root.classList.toggle("limiter", cut === true);
  }

  /* ---------- driver's view: the video plays as fast as the simulated car drives ---------- */
  // Like racing games, perceived speed is exaggerated: 60 km/h = 1x, 120 = 2.2x, 180 = 3.5x, 250+ = 5x.
  const playRate = (kmh) => Math.min(5.2, Math.pow(kmh / 60, 1.15));
  const road = $("road"), vid = $("roadVid"), sc = $("roadStreaks"), sx2 = sc.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const streaks = Array.from({ length: 46 }, () => newStreak(Math.random()));
  function newStreak(d = 0) { return { a: Math.random() * Math.PI * 2, d, s: 0.6 + Math.random() * 0.8 }; }
  let pitch = 0;
  function drawRoad(dt) {
    if (!vid.src) { vid.src = "assets/drive-pov.mp4"; vid.preload = "auto"; }
    const kmh = S.v * 3.6, rate = playRate(kmh), k = Math.min(1, kmh / 220);
    if (rate < 0.07 || !inView) { if (!vid.paused) vid.pause(); }
    else {
      const r = Math.max(0.0625, rate);
      if (Math.abs(vid.playbackRate - r) / r > 0.02) vid.playbackRate = r;
      if (vid.paused) vid.play().catch(() => {});
    }
    // the car's body: squats back on throttle, dives on the brake, shakes more the faster it goes
    const want = S.brk && S.v > 0.5 ? 9 : S.thr && S.gear ? -5 * (S.gear <= 2 ? 1 : 0.6) : 0;
    pitch += (want - pitch) * Math.min(1, dt * 6);
    const amp = still ? 0 : k * 3.2 + (S.rpm >= LIMIT - 400 ? 1.5 : 0);
    const jx = (Math.random() - 0.5) * amp, jy = (Math.random() - 0.5) * amp;
    vid.style.transform = `translate(${jx}px, ${jy + (still ? 0 : pitch)}px) scale(${1.06 + k * 0.14})`;
    road.style.setProperty("--fx", k.toFixed(3));
    // revving in neutral goes nowhere: tell the driver to pick a gear
    road.classList.toggle("neutral-rev", S.gear === 0 && S.thr > 0 && kmh < 2);
    $("roadSpd").textContent = Math.round(kmh);
    $("roadGear").textContent = S.gear || "N";
    // wind streaks rushing past the windscreen edges above ~50 km/h
    const w = sc.width = sc.offsetWidth, h = sc.height = sc.offsetHeight;
    const power = still ? 0 : Math.max(0, (kmh - 50) / 170);
    if (!power) return;
    const cx = w / 2, cy = h * 0.62, R = Math.hypot(w, h) * 0.65;
    for (const st of streaks) {
      st.d += dt * (0.25 + power * 2.2) * st.s * (0.3 + st.d);
      if (st.d > 1) Object.assign(st, newStreak());
      const r1 = R * (0.35 + st.d * 0.65), r2 = r1 + R * (0.03 + power * 0.18) * st.d;
      const c = Math.cos(st.a), sn = Math.sin(st.a) * 0.6;
      sx2.strokeStyle = `rgba(255,255,255,${Math.min(0.75, power * 0.95) * st.d})`;
      sx2.lineWidth = 1 + st.d * 2;
      sx2.beginPath(); sx2.moveTo(cx + c * r1, cy + sn * r1); sx2.lineTo(cx + c * r2, cy + sn * r2); sx2.stroke();
    }
  }

  let last = performance.now();
  (function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const cut = step(dt);
    audioTick(cut);
    if (!inView && !S.thr) { if (!vid.paused) vid.pause(); return; }
    drawRoad(dt); drawEngine(dt); drawTach(); drawECG(dt); drawDash(cut);
  })(last);
  setGear("N", false);
  drawTach();
})();
