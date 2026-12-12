/* Garage Defend concept — vanilla JS, no build step. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const CARS = window.CARS || [];
  const JPY_PER_USD = 150; // demo rate; the real site would pull a live rate
  const WA = "818046779900";
  const HERO_VIDEO = { id: "Jm9UJwS3eJM", start: 60 }; // in-car highway drive
  const VIDEOS = [
    { id: "r73WVM4xVWE", t: "Saeed's dream-built 1-of-1 GT-R R34 — Garage Yoshida × Mines" },
    { id: "VVANcNH_TyY", t: "Final NISMO upgrades to a Bayside Blue R34 V-Spec II" },
    { id: "Scrs6D4o4MQ", t: "World's rarest R34 GT-R collection — every colour" },
  ];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let currency = "USD";

  /* ---------- helpers ---------- */
  const km = (n) => (n ? Number(n).toLocaleString("en-US") + " km" : "—");
  const money = (usd) => {
    if (usd == null) return null;
    return currency === "USD"
      ? "$" + Math.round(usd).toLocaleString("en-US")
      : "¥" + Math.round(usd * JPY_PER_USD).toLocaleString("ja-JP");
  };
  const buildDate = (y) => {
    const m = String(y).match(/(?:(\d{1,2})\.)?(\d{4})/);
    return m ? { y: +m[2], m: m[1] ? +m[1] : null } : null;
  };
  const yearOf = (c) => buildDate(c.year)?.y || 0;
  const family = (c) => {
    const t = c.title.toUpperCase();
    if (/R34|BNR34/.test(t) && /GT-R/.test(t)) return "R34 GT-R";
    if (/R33|BCNR33/.test(t)) return "R33 GT-R";
    if (/R32|BNR32/.test(t)) return "R32 GT-R";
    if (/ER34/.test(t)) return "ER34";
    if (/S15/.test(t)) return "Silvia S15";
    return "Other";
  };
  const isGtr = (c) => family(c).includes("GT-R");
  const waLink = (c) =>
    `https://wa.me/${WA}?text=${encodeURIComponent(`Hi Garage Defend, I'm interested in the ${c.year} ${c.title} (stock #${c.id}).`)}`;

  /* ---------- intro: rev the tach, shift gears ---------- */
  function intro() {
    const ticks = $("#tachTicks");
    for (let i = 0; i <= 9; i++) {
      const a = (-120 + i * (240 / 9)) * (Math.PI / 180);
      const x1 = 100 + Math.sin(a) * 80, y1 = 100 - Math.cos(a) * 80;
      const x2 = 100 + Math.sin(a) * 90, y2 = 100 - Math.cos(a) * 90;
      const tx = 100 + Math.sin(a) * 66, ty = 100 - Math.cos(a) * 66;
      ticks.insertAdjacentHTML("beforeend",
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><text x="${tx}" y="${ty}">${i}</text>`);
    }
    const needle = $("#needle"), gearEl = $("#gear"), rpmEl = $("#rpm"), tach = $(".tach");
    const setRpm = (r) => {
      needle.style.transform = `rotate(${-120 + (r / 9000) * 240}deg)`;
      rpmEl.textContent = Math.round(r / 10) * 10;
    };
    // [time ms, rpm, gear]
    const keys = [[0, 800, "N"], [350, 4200, "N"], [600, 1500, "1"], [1050, 8600, "1"], [1130, 5200, "2"],
      [1550, 8600, "2"], [1630, 5600, "3"], [2050, 8800, "3"], [2130, 6000, "4"], [2500, 7800, "4"]];
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      $("#intro").classList.add("gone");
      document.body.classList.remove("is-loading");
      sessionStorage.setItem("gdIntro", "1");
      startHeroVideo();
    };
    $("#skipIntro").onclick = finish;
    if (reduced || sessionStorage.getItem("gdIntro")) return finish();
    let lastGear = "N";
    const t0 = performance.now();
    (function frame(now) {
      if (done) return;
      const t = now - t0;
      let i = keys.findIndex((k) => k[0] > t);
      if (i === -1) return setTimeout(finish, 250);
      const [ta, ra] = keys[i - 1] || keys[0], [tb, rb, g] = keys[i];
      const p = Math.min(1, (t - ta) / (tb - ta || 1));
      setRpm(ra + (rb - ra) * (rb > ra ? 1 - Math.pow(1 - p, 2) : p));
      const gear = (keys[i - 1] || keys[0])[2];
      if (gear !== lastGear) {
        lastGear = gear;
        gearEl.textContent = gear;
        tach.classList.remove("shift"); void tach.offsetWidth; tach.classList.add("shift");
      }
      requestAnimationFrame(frame);
    })(t0);
  }

  /* ---------- hero: their YouTube footage as a muted loop ---------- */
  function startHeroVideo() {
    if (reduced || location.protocol === "file:") return; // YouTube refuses to embed from file://
    const box = $("#heroVideo");
    const q = new URLSearchParams(location.search); // ?v=ID&t=sec to try other clips
    const id = q.get("v") || HERO_VIDEO.id, start = +(q.get("t") ?? HERO_VIDEO.start);
    const src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}` +
      `&controls=0&disablekb=1&modestbranding=1&playsinline=1&rel=0&iv_load_policy=3&cc_load_policy=0&start=${start}&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
    box.innerHTML = `<iframe src="${src}" allow="autoplay; encrypted-media" tabindex="-1" title="Garage Defend background video"></iframe>`;
    const fr = $("iframe", box);
    fr.addEventListener("load", () => {
      fr.contentWindow.postMessage(JSON.stringify({ event: "listening", id: "hero" }), "*");
      setTimeout(() => box.classList.add("ready"), 1800);
    });
  }
  // YouTube allows 0.25x–2x; used by ENGINE START to make the hero footage surge
  function heroRate(r) {
    const fr = $("#heroVideo iframe");
    fr?.contentWindow.postMessage(JSON.stringify({ event: "command", func: "setPlaybackRate", args: [r] }), "*");
  }

  /* ---------- speed streaks + scroll-driven HUD ---------- */
  function speedFx() {
    const cv = $("#speed"), ctx = cv.getContext("2d");
    const hud = $("#hudKmh"), bar = $("#hudBar");
    let w, h, streaks = [], boost = 0, lastY = scrollY, shown = 0;
    const resize = () => {
      const dpr = Math.min(devicePixelRatio, 2);
      w = cv.width = cv.offsetWidth * dpr; h = cv.height = cv.offsetHeight * dpr;
    };
    const spawn = () => ({ a: Math.random() * Math.PI * 2, d: Math.random() * 0.2, s: 0.4 + Math.random() * 0.9, red: Math.random() < 0.18 });
    resize(); addEventListener("resize", resize);
    for (let i = 0; i < 90; i++) streaks.push({ ...spawn(), d: Math.random() });
    addEventListener("scroll", () => { boost = Math.min(1, boost + Math.abs(scrollY - lastY) / 600); lastY = scrollY; }, { passive: true });
    window.gdKick = () => { boost = 1; };
    (function loop() {
      requestAnimationFrame(loop);
      if (scrollY > innerHeight * 1.2) return; // off-screen: save battery
      boost *= 0.96;
      const speed = 0.0025 + boost * 0.03;
      const cx = w * 0.62, cy = h * 0.48, R = Math.hypot(w, h) * 0.6;
      ctx.clearRect(0, 0, w, h);
      for (const s of streaks) {
        s.d += speed * s.s * (1 + s.d * 3);
        if (s.d > 1) Object.assign(s, spawn());
        const r1 = R * s.d * s.d, r2 = R * Math.min(1, (s.d + 0.04 + boost * 0.12)) ** 2;
        const cos = Math.cos(s.a), sin = Math.sin(s.a);
        ctx.strokeStyle = s.red ? `rgba(255,40,30,${0.5 * s.d})` : `rgba(255,255,255,${0.35 * s.d * (0.4 + boost)})`;
        ctx.lineWidth = 1 + s.d * 2.5;
        ctx.beginPath(); ctx.moveTo(cx + cos * r1, cy + sin * r1); ctx.lineTo(cx + cos * r2, cy + sin * r2); ctx.stroke();
      }
      const target = 40 + boost * 280;
      shown += (target - shown) * 0.08;
      hud.textContent = Math.round(shown);
      bar.style.width = Math.min(100, (shown / 320) * 100) + "%";
    })();
  }

  /* ---------- inventory ---------- */
  let activeFam = "All";
  function renderChips() {
    const counts = CARS.reduce((m, c) => ((m[family(c)] = (m[family(c)] || 0) + 1), m), {});
    const fams = ["All", ...["R34 GT-R", "R33 GT-R", "R32 GT-R", "ER34", "Silvia S15", "Other"].filter((f) => counts[f])];
    $("#chips").innerHTML = fams.map((f) =>
      `<button class="chip ${f === activeFam ? "on" : ""}" data-fam="${f}">${f}<small>${f === "All" ? CARS.length : counts[f]}</small></button>`).join("");
  }
  function renderGrid() {
    const sort = $("#sort").value;
    let list = CARS.filter((c) => activeFam === "All" || family(c) === activeFam);
    const by = {
      new: () => 0,
      priceDesc: (a, b) => (b.price_usd ?? 1e9) - (a.price_usd ?? 1e9),
      priceAsc: (a, b) => (a.price_usd ?? 1e9) - (b.price_usd ?? 1e9),
      km: (a, b) => a.mileage_km - b.mileage_km,
      year: (a, b) => yearOf(a) - yearOf(b),
    }[sort];
    list = [...list].sort(by);
    $("#grid").innerHTML = list.map((c) => {
      const p = money(c.price_usd);
      return `<article class="card reveal" data-id="${c.id}" tabindex="0">
        <div class="card-img">
          <span class="badge ${isGtr(c) ? "gtr" : ""}">${family(c)}</span>
          <img src="${c.images[0]}" alt="${c.year} ${c.title}" loading="lazy">
          ${c.images[1] ? `<img src="${c.images[1]}" alt="" loading="lazy">` : ""}
        </div>
        <div class="card-body">
          <h3 class="card-title">${c.title}</h3>
          <div class="card-specs"><span>${yearOf(c)}</span><span>${km(c.mileage_km)}</span><span>${c.transmission}</span></div>
          <div class="card-foot">
            <span class="price ${p ? "" : "ask"}">${p || "Price on request"}</span>
            <span class="card-key" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="15" cy="24" r="10"/><circle cx="15" cy="24" r="3.5" class="hole"/><path d="M25 21 H44 V27 H40 V31 H36 V27 H25 Z"/></svg><em>View</em></span>
          </div>
        </div>
      </article>`;
    }).join("");
    observeReveal();
  }

  /* ---------- car detail ---------- */
  function openCar(id) {
    const c = CARS.find((x) => x.id === id);
    if (!c) return;
    const p = money(c.price_usd);
    $("#carBody").innerHTML = `
      <div class="gallery">
        <div class="gallery-main" id="gMain">
          ${c.images.map((src, i) => `<img src="${src}" alt="${i ? "" : `${c.year} ${c.title}`}" class="g-shot km-${"abcd"[i % 4]} ${i ? "" : "on"}">`).join("")}
          <div class="g-vignette"></div>
          <div class="g-caption"><span>${String(1).padStart(2, "0")}</span> / ${String(c.images.length).padStart(2, "0")}</div>
          <button class="g-cinema" data-cinema="${c.id}">▶ Cinema mode</button>
        </div>
        <div class="thumbs">${c.images.map((src, i) => `<img src="${src}" data-i="${i}" class="${i ? "" : "on"}" alt="">`).join("")}</div>
      </div>
      <div class="car-info">
        <p class="kicker">${family(c)}</p>
        <h3>${c.title}</h3>
        <p class="stock">Stock #${c.id}</p>
        <span class="price ${p ? "" : "ask"}">${p || "Price on request"}</span>
        <dl class="spec-grid">
          <div><dt>Year</dt><dd>${c.year}</dd></div>
          <div><dt>Mileage</dt><dd>${km(c.mileage_km)}</dd></div>
          <div><dt>Transmission</dt><dd>${c.transmission || "—"}</dd></div>
          <div><dt>Fuel</dt><dd>${c.fuel || "—"}</dd></div>
        </dl>
        <p class="car-desc">${c.description}</p>
        ${c.mods.length ? `<div class="mods">${c.mods.map((m) => `<span>${m}</span>`).join("")}</div>` : ""}
        ${insights(c)}
        <div class="car-actions">
          <a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(c)}">Ask on WhatsApp</a>
          <button class="btn btn-ghost" data-check="${c.id}">Import check & cost</button>
        </div>
      </div>`;
    if (!$("#car").open) $("#car").showModal();
    $("#car").scrollTop = 0; $("#carBody").scrollTop = 0;
    gallery.start(c.images.length);
  }

  /* ---------- insights: how this car compares with the rest of the stock ---------- */
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const ordinal = (n) => (n === 1 ? "" : n === 2 ? "2nd " : n === 3 ? "3rd " : n + "th ");
  function insights(c) {
    const fam = family(c), same = CARS.filter((x) => family(x) === fam);
    const famName = fam === "Other" ? "cars like it" : fam + (same.length > 1 ? "s" : "");
    const rows = [];
    // price against the same model in stock
    const priced = same.filter((x) => x.price_usd != null && x.id !== c.id);
    if (c.price_usd != null && priced.length) {
      const avg = priced.reduce((a, x) => a + x.price_usd, 0) / priced.length;
      const diff = (c.price_usd - avg) / avg * 100;
      rows.push(["Price", Math.abs(diff) < 3 ? `Right on the average of the other ${famName} in stock`
        : `${Math.abs(diff).toFixed(0)}% ${diff < 0 ? "below" : "above"} the average of the ${priced.length} other priced ${famName} (${money(avg)})`, diff < -3 ? "good" : ""]);
    }
    // mileage rank and yearly use
    if (c.mileage_km && same.length > 1) {
      const rank = same.filter((x) => +x.mileage_km < +c.mileage_km).length + 1;
      rows.push(["Mileage", `${ordinal(rank)}lowest mileage of the ${same.length} ${famName} in stock`, rank === 1 ? "good" : ""]);
    }
    const age = 2026 - yearOf(c);
    if (c.mileage_km && age > 0) rows.push(["Use", `About ${km(Math.round(c.mileage_km / age / 100) * 100)} a year over ${age} years`]);
    // US 25-year rule
    const b = buildDate(c.year);
    if (b) {
      const legal = new Date(b.y + 25, (b.m || 12) - 1, 1), now = new Date();
      rows.push(["USA", legal <= now ? "Already 25+ years old: can be imported to the US"
        : `Turns 25 ${b.m ? `in ${MONTHS[b.m - 1]} ${b.y + 25}` : `during ${b.y + 25}`}: US import possible from then`, legal <= now ? "good" : "wait"]);
    }
    // similar cars: same model first, then closest price/year
    const score = (x) => (family(x) === fam ? 0 : 1e6) + Math.abs((x.price_usd ?? c.price_usd ?? 0) - (c.price_usd ?? 0)) / 100 + Math.abs(yearOf(x) - yearOf(c)) * 50;
    const sim = CARS.filter((x) => x.id !== c.id).sort((a, z) => score(a) - score(z)).slice(0, 3);
    return `<div class="insights">
      <p class="ins-title">Insights <small>compared with ${CARS.length} cars in stock</small></p>
      <ul>${rows.map(([k, v, cls]) => `<li class="${cls || ""}"><b>${k}</b><span>${v}</span></li>`).join("")}</ul>
      <p class="ins-title">Similar cars</p>
      <div class="sim-cars">${sim.map((x) => `<button class="sim-car" data-open="${x.id}">
        <img src="${x.images[0]}" alt="" loading="lazy"><span><b>${yearOf(x)} ${x.title.replace(/^Nissan /, "")}</b><em>${money(x.price_usd) || "Price on request"} · ${km(x.mileage_km)}</em></span></button>`).join("")}</div>
    </div>`;
  }

  /* ---------- import checker + landed cost ---------- */
  // Simplified, Dec 2026. Duty is on the customs value; tax is applied on value + duty.
  const RULES = {
    US: { years: 25, name: "the USA", rule: "25+ years old (to the month of manufacture) = exempt from US safety (FMVSS) and EPA conversion. Japan-built classics pay 12.5% duty (2.5% base + Section 301, since 24 July 2026).", ship: 3200, duty: 12.5, tax: 0 },
    CA: { years: 15, name: "Canada", rule: "15+ years old = exempt from Canadian safety standards (RIV). 6.1% duty unless Japanese origin is proven under CPTPP (then 0%), plus 5% GST.", ship: 3000, duty: 6.1, tax: 5 },
    AU: { years: 25, name: "Australia", rule: "25+ years old under the RVSA older-vehicle pathway. Import approval is needed BEFORE shipping. 0% duty for Japanese cars, 10% GST; Luxury Car Tax applies above the threshold.", ship: 2800, duty: 0, tax: 10 },
    UK: { years: 0, name: "the UK", rule: "Any age; right-hand drive is a plus. 0% duty from 2026 under UK–Japan CEPA with a statement of Japanese origin (otherwise 10%), plus 20% VAT. Unmodified cars 30+ years old can qualify as historic: 5% VAT.", ship: 3400, duty: 0, tax: 20 },
    DE: { years: 0, name: "Germany", rule: "Any age, but it must pass a TÜV inspection to register. 10% duty (0% with proof of Japanese origin under the EU–Japan EPA) and 19% import VAT. 30+ years: H-plate (classic) status.", ship: 3600, duty: 10, tax: 19 },
    OT: { years: null, name: "your country", rule: "Rules differ by country, and some ban right-hand drive. Tell us where you are and we'll check for you.", ship: 3000, duty: 0, tax: 0 },
  };
  function fillChecker() {
    $("#ckCar").innerHTML = CARS.map((c) => `<option value="${c.id}">${yearOf(c)} ${c.title} · #${c.id}</option>`).join("");
    const firstGtr = CARS.find((c) => family(c) === "R34 GT-R");
    if (firstGtr) $("#ckCar").value = firstGtr.id;
    syncDateFromCar();
  }
  function syncDateFromCar() {
    const c = CARS.find((x) => x.id === $("#ckCar").value);
    const d = c && buildDate(c.year);
    if (d) $("#ckDate").value = `${d.y}-${String(d.m || 1).padStart(2, "0")}`;
    renderChecker();
  }
  function renderChecker() {
    const country = $("#ckCountry").value, rule = RULES[country];
    const [y, m] = ($("#ckDate").value || "2000-01").split("-").map(Number);
    const now = new Date();
    const ageMonths = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m);
    let html;
    if (rule.years === null) {
      html = `<div class="verdict ask">Let's check</div><p>${rule.rule}</p>`;
    } else if (ageMonths >= rule.years * 12) {
      html = `<div class="verdict ok">Eligible now</div><p>${rule.rule}</p>
        <div class="age-bar"><i style="width:100%"></i></div>
        <p>This car is <b>${Math.floor(ageMonths / 12)} years</b> old: ready for ${rule.name}.</p>`;
    } else {
      const eligible = new Date(y + rule.years, m - 1, 1);
      const left = rule.years * 12 - ageMonths;
      const days = Math.max(0, Math.ceil((eligible - now) / 864e5));
      html = `<div class="verdict wait">Eligible ${eligible.toLocaleString("en-US", { month: "long", year: "numeric" })}</div>
        <p>${rule.rule}</p>
        <div class="countdown">
          <div><b>${Math.floor(left / 12)}</b><span>years</span></div>
          <div><b>${left % 12}</b><span>months</span></div>
          <div><b>${days}</b><span>days</span></div>
        </div>
        <div class="age-bar"><i style="width:${Math.max(4, (ageMonths / (rule.years * 12)) * 100)}%"></i></div>
        <p>Reserve it now and we store it in Japan until it's legal for ${rule.name}.</p>`;
    }
    $("#ckResult").innerHTML = html;
    renderCost();
  }
  function renderCost() {
    const c = CARS.find((x) => x.id === $("#ckCar").value);
    const rule = RULES[$("#ckCountry").value];
    const box = $("#cost");
    const car = c?.price_usd;
    if (!box.dataset.country || box.dataset.country !== $("#ckCountry").value || box.dataset.car !== $("#ckCar").value) {
      box.dataset.country = $("#ckCountry").value; box.dataset.car = $("#ckCar").value;
      box.innerHTML = `<h3>Estimated total cost</h3>
        <div class="cost-row"><span>Car price</span><b id="cCar"></b></div>
        <div class="cost-row"><span>Shipping, USD (est.)</span><input id="cShip" type="number" value="${rule.ship}" step="100"></div>
        <div class="cost-row"><span>Import duty %</span><input id="cDuty" type="number" value="${rule.duty}" step="0.1"></div>
        <div class="cost-row"><span>Sales tax / VAT %</span><input id="cTax" type="number" value="${rule.tax}" step="0.5"></div>
        <div class="cost-total"><span>Total</span><span id="cTotal"></span></div>`;
      $$("input", box).forEach((i) => i.addEventListener("input", renderCost));
    }
    if (car == null) {
      $("#cCar").textContent = "On request";
      $("#cTotal").textContent = "Ask us";
      return;
    }
    const ship = +$("#cShip").value || 0, duty = +$("#cDuty").value || 0, tax = +$("#cTax").value || 0;
    const dutyAmt = (car + ship) * duty / 100;
    const total = car + ship + dutyAmt + (car + ship + dutyAmt) * tax / 100;
    $("#cCar").textContent = money(car);
    $("#cTotal").textContent = money(total);
  }

  /* ---------- videos (load the player only on click) ---------- */
  function renderVideos() {
    $("#videoGrid").innerHTML = VIDEOS.map((v) => `
      <div class="video reveal" data-yt="${v.id}" role="button" tabindex="0" aria-label="Play: ${v.t}">
        <img src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="" loading="lazy">
        <span class="play"></span><span class="vt">${v.t}</span>
      </div>`).join("");
  }

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.12 });
  function observeReveal() { $$(".reveal:not(.in)").forEach((el) => io.observe(el)); }

  /* ---------- self-playing gallery in the car popup ---------- */
  const gallery = {
    i: 0, n: 0, t: null,
    start(n) { this.n = n; this.show(0); },
    show(i, manual) {
      this.i = (i + this.n) % this.n;
      $$("#gMain .g-shot").forEach((img, k) => {
        if (k === this.i) { img.classList.remove("on"); void img.offsetWidth; img.classList.add("on"); }
        else img.classList.remove("on");
      });
      $$(".thumbs img").forEach((img, k) => img.classList.toggle("on", k === this.i));
      const cap = $("#gMain .g-caption span"); if (cap) cap.textContent = String(this.i + 1).padStart(2, "0");
      clearTimeout(this.t);
      this.t = setTimeout(() => { if ($("#car").open) this.show(this.i + 1); }, manual ? 7000 : 4000);
    },
  };
  $("#car").addEventListener("close", () => clearTimeout(gallery.t));

  /* ---------- ENGINE START button: crank, rev, drive to the inventory ---------- */
  let igniting = false;
  function ignite() {
    if (igniting) return;
    igniting = true;
    const btn = $("#startBtn");
    btn.classList.add("cranking");
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const out = ctx.createGain(); out.gain.value = 0.25; out.connect(ctx.destination);
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900; lp.connect(out);
      const o = ctx.createOscillator(); o.type = "sawtooth";
      const g = ctx.createGain(); g.gain.value = 0; o.connect(g); g.connect(lp);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 11; // starter motor "chug"
      const lfoG = ctx.createGain(); lfoG.gain.value = 0.5; lfo.connect(lfoG); lfoG.connect(g.gain);
      const t0 = ctx.currentTime;
      o.frequency.setValueAtTime(38, t0);
      g.gain.setValueAtTime(0.5, t0);
      o.frequency.setValueAtTime(45, t0 + 0.7);            // catches
      o.frequency.exponentialRampToValueAtTime(260, t0 + 1.05); // blip
      lp.frequency.exponentialRampToValueAtTime(2600, t0 + 1.05);
      o.frequency.exponentialRampToValueAtTime(48, t0 + 1.9);   // settles to idle
      lp.frequency.exponentialRampToValueAtTime(700, t0 + 1.9);
      lfoG.gain.setValueAtTime(0, t0 + 0.7);
      out.gain.setValueAtTime(0.25, t0 + 1.6);
      out.gain.exponentialRampToValueAtTime(0.001, t0 + 2.4);
      o.start(t0); lfo.start(t0); o.stop(t0 + 2.5); lfo.stop(t0 + 2.5);
    } catch (e) { /* silent fallback */ }
    // 0–0.7 s: starter cranks, the hero footage slows and shudders
    document.body.classList.add("cranking"); heroRate(0.5);
    // 0.7 s: engine catches, the footage surges to 2x with a zoom punch and speed streaks
    setTimeout(() => {
      btn.classList.remove("cranking"); btn.classList.add("running");
      document.body.classList.remove("cranking"); document.body.classList.add("ignite", "surge");
      heroRate(2);
      const kick = setInterval(() => window.gdKick && window.gdKick(), 120);
      setTimeout(() => clearInterval(kick), 1300);
    }, 700);
    setTimeout(() => { document.body.classList.remove("surge"); }, 2100);
    setTimeout(() => { $("#inventory").scrollIntoView({ behavior: "smooth" }); }, 2000);
    setTimeout(() => { document.body.classList.remove("ignite"); heroRate(1); igniting = false; }, 3200);
  }

  /* ---------- events ---------- */
  document.addEventListener("click", (e) => {
    const t = e.target;
    const chip = t.closest(".chip");
    if (chip) { activeFam = chip.dataset.fam; renderChips(); renderGrid(); return; }
    const simCar = t.closest("[data-open]");
    if (simCar) return openCar(simCar.dataset.open);
    const card = t.closest(".card");
    if (card) return openCar(card.dataset.id);
    if (t.closest("[data-close]") || t === $("#car")) return $("#car").close();
    const thumb = t.closest(".thumbs img");
    if (thumb) return gallery.show(+thumb.dataset.i, true);
    const cin = t.closest("[data-cinema]");
    if (cin) { $("#car").close(); return window.openCinema(CARS.find((x) => x.id === cin.dataset.cinema)); }
    if (t.closest("#startBtn")) return ignite();
    const chk = t.closest("[data-check]");
    if (chk) {
      $("#car").close();
      $("#ckCar").value = chk.dataset.check;
      syncDateFromCar();
      $("#import").scrollIntoView({ behavior: "smooth" });
      return;
    }
    const vid = t.closest(".video");
    if (vid && !$("iframe", vid)) {
      vid.insertAdjacentHTML("beforeend", `<iframe src="https://www.youtube-nocookie.com/embed/${vid.dataset.yt}?autoplay=1&rel=0" allow="autoplay; encrypted-media; fullscreen" allowfullscreen title="Video"></iframe>`);
    }
    const cur = t.closest("[data-cur]");
    if (cur) {
      currency = cur.dataset.cur;
      $$("[data-cur]").forEach((b) => b.classList.toggle("on", b === cur));
      renderGrid(); renderCost();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches(".card, .video")) e.target.click();
  });
  $("#sort").addEventListener("change", renderGrid);
  $("#ckCar").addEventListener("change", syncDateFromCar);
  $("#ckDate").addEventListener("input", renderChecker);
  $("#ckCountry").addEventListener("change", renderChecker);
  addEventListener("scroll", () => $("#nav").classList.toggle("solid", scrollY > 40), { passive: true });

  /* ---------- go ---------- */
  $("#statStock").textContent = CARS.length;
  $$(".section-head, .steps, .search-banner, .checker, .contact-card, .contact-photo").forEach((el) => el.classList.add("reveal"));
  renderChips(); renderGrid(); fillChecker(); renderVideos(); observeReveal();
  intro();
  if (!reduced) speedFx();
})();
