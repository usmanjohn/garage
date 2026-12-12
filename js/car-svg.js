/* Hand-drawn blueprint of an R34-style GT-R (side view, nose right) with its "organs".
   Original artwork; every organ is a <g class="org" data-org="..."> so other scripts can light it. */
window.carSVG = function carSVG() {
  return `
<svg viewBox="0 0 1000 380" class="car-svg" role="img" aria-label="Blueprint of a Skyline GT-R showing its parts">
  <defs>
    <pattern id="bpGrid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M20 0H0V20" fill="none" stroke="rgba(120,170,255,.08)" stroke-width="1"/>
    </pattern>
    <linearGradient id="paint" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="var(--paint-hi, #5b8cff)"/>
      <stop offset=".55" stop-color="var(--paint, #1f4fd8)"/>
      <stop offset="1" stop-color="var(--paint-lo, #0b2a80)"/>
    </linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#ff5a3c"/><stop offset="1" stop-color="#ff5a3c" stop-opacity="0"/></radialGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="3"/></filter>
  </defs>
  <rect x="0" y="0" width="1000" height="380" fill="url(#bpGrid)" class="bp-grid"/>
  <line x1="40" y1="350" x2="960" y2="350" class="ground"/>

  <!-- dimension lines -->
  <g class="dims">
    <line x1="132" y1="368" x2="918" y2="368"/><text x="525" y="364">4,600 mm</text>
    <line x1="245" y1="336" x2="765" y2="336"/><text x="505" y="332">wheelbase 2,665 mm</text>
  </g>

  <!-- skeleton: chassis rails, pillars, cage (under the skin) -->
  <g class="org" data-org="skeleton">
    <path d="M150 290 L900 290 M170 276 L880 276 M300 290 L300 168 M470 290 L470 116 M650 290 L650 168
             M300 168 L410 114 M410 114 L548 112 M548 112 L650 168 M650 168 L870 196 M300 168 L140 172
             M300 276 L470 200 L650 276 M470 200 L650 200" />
  </g>

  <!-- body shell -->
  <g class="body">
    <path class="shell" d="M150 296 L136 292 C126 270 124 230 128 205 L134 168 L305 156
      C340 140 372 122 410 112 L548 110 C585 120 620 145 650 166 L870 192 C895 196 912 204 916 218
      L918 250 C918 270 912 286 896 294 L833 296 A68 68 0 0 0 697 296 L313 296 A68 68 0 0 0 177 296 Z"/>
    <path class="glass" d="M640 166 C612 146 585 124 552 118 L478 116 L474 164 Z"/>
    <path class="glass" d="M462 116 L414 120 C380 132 350 148 330 158 L462 162 Z"/>
    <path class="line" d="M140 200 L905 222 M474 164 L470 292 M650 170 L660 292 M313 288 L697 288 M840 300 L915 290"/>
    <path class="line" d="M628 160 L612 150 L600 152 L606 164 Z"/>
    <path class="wing" d="M175 160 L168 130 M215 158 L212 128 M118 126 L240 120 L242 130 L120 136 Z"/>
    <path class="lamp" d="M868 200 L908 208 L910 222 L872 216 Z"/>
    <circle class="tail" cx="132" cy="186" r="8"/>
  </g>

  <!-- heart: RB26DETT straight-six -->
  <g class="org" data-org="heart">
    <rect x="700" y="204" width="140" height="58" rx="6"/>
    ${[0,1,2,3,4,5].map(i => `<rect class="cyl" x="${710 + i * 21}" y="212" width="16" height="26" rx="3"/>`).join("")}
    <path d="M706 250 H834"/>
    <circle class="pulse" cx="770" cy="232" r="46" fill="url(#glow)"/>
  </g>

  <!-- lungs: twin turbos + intercooler -->
  <g class="org" data-org="lungs">
    <circle cx="728" cy="276" r="13"/><circle cx="770" cy="276" r="13"/>
    <path class="spin" d="M728 266 L728 286 M718 276 L738 276 M770 266 L770 286 M760 276 L780 276"/>
    <rect x="882" y="238" width="28" height="44" rx="3"/>
    <path d="M741 276 C800 300 860 290 882 262 M783 276 C820 284 850 276 882 250"/>
  </g>

  <!-- blood & sweat: radiator, oil and coolant loops -->
  <g class="org" data-org="blood">
    <rect x="860" y="204" width="12" height="46" rx="2"/>
    <path class="flow" d="M860 214 C820 196 760 196 700 214 M860 244 C830 270 760 268 700 252 M705 262 C690 280 690 290 720 292"/>
  </g>

  <!-- brain & nerves: ECU, MFD, ATTESA wiring -->
  <g class="org" data-org="brain">
    <rect x="628" y="196" width="24" height="16" rx="2"/>
    <rect x="602" y="172" width="22" height="12" rx="2"/>
    <path class="flow nerve" d="M640 212 C640 250 700 270 765 282 M640 212 C600 250 400 270 245 282 M640 196 L613 184 M652 204 L700 214"/>
  </g>

  <!-- inner ear: Super HICAS rear steer -->
  <g class="org" data-org="balance">
    <path d="M215 262 L275 262 M245 248 L245 276"/><circle cx="245" cy="262" r="8"/>
  </g>

  <!-- muscles & tendons: Getrag 6-speed, prop shafts, diffs, transfer -->
  <g class="org" data-org="muscles">
    <path d="M598 254 L690 250 L690 274 L598 278 Z"/>
    <path class="flow" d="M598 270 L262 282 M610 276 C680 282 730 284 752 282"/>
    <circle cx="245" cy="284" r="13"/><circle cx="765" cy="284" r="13"/>
  </g>

  <!-- reflexes: Brembo calipers -->
  <g class="org" data-org="reflexes">
    <path class="caliper" d="M200 262 A48 48 0 0 1 222 244 M720 262 A48 48 0 0 1 742 244"/>
  </g>

  <!-- voice: exhaust -->
  <g class="org" data-org="voice">
    <path d="M760 290 L700 296 L230 300 L170 298"/><rect x="150" y="290" width="62" height="16" rx="8"/>
    <path class="flow" d="M150 298 L110 298 M150 292 L118 284 M150 304 L118 312"/>
  </g>

  <!-- wheels (feet) -->
  <g class="wheels">
    ${[245, 765].map(cx => `
      <g class="wheel" style="transform-origin:${cx}px 286px">
        <circle cx="${cx}" cy="286" r="58" class="tire"/>
        <circle cx="${cx}" cy="286" r="40" class="rim"/>
        ${[0,72,144,216,288].map(a => `<line x1="${cx}" y1="286" x2="${cx + 38 * Math.cos(a * Math.PI / 180)}" y2="${286 + 38 * Math.sin(a * Math.PI / 180)}" class="spoke"/>`).join("")}
        <circle cx="${cx}" cy="286" r="7" class="hub"/>
      </g>`).join("")}
  </g>
</svg>`;
};
