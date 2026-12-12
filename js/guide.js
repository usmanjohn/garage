/* Export handbook: Incoterms map, responsibility timeline, country panels. */
(() => {
  const $ = (s) => document.querySelector(s);

  /* ---------- Incoterms ---------- */
  const STAGES = [
    ["Yard loading", "Kiyosu yard"], ["Truck to port", "Aichi → Nagoya"], ["Export clearance", "Japan Customs"],
    ["Loading on ship", "Nagoya port"], ["Ocean freight", "At sea"], ["Marine insurance", "Cover in transit"],
    ["Port handling", "Your port"], ["Import duty & tax", "Your customs"], ["Delivery", "Your door"],
  ];
  // per stage: S = seller pays, B = buyer pays, o = optional for buyer; risk = index AFTER which risk passes
  const TERMS = {
    EXW: { p: "BBBBBoBBB", risk: -1, name: "Ex Works", line: "You collect the car at our yard and handle everything from there, even Japanese export clearance.",
      tip: "Rarely right for overseas buyers: you would need your own agent in Japan." },
    FOB: { p: "SSSSBoBBB", risk: 3, name: "Free On Board", line: "We deliver the car cleared for export and loaded on the ship you booked. From the moment it is on board, freight and risk are yours.",
      tip: "Good if you have a trusted forwarder with cheap freight rates." },
    CFR: { p: "SSSSSoBBB", risk: 3, name: "Cost and Freight (C&F)", line: "We also pay the ocean freight to your port. But risk still passes when the car is loaded in Japan, so insure it yourself.",
      tip: "Watch out: you carry the risk at sea even though we booked the ship." },
    CIF: { p: "SSSSSSBBB", risk: 3, name: "Cost, Insurance and Freight", line: "We pay freight and insurance to your port. Risk passes on board in Japan, but the insurance (minimum cover) protects you.",
      tip: "The most popular choice for first-time importers. Ask about full-value cover." },
    DAP: { p: "SSSSSSSBS", risk: 8, name: "Delivered At Place", line: "We deliver to your named place. You only handle import clearance, duties and taxes.",
      tip: "Comfortable for you; we price in the logistics at your end." },
    DDP: { p: "SSSSSSSSS", risk: 8, name: "Delivered Duty Paid", line: "We handle everything, including your import duty and taxes. You open the garage door.",
      tip: "Only possible where the seller can act as importer. Ask us per country." },
  };
  let term = "CIF";
  function renderTerms() {
    $("#terms").innerHTML = Object.keys(TERMS).map((k) => `<button class="${k === term ? "on" : ""}" data-term="${k}">${k}</button>`).join("");
    const t = TERMS[term];
    $("#journeyMap").innerHTML = STAGES.map(([n, w], i) => {
      const who = t.p[i];
      return `<div class="stage ${who === "S" ? "s" : who === "o" ? "o" : "b"} ${i === t.risk ? "risk" : ""}" style="--i:${i}">
        <span class="st-n">${String(i + 1).padStart(2, "0")}</span>
        <b>${n}</b><small>${w}</small>
        <em>${who === "S" ? "Seller" : who === "o" ? "Buyer (optional)" : "Buyer"}</em>
      </div>`;
    }).join("") + `<div class="car-token" style="--to:${t.risk < 0 ? 0 : t.risk}"></div>`;
    $("#termExplain").innerHTML = `<h3>${term} · ${t.name}</h3><p>${t.line}</p><p class="tip">💡 ${t.tip}</p>
      <p class="riskline">Risk passes to you: <b>${t.risk < 0 ? "at our yard, before loading" : t.risk === 3 ? "when the car is on board the ship in Japan" : "at your named destination"}</b></p>`;
  }
  $("#terms").addEventListener("click", (e) => { const b = e.target.closest("[data-term]"); if (b) { term = b.dataset.term; renderTerms(); } });
  renderTerms();

  /* ---------- who does what ---------- */
  const ACTORS = { you: ["You", "#2d6bff"], gd: ["Garage Defend", "#e10600"], jp: ["Japanese authorities", "#ffb020"], ship: ["Shipping line", "#8fd3ff"], dest: ["Your customs & broker", "#25d366"] };
  const STEPS = [
    ["you", "Choose a car & sign the order sheet", "Sales contract / proforma invoice", "Day 0"],
    ["you", "Pay by bank transfer (T/T)", "Deposit reserves the car", "1–3 days"],
    ["dest", "Check your import rules (Australia: get import approval BEFORE shipping)", "Import approval / broker quote", "Before booking"],
    ["gd", "Deregister the car for export", "Export Certificate (輸出抹消仮登録証明書)", "1–3 days"],
    ["gd", "Book the ship, truck the car to Nagoya port", "Booking confirmation", "1–3 weeks"],
    ["jp", "Customs broker files the export declaration; customs grants permission", "Export Permit (輸出許可書)", "1–2 days"],
    ["ship", "Car is loaded; Bill of Lading issued", "Bill of Lading", "Loading day"],
    ["gd", "Send originals by courier, or telex release, after full payment", "Export Cert + translation, invoice, B/L", "2–5 days"],
    ["ship", "Ocean transit", "Tracking updates", "US West ≈2–3 wks · UK/EU ≈6–8 wks"],
    ["dest", "Import entry; pay duty & taxes; safety/emissions forms", "e.g. US: CBP 7501, HS-7, EPA 3520-1", "1–7 days"],
    ["you", "Collect, inspect and register the car", "Local registration / roadworthy", "Your pace"],
  ];
  $("#actors").innerHTML = Object.entries(ACTORS).map(([k, [n, c]]) => `<button data-actor="${k}" style="--c:${c}">${n}</button>`).join("");
  $("#timeline").innerHTML = STEPS.map(([a, what, doc, time]) => `
    <li data-actor="${a}" style="--c:${ACTORS[a][1]}">
      <span class="who">${ACTORS[a][0]}</span>
      <b>${what}</b>
      <span class="doc">📄 ${doc}</span>
      <span class="time">⏱ ${time}</span>
    </li>`).join("");
  $("#actors").addEventListener("click", (e) => {
    const b = e.target.closest("[data-actor]"); if (!b) return;
    const on = !b.classList.contains("on");
    document.querySelectorAll("#actors button").forEach((x) => x.classList.toggle("on", on && x === b));
    document.querySelectorAll("#timeline li").forEach((li) => li.classList.toggle("dim", on && li.dataset.actor !== b.dataset.actor));
  });

  /* ---------- countries ---------- */
  const C = {
    US: { flag: "🇺🇸", name: "United States", age: "25 years", duty: "12.5%", tax: "No federal VAT", rows: [
      ["Age rule", "Cars 25+ years old (to the month of manufacture) are exempt from federal safety standards (NHTSA form HS-7, box 1). 21+ years: exempt from EPA emissions conversion (form 3520-1, code E)."],
      ["Duty", "Japan-built cars 25+ years old: 12.5% total (2.5% base + Section 301, since 24 July 2026). Cars under 25 years: 15% under Section 232, but they generally can't be imported without federal compliance."],
      ["Fees", "Merchandise Processing Fee (≈0.35%) and Harbor Maintenance Fee (0.125%) of the declared value."],
      ["Watch out", "USTR proposed extra Section 301 tariffs on 25+ classics on 25 Nov 2026 (not in force yet). California's emissions rules make registering JDM imports hard; check your state first."],
    ] },
    CA: { flag: "🇨🇦", name: "Canada", age: "15 years", duty: "6.1% (0% CPTPP)", tax: "5% GST + provincial", rows: [
      ["Age rule", "Cars 15+ years old are exempt from Canadian safety standards and the RIV programme. That's why 2011-and-older cars are already importable."],
      ["Duty", "6.1%, or 0% under CPTPP if Japanese origin can be proven. Your broker decides what the paperwork supports."],
      ["Tax", "5% GST, plus provincial sales tax or HST. A C$100 excise tax applies to cars with air conditioning."],
      ["After arrival", "Provincial safety inspection, then registration. Some provinces are stricter on right-hand drive and modifications."],
    ] },
    AU: { flag: "🇦🇺", name: "Australia", age: "25 years", duty: "0% (JAEPA)", tax: "10% GST + LCT", rows: [
      ["Age rule", "Cars 25+ years old can come in through the RVSA older-vehicle pathway. You MUST get a Vehicle Import Approval before the car is shipped."],
      ["Duty", "0% for Japanese-made cars under the Japan–Australia EPA."],
      ["Tax", "10% GST. Luxury Car Tax: 33% of the value above A$80,809 (2026–27 threshold for non-fuel-efficient cars)."],
      ["Watch out", "Strict biosecurity: the car must be spotless (no soil, seeds or insects). Australia bans asbestos, so older cars can be checked for asbestos gaskets and brake parts."],
    ] },
    UK: { flag: "🇬🇧", name: "United Kingdom", age: "Any age", duty: "0% (CEPA) / 10%", tax: "20% VAT", rows: [
      ["Age rule", "No age limit. Right-hand drive is a bonus. Cars over 10 years old don't need an IVA test, only an MOT."],
      ["Duty", "0% from 2026 under the UK–Japan CEPA with a statement on origin from the exporter; otherwise 10% on the price + shipping + insurance."],
      ["Tax", "20% import VAT. Historic vehicles (30+ years, unmodified) can qualify for 5% VAT and no duty."],
      ["After arrival", "Tell HMRC through NOVA within 14 days, then register with the DVLA."],
    ] },
    DE: { flag: "🇩🇪", name: "Germany (EU)", age: "Any age", duty: "0% (EPA) / 10%", tax: "19% import VAT", rows: [
      ["Age rule", "No age limit, but the car needs a full TÜV inspection (§21) to be registered."],
      ["Duty", "10%, or 0% with a statement of Japanese origin under the EU–Japan EPA, which has fully phased out car duties."],
      ["Tax", "19% import VAT on value + shipping + duty."],
      ["Classic status", "30+ years and in original condition: H-Kennzeichen (historic plate), with lower vehicle tax."],
    ] },
  };
  let cc = "US";
  function renderCountry() {
    $("#ctabs").innerHTML = Object.entries(C).map(([k, c]) => `<button class="${k === cc ? "on" : ""}" data-c="${k}">${c.flag} ${c.name}</button>`).join("");
    const c = C[cc];
    $("#cpanel").innerHTML = `
      <div class="ckpis"><div><span>Age rule</span><b>${c.age}</b></div><div><span>Import duty</span><b>${c.duty}</b></div><div><span>Tax</span><b>${c.tax}</b></div></div>
      <dl>${c.rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
  }
  $("#ctabs").addEventListener("click", (e) => { const b = e.target.closest("[data-c]"); if (b) { cc = b.dataset.c; renderCountry(); } });
  const fromHash = location.hash.match(/#countries-(\w+)/); if (fromHash && C[fromHash[1]]) cc = fromHash[1];
  renderCountry();
})();
