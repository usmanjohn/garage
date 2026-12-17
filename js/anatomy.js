/* "Anatomy of a GT-R": scroll through the car like a body. */
(() => {
  const root = document.getElementById("anatomy");
  if (!root) return;
  const STEPS = [
    { org: "body", h: "Skin", n: "The silhouette", t: "Boxy, wide, a wing like a shelf. Pick a factory colour, then keep scrolling to look under the skin.",
      s: [["Length", "4,600 mm"], ["Wheelbase", "2,665 mm"], ["Weight", "≈1,560 kg"]] },
    { org: "skeleton", h: "Skeleton", n: "Steel monocoque", t: "A stiffened steel shell carries every load. Strut braces and a reinforced floor keep it straight when the tyres pull hard.",
      s: [["Layout", "Front-engine AWD"], ["Doors", "2"], ["Seats", "4"]] },
    { org: "heart", h: "Heart", n: "RB26DETT straight-six", t: "2.6 litres, six cylinders in a row, an iron block and six individual throttle bodies. It fires 1-5-3-6-2-4: three beats every turn of the crank.",
      s: [["Displacement", "2,568 cc"], ["Official power", "280 PS @ 6,800"], ["Torque", "392 N·m @ 4,400"]] },
    { org: "lungs", h: "Lungs", n: "Twin turbochargers", t: "Exhaust spins two turbines with ceramic wheels, which force-feed the engine. Air heats up when it's compressed, so a front intercooler cools it before it goes in.",
      s: [["Turbos", "2 × parallel"], ["Stock boost", "≈1.0 bar"], ["Breath cooling", "Front intercooler"]] },
    { org: "blood", h: "Blood & sweat", n: "Oil, coolant, radiator", t: "Oil keeps the bearings and turbo shafts alive. Coolant carries heat to the radiator, the car's sweat glands, and airflow takes it away.",
      s: [["Circuits", "Oil + coolant"], ["Cooling", "Front radiator"], ["Watch", "Oil temp on MFD"]] },
    { org: "brain", h: "Brain & nerves", n: "ECU + ATTESA E-TS", t: "The ECU decides fuel and spark thousands of times a second. ATTESA reads wheel speed and g-force and sends up to half the torque to the front wheels when the rears start to slip.",
      s: [["Torque split", "0:100 → 50:50"], ["V-spec", "E-TS Pro + active LSD"], ["Dash brain", "Multi-function display"]] },
    { org: "balance", h: "Inner ear", n: "Super HICAS", t: "Like your balance organ, it senses yaw and steers the rear wheels a few degrees so the car turns in sharply and stays calm at speed.",
      s: [["System", "4-wheel steering"], ["Rear steer", "A few degrees"], ["Feels like", "Agility"]] },
    { org: "muscles", h: "Muscles & tendons", n: "Getrag 6-speed + AWD", t: "The 6-speed gearbox multiplies torque. Prop shafts carry it front and back to two differentials, then out to four wheels.",
      s: [["Gearbox", "Getrag 6-speed manual"], ["Final drive", "3.545"], ["Driven wheels", "All four"]] },
    { org: "reflexes", h: "Reflexes", n: "Brembo brakes", t: "Big Brembo calipers: four pistons up front, two at the rear. Speed is nothing without the ability to stop.",
      s: [["Front", "4-piston"], ["Rear", "2-piston"], ["Tyres", "245/40 R18"]] },
    { org: "voice", h: "Voice", n: "Exhaust", t: "The six-cylinder howl. Smooth at idle, a hard metallic scream near 8,000 rpm. Want to hear it? The next section lets you drive one.",
      s: [["Redline", "8,000 rpm"], ["Firing note", "3 pulses / rev"], ["Sound", "Try it below ↓"]] },
  ];
  const PAINTS = [
    ["Bayside Blue", "#2a63f0", "#7fa6ff", "#0b2a80"],
    ["Millennium Jade", "#8f9a86", "#c9d1bf", "#4b5446"],
    ["Midnight Purple", "#3b2a6b", "#7a5fc4", "#160d33"],
    ["Sonic Silver", "#a9adb5", "#e6e9ee", "#5d6168"],
    ["White Pearl", "#e8e6e1", "#ffffff", "#a7a49d"],
    ["Black Pearl", "#1a1b20", "#4b4e58", "#050507"],
  ];

  root.innerHTML = `
    <div class="ana-sticky">
      <div class="ana-head">
        <p class="kicker">03 — Anatomy</p>
        <h2>The biology of a GT-R</h2>
      </div>
      <div class="ana-stage">
        <div class="ana-car" id="anaCar">${window.carSVG()}</div>
        <aside class="ana-card" id="anaCard"></aside>
      </div>
      <div class="ana-rail" id="anaRail">${STEPS.map((s, i) => `<button data-step="${i}" title="${s.h}"><span>${s.h}</span></button>`).join("")}</div>
      <div class="ana-paints" id="anaPaints">${PAINTS.map((p, i) => `<button data-paint="${i}" style="--c:${p[1]}" title="${p[0]}" class="${i ? "" : "on"}"></button>`).join("")}<span id="paintName">${PAINTS[0][0]}</span></div>
    </div>`;
  root.style.setProperty("--steps", STEPS.length);

  const car = document.getElementById("anaCar");
  const card = document.getElementById("anaCard");
  const rail = [...document.querySelectorAll("#anaRail button")];
  let current = -1;

  function paint(i) {
    const [name, c, hi, lo] = PAINTS[i];
    car.style.setProperty("--paint", c);
    car.style.setProperty("--paint-hi", hi);
    car.style.setProperty("--paint-lo", lo);
    document.getElementById("paintName").textContent = name;
    document.querySelectorAll("[data-paint]").forEach((b, k) => b.classList.toggle("on", k === i));
  }
  function show(i) {
    if (i === current) return;
    current = i;
    const s = STEPS[i];
    car.dataset.org = s.org;
    car.classList.toggle("xray", i > 0);
    car.querySelectorAll(".org").forEach((g) => g.classList.toggle("on", g.dataset.org === s.org));
    rail.forEach((b, k) => { b.classList.toggle("on", k === i); b.classList.toggle("done", k < i); });
    document.getElementById("anaPaints").classList.toggle("hide", i > 0);
    card.innerHTML = `
      <div class="ana-num">${String(i + 1).padStart(2, "0")}<small>/${STEPS.length}</small></div>
      <p class="ana-organ">${s.h}</p>
      <h3>${s.n}</h3>
      <p>${s.t}</p>
      <dl>${s.s.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
    card.classList.remove("in"); void card.offsetWidth; card.classList.add("in");
  }
  function onScroll() {
    const r = root.getBoundingClientRect();
    const total = root.offsetHeight - innerHeight;
    const p = Math.min(0.999, Math.max(0, -r.top / total));
    show(Math.floor(p * STEPS.length));
  }
  rail.forEach((b) => b.addEventListener("click", () => {
    const i = +b.dataset.step;
    const total = root.offsetHeight - innerHeight;
    scrollTo({ top: root.offsetTop + (total * (i + 0.5)) / STEPS.length, behavior: "smooth" });
  }));
  document.querySelectorAll("[data-paint]").forEach((b) => b.addEventListener("click", () => paint(+b.dataset.paint)));
  addEventListener("scroll", onScroll, { passive: true });
  paint(0); show(0); onScroll();
})();
