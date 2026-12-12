/* Cockpit navigation: turn signals = prev/next section, gear = where you are,
   headlights = night mode with a beam that follows you, hazards = get help (contact). */
(() => {
  const GEARS = [["R", "top", "Start"], ["1", "inventory", "Inventory"], ["2", "anatomy", "Anatomy"], ["3", "drive", "Drive it"],
    ["4", "import", "Import check"], ["5", "process", "Process"], ["6", "contact", "Contact"]];
  const secs = GEARS.map(([, id]) => document.getElementById(id)).filter(Boolean);
  if (!secs.length) return;

  document.body.insertAdjacentHTML("beforeend", `
    <div class="beam" id="beam" aria-hidden="true"></div>
    <nav class="cockpit" id="cockpit" aria-label="Cockpit navigation">
      <button class="ck-sig left" id="sigL" aria-label="Previous section"><svg viewBox="0 0 24 24"><path d="M14 5 L5 12 L14 19 V14 H20 V10 H14 Z"/></svg></button>
      <button class="ck-gear" id="ckGear" aria-label="Choose a section"><b id="ckGearN">R</b><span id="ckGearL">Start</span></button>
      <button class="ck-sig right" id="sigR" aria-label="Next section"><svg viewBox="0 0 24 24"><path d="M10 5 L19 12 L10 19 V14 H4 V10 H10 Z"/></svg></button>
      <i class="ck-sep"></i>
      <button class="ck-btn" id="ckLights" aria-label="Headlights (night mode)" title="Headlights"><svg viewBox="0 0 24 24"><path d="M10 6 C4 6 3 9 3 12 C3 15 4 18 10 18 Z"/><path d="M13 7 H21 M13 10 H21 M13 14 H21 M13 17 H21"/></svg></button>
      <button class="ck-btn" id="ckHazard" aria-label="Hazards: contact us" title="Hazards: talk to us"><svg viewBox="0 0 24 24"><path d="M12 3 L22 20 H2 Z"/><path d="M12 9 L17 18 H7 Z"/></svg></button>
      <div class="ck-menu" id="ckMenu">${GEARS.map(([g, id, l]) => `<button data-go="${id}"><b>${g}</b>${l}</button>`).join("")}<a href="guide.html"><b>⚑</b>Export handbook</a></div>
    </nav>`);

  const $ = (id) => document.getElementById(id);
  const ck = $("cockpit");
  let actx = null;
  const click = (hi) => {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = "square"; o.frequency.value = hi ? 1800 : 1200;
      g.gain.setValueAtTime(0.06, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.03);
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.04);
    } catch (e) { /* no audio, no problem */ }
  };
  const blink = (els, times, then) => {
    let n = 0;
    const t = setInterval(() => {
      els.forEach((e) => e.classList.toggle("lit"));
      click(n % 2 === 0);
      if (++n >= times * 2) { clearInterval(t); els.forEach((e) => e.classList.remove("lit")); then && then(); }
    }, 260);
  };

  function currentIdx() {
    const mid = innerHeight * 0.4;
    let idx = 0;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top <= mid) idx = i; });
    return idx;
  }
  const go = (i) => secs[Math.max(0, Math.min(secs.length - 1, i))].scrollIntoView({ behavior: "smooth" });

  $("sigL").onclick = () => { const i = currentIdx(); blink([$("sigL")], 1, () => go(i - 1)); };
  $("sigR").onclick = () => { const i = currentIdx(); blink([$("sigR")], 1, () => go(i + 1)); };
  $("ckGear").onclick = () => ck.classList.toggle("menu");
  $("ckMenu").addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]");
    if (b) { ck.classList.remove("menu"); document.getElementById(b.dataset.go).scrollIntoView({ behavior: "smooth" }); }
  });
  $("ckHazard").onclick = () => blink([$("sigL"), $("sigR"), $("ckHazard")], 2, () => document.getElementById("contact").scrollIntoView({ behavior: "smooth" }));

  const beam = $("beam");
  $("ckLights").onclick = () => {
    const on = document.body.classList.toggle("night");
    $("ckLights").classList.toggle("lit", on);
    click(true);
  };
  const aim = (x, y) => { beam.style.setProperty("--x", x + "px"); beam.style.setProperty("--y", y + "px"); };
  addEventListener("pointermove", (e) => aim(e.clientX, e.clientY), { passive: true });
  aim(innerWidth / 2, innerHeight / 2);

  addEventListener("scroll", () => {
    const i = currentIdx();
    $("ckGearN").textContent = GEARS[i][0];
    $("ckGearL").textContent = GEARS[i][2];
    ck.classList.toggle("show", scrollY > innerHeight * 0.5);
  }, { passive: true });
  document.addEventListener("click", (e) => { if (!ck.contains(e.target)) ck.classList.remove("menu"); });
})();
