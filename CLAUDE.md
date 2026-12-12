# garage — Garage Defend redesign demo

Concept redesign of https://garage-defend.com (Uzbek friend's JDM/GT-R export shop in Kiyosu, Aichi).
The owner knows and agreed. It's a pitch/portfolio piece for the user's job hunt in Japan.

- Stack: plain HTML/CSS/JS, no build. `index.html`, `css/style.css`, `js/app.js`, data in `js/cars.js`.
- Data: `python3 -I scripts/scrape.py` (pulls latest 14 cars + photos via curl), then resize photos
  (`sips -Z 1400 -s format jpeg -s formatOptions 65`), then `python3 -I scripts/build_data.py`.
- Run: `python3 -m http.server 8642` → http://localhost:8642 (the YouTube hero video needs http, not file://).
- Hero video = their own YouTube clip (Jm9UJwS3eJM @60s, in-car drive). Try others with `?v=ID&t=sec`.
- Import rules/costs in `RULES` (app.js) are simplified demo estimates — say so to the client.
- GitHub: usmanjohn/garage (PUBLIC since 2026-12-12, user approved). Live: https://usmanjohn.github.io/garage/ (Pages from main /). Every push redeploys.
- v3 (2026-12-12): ENGINE START hero button (js/app.js ignite), ignition-key cards, self-playing popup gallery, js/cinema.js full-screen film mode.
- If they buy in: real version in Django (user's Powerty stack) with an admin panel for adding cars.

## v2 features (2026-12-12)
- `js/car-svg.js` hand-drawn blueprint R34 with `.org[data-org]` organ groups; `js/anatomy.js` = sticky scroll story (10 organs, paint picker).
- `js/engine.js` = RB26 simulator: real Getrag ratios + final 3.545, torque curve, boost lag, 180 km/h JDM limiter,
  firing order 1-5-3-6-2-4, Web Audio synthesized sound (no files), ECG "engine pulse" (idle ≈ 67 bpm at 1/40 speed). Best 0–100 in localStorage.
- `js/cockpit.js` = bottom dashboard nav (signals = prev/next section, gear = section menu, headlights = night mode, hazards = contact).
- `guide.html` + `js/guide.js` + `css/guide.css` = export handbook (Incoterms map, who-does-what, Japan law, 5 countries, docs, glossary).
- Tariff facts checked Dec 2026 (secondary sources): US 25+ yr Japanese cars 12.5% (2.5% MFN + Sec 301 from 2026-07-24), <25 yr 15% (Sec 232);
  USTR proposal 2026-11-25 pending. UK 0% with origin statement (CEPA) else 10%. AU LCT threshold A$80,809 (2026–27). Re-check before showing clients.

## Driver's view (2026-12-12)
- Top of the RB26 sim: `assets/drive-pov.mp4` plays at `playRate(kmh) = (kmh/60)^1.15` capped 5.2x (exaggerated like racing games; 180 km/h ≈ 3.5x) in js/engine.js `drawRoad`, plus wind-streak canvas above 50 km/h.
  0 km/h = paused; body pitch on throttle/brake, shake with speed, jolt on shift, edge blur via `--fx`.
- Current clip = STOCK placeholder: Mixkit #44655 (Mixkit Stock Video Free License, commercial OK), ~90 km/h.
- To swap in Garage Defend footage: steady, uncut, forward-facing, near-constant speed. Encode:
  `ffmpeg -i in.mp4 -an -vf scale=1280:-2 -c:v libx264 -crf 27 -g 12 -keyint_min 12 -pix_fmt yuv420p -movflags +faststart assets/drive-pov.mp4`
  (short GOP = smooth speed changes), regenerate `drive-pov.jpg` poster, retune the 60 in `playRate` to the filmed speed, remove the Mixkit credit.
- ENGINE START (app.js `ignite` + `heroRate`): hero YouTube iframe has enablejsapi=1; postMessage setPlaybackRate 0.5x while cranking
  (dim + shake), 2x surge at 0.7 s (zoom punch, streak kicks), back to 1x at 3.2 s; scroll to inventory at 2.0 s.
- Car popup `insights(c)`: price vs other priced cars of same family, mileage rank, km/year, US 25-year date, 3 similar cars (`data-open`).
