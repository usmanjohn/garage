/* Cinema mode: a car's photos played as a short film (letterbox, Ken Burns, grain, credits). */
(() => {
  const FRAME_MS = 4200;
  const MOVES = ["km-a", "km-b", "km-c", "km-d"];
  let el, car, i, timer, playing, t0, elapsed;

  function build() {
    document.body.insertAdjacentHTML("beforeend", `
      <div class="cinema" id="cinema" role="dialog" aria-label="Cinema mode" aria-hidden="true">
        <div class="cn-bars"><i></i><i></i></div>
        <div class="cn-stage" id="cnStage"></div>
        <div class="cn-grain"></div>
        <div class="cn-vignette"></div>
        <div class="cn-progress" id="cnProg"></div>
        <div class="cn-credit" id="cnCredit"></div>
        <div class="cn-end" id="cnEnd"></div>
        <button class="cn-zone prev" data-cn="prev" aria-label="Previous"></button>
        <button class="cn-zone next" data-cn="next" aria-label="Next"></button>
        <div class="cn-ui">
          <button data-cn="play" id="cnPlay" aria-label="Pause">❚❚</button>
          <span id="cnCount"></span>
          <button data-cn="close" aria-label="Close">✕</button>
        </div>
      </div>`);
    el = document.getElementById("cinema");
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-cn]"); if (!b) return;
      ({ prev: () => go(i - 1), next: () => go(i + 1), play: toggle, close, replay: () => go(0) })[b.dataset.cn]();
    });
    addEventListener("keydown", (e) => {
      if (!el.classList.contains("open")) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") go(i + 1);
      else if (e.key === "ArrowLeft") go(i - 1);
      else if (e.key === " ") { e.preventDefault(); toggle(); }
    });
  }

  function credits(c) {
    const first = (c.description.split(/(?<=[.!])\s/)[0] || "").replace(/^\d{2}\.\d{4}\s|^\d{4}\s/, "");
    const list = [
      [`${c.year}`, c.title],
      ["Mileage", c.mileage_km ? Number(c.mileage_km).toLocaleString("en-US") + " km" : "—"],
      ["Transmission", c.transmission || "—"],
      ["", first],
    ];
    c.mods.slice(0, 3).forEach((m) => list.push(["Modification", m]));
    return list;
  }

  function go(n) {
    const imgs = car.images;
    if (n >= imgs.length) return end();
    i = (n + imgs.length) % imgs.length;
    el.classList.remove("ended");
    const stage = document.getElementById("cnStage");
    const img = new Image();
    img.src = imgs[i]; img.alt = "";
    img.className = `cn-shot ${MOVES[i % MOVES.length]}`;
    img.style.animationDuration = FRAME_MS + 900 + "ms";
    stage.appendChild(img);
    requestAnimationFrame(() => img.classList.add("in"));
    [...stage.children].slice(0, -2).forEach((x) => x.remove());
    const cr = credits(car)[i % credits(car).length];
    const credit = document.getElementById("cnCredit");
    credit.classList.remove("show"); void credit.offsetWidth;
    credit.innerHTML = i === 0
      ? `<p class="cn-presents">Garage Defend presents</p><h2>${car.title}</h2><p class="cn-sub">Stock #${car.id} · Kiyosu, Japan</p>`
      : `<p class="cn-k">${cr[0]}</p><p class="cn-v">${cr[1]}</p>`;
    credit.className = `cn-credit ${i === 0 ? "title" : i % 2 ? "left" : "right"} show`;
    document.getElementById("cnCount").textContent = `${i + 1} / ${imgs.length}`;
    document.getElementById("cnProg").innerHTML = imgs.map((_, k) => `<i class="${k < i ? "done" : k === i ? "now" : ""}"><b></b></i>`).join("");
    restart();
  }
  function restart() {
    clearTimeout(timer); t0 = performance.now(); elapsed = 0;
    const bar = el.querySelector(".cn-progress .now b");
    if (bar) { bar.style.transition = "none"; bar.style.width = "0"; void bar.offsetWidth; }
    if (playing) run(FRAME_MS);
  }
  function run(ms) {
    const bar = el.querySelector(".cn-progress .now b");
    if (bar) { bar.style.transition = `width ${ms}ms linear`; bar.style.width = "100%"; }
    timer = setTimeout(() => go(i + 1), ms);
  }
  function toggle() {
    playing = !playing;
    document.getElementById("cnPlay").textContent = playing ? "❚❚" : "▶";
    el.classList.toggle("paused", !playing);
    const bar = el.querySelector(".cn-progress .now b");
    if (!playing) {
      clearTimeout(timer); elapsed += performance.now() - t0;
      if (bar) { bar.style.width = getComputedStyle(bar).width; bar.style.transition = "none"; }
    } else { t0 = performance.now(); run(Math.max(300, FRAME_MS - elapsed)); }
  }
  function end() {
    clearTimeout(timer);
    el.classList.add("ended");
    const price = car.price_usd ? "$" + car.price_usd.toLocaleString("en-US") : "Price on request";
    const wa = `https://wa.me/818046779900?text=${encodeURIComponent(`Hi Garage Defend, I just watched the film of the ${car.year} ${car.title} (stock #${car.id}). Is it still available?`)}`;
    document.getElementById("cnEnd").innerHTML = `
      <p class="cn-presents">The end. Or the beginning.</p>
      <h2>${car.title}</h2>
      <p class="cn-price">${price}</p>
      <div class="cn-end-btns">
        <a class="btn btn-wa big" target="_blank" rel="noopener" href="${wa}">Make it yours on WhatsApp</a>
        <button class="btn btn-ghost big" data-cn="replay">↺ Replay</button>
      </div>`;
    el.querySelectorAll(".cn-progress i").forEach((x) => x.className = "done");
  }
  function close() {
    clearTimeout(timer);
    el.classList.remove("open", "ended");
    el.setAttribute("aria-hidden", "true");
    document.body.classList.remove("cinema-on");
  }

  window.openCinema = (c) => {
    if (!el) build();
    car = c; playing = true;
    document.getElementById("cnStage").innerHTML = "";
    document.getElementById("cnPlay").textContent = "❚❚";
    el.classList.remove("paused");
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
    document.body.classList.add("cinema-on");
    setTimeout(() => go(0), 500); // let the letterbox bars close in first
  };
})();
