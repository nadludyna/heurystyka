"use strict";

// One line drawing per scene. Each shows what the question is about, so it
// helps to read the situation; none of them shows the way to an answer.
// - riddles (CRT): the givens only, never the solution or the first thought;
// - prices (anchoring): the thing with an empty price tag, never the anchor;
// - framing pairs: only the setting, no outcomes, and the two scenes of a
//   pair look unrelated, so the player does not recognise the second one;
// - sunk costs: what was paid against what is on offer, both sides drawn
//   with the same weight.
// viewBox 0 0 160 100. Classes: (default) ink line, .a accent line, .f accent
// fill, .h card-coloured fill (covers what is behind), .t thin, .d dashed,
// .w wide; text: .big, .s small and dim, .a accent.

// A price tag on a string: the question "how much?".
const priceTag = (x, y) => `
    <path class="t" d="M${x - 24} ${y - 12}Q${x - 20} ${y - 2} ${x - 16} ${y + 5}"/>
    <path class="h" d="M${x - 14} ${y - 6}H${x + 16}V${y + 16}H${x - 14}L${x - 22} ${y + 5}Z"/>
    <path class="a" d="M${x - 14} ${y - 6}H${x + 16}V${y + 16}H${x - 14}L${x - 22} ${y + 5}Z"/>
    <circle class="a t" cx="${x - 16}" cy="${y + 5}" r="1.4"/>
    <text class="big a" x="${x + 3}" y="${y + 10}" text-anchor="middle">?</text>`;

// The merchant's wagon, horse and driver: the same drawing on the road and on
// the start screen. 92 × 36, the ground at y = 35.5, heading right.
const RIG = `
  <g class="dust"><circle cx="5" cy="31" r="2.2"/><circle cx="1" cy="27.5" r="1.5"/><circle cx="8" cy="26.5" r="1.2"/></g>
  <path class="rein" d="M51.6 18.6L86.8 14.4"/>
  <path class="tint" d="M10 23V14Q10 5 19 5H29Q38 5 38 14V23Z"/>
  <path class="thin" d="M17 6.4V23M24 5V23M31 6.4V23M10 11.5H5.5V14"/>
  <rect class="glow" x="3.8" y="14" width="3.4" height="4.6" rx="1.2"/>
  <path class="tint" d="M41.4 23V17.6C41.4 14.9 42.8 13.6 44.5 13.6S47.6 14.9 47.6 17.6V23Z"/>
  <path d="M46.8 16.6L51.6 18.6"/>
  <circle class="solid" cx="44.5" cy="10.6" r="2.5"/>
  <path class="hat" d="M42.2 8.5C42.2 5.3 43.1 3.9 44.5 3.9S46.8 5.3 46.8 8.5Z"/>
  <path d="M40 8.7Q44.5 7.5 49 8.7"/>
  <path class="solid" d="M7 23H48.5L50.5 21.2V28H7Z"/>
  <path d="M50.5 26L79.5 21.4"/>
  <path d="M60.4 19C57.6 20 57 24 57.9 28"/>
  <path d="M62.2 23.4L61.2 29.6L62.3 35.3M65.2 24.6L66.3 30L64.9 35.3M75.8 24.5L74.9 30L75.6 35.3M78.6 24L79.1 30L78.4 35.3"/>
  <path class="solid" d="M60.5 18.5C63 16.5 70 16.8 75 16.5C77.5 15 79.5 11 81 7.5L81.6 4.6L83 7C84.5 8 87.5 11.5 88.6 13.6C89 14.6 88.2 15.6 87 15.4C85.5 15 84.5 14 83.6 13.4C83 16 82.8 19 81.5 21.5C80.5 23.5 78 24.5 76 24.5L66 24.8C63 25 60.5 23.5 60 21C59.8 20 60 19 60.5 18.5Z"/>
  <path class="mane" d="M76.4 15.4C78.1 13.4 79.5 10.6 80.6 8"/>
  <path class="thin" d="M79.3 15.6C80.5 17.5 81 19.5 80.8 21.6"/>
  <circle class="dot" cx="84.6" cy="10.6" r=".55"/>
  <g class="wheel"><circle cx="16" cy="29" r="6.5"/><path class="spokes" d="M16 22.5V35.5M10.37 25.75L21.63 32.25M10.37 32.25L21.63 25.75"/><circle class="hub" cx="16" cy="29" r="1.7"/></g>
  <g class="wheel"><circle cx="38" cy="29" r="6.5"/><path class="spokes" d="M38 22.5V35.5M32.37 25.75L43.63 32.25M32.37 32.25L43.63 25.75"/><circle class="hub" cx="38" cy="29" r="1.7"/></g>`;

const ART = {
  // --- riddles (CRT) ---
  kowal: `
    <g transform="translate(-8 0)">
    <path d="M38 26H106L118 32L106 38H38Z"/>
    <path class="t" d="M42 32H104"/>
    <path class="w" d="M35 21V43"/>
    <path d="M20 32H31"/><circle cx="16" cy="32" r="3.5"/>
    <text class="s" x="76" y="52" text-anchor="middle">miecz</text>
    <path class="a" d="M38 62H108L118 68L108 74H38Z"/>
    <path class="a w" d="M35 57V79"/>
    <text class="s" x="76" y="90" text-anchor="middle">pochwa</text>
    <path class="t" d="M126 26Q132 26 132 32V44Q132 50 138 50Q132 50 132 56V68Q132 74 126 74"/>
    <text class="big" x="141" y="50">110</text>
    <text class="s" x="141" y="60">razem</text>
    </g>`,
  podkowy: `
    ${[18, 36, 54, 72, 90].map((x, k) => `<g transform="translate(${x} 42) rotate(${(k % 2 ? 8 : -8)})"><path class="a w" d="M-6 -9V0A6 6 0 0 0 6 0V-9"/><g class="n"><circle cx="-6" cy="-5" r="1"/><circle cx="6" cy="-5" r="1"/><circle cx="-5" cy="2" r="1"/><circle cx="5" cy="2" r="1"/></g></g>`).join("")}
    <text class="s" x="54" y="68" text-anchor="middle">5 kowali, 5 podków</text>
    <path d="M118 22H146M118 76H146"/>
    <path d="M121 22Q121 42 132 49Q143 42 143 22M121 76Q121 56 132 49Q143 56 143 76"/>
    <path class="f" d="M124 74Q132 62 140 74Z"/>
    <path class="a t" d="M132 50V64"/>
    <text class="big" x="132" y="94" text-anchor="middle">5 min</text>`,
  wyscig: `
    <path d="M22 86V58H54V86M54 86V42H90V86M90 86V66H122V86"/>
    <text class="big" x="38" y="76" text-anchor="middle">2</text>
    <text class="big" x="72" y="64" text-anchor="middle">1</text>
    <text class="big" x="106" y="80" text-anchor="middle">3</text>
    <path class="t" d="M10 86H150"/>
    <path d="M138 86V18"/>
    <path d="M138 18H158V32H138"/>
    <path class="f" d="M138 18h5v5h-5ZM148 18h5v5h-5ZM143 23h5v5h-5ZM153 23h5v5h-5ZM138 28h5v4h-5ZM148 28h5v4h-5Z"/>`,
  mech: `
    <ellipse class="f o" cx="80" cy="54" rx="56" ry="24"/>
    <ellipse class="a" cx="80" cy="54" rx="56" ry="24"/>
    <path class="a t" d="M48 48q4 -3 8 0M70 62q4 -3 8 0M96 46q4 -3 8 0M112 60q4 -3 8 0M60 58q4 -3 8 0M86 54q4 -3 8 0"/>
    <text class="big" x="80" y="94" text-anchor="middle">dzień 48: cały staw</text>
    <text class="s" x="80" y="20" text-anchor="middle">co dzień ×2</text>`,
  owce: `
    <path class="a t" d="M2 90H158"/>
    <path class="t" d="M96 62Q128 50 158 60"/>
    <g transform="translate(104 66) scale(0.8)">
      <path d="M5 9V15M9 10V15M17 10V15M21 9V15"/>
      <path class="h" d="M3 3a4.5 4.5 0 0 1 7 -3.4a4.6 4.6 0 0 1 7.6 0a4.4 4.4 0 0 1 6.4 3.6a4 4 0 0 1 -2.6 7.2a4.6 4.6 0 0 1 -7.4 .8a4.6 4.6 0 0 1 -7.2 -.6a4.2 4.2 0 0 1 -3.8 -7.6Z"/>
      <ellipse class="k" cx="25.5" cy="4.5" rx="3" ry="3.8" transform="rotate(20 25.5 4.5)"/>
      <path class="k" d="M23.4 1.6l-2.6 -1.2l2 2.6Z"/>
    </g><g transform="translate(132 70) scale(0.8)">
      <path d="M5 9V15M9 10V15M17 10V15M21 9V15"/>
      <path class="h" d="M3 3a4.5 4.5 0 0 1 7 -3.4a4.6 4.6 0 0 1 7.6 0a4.4 4.4 0 0 1 6.4 3.6a4 4 0 0 1 -2.6 7.2a4.6 4.6 0 0 1 -7.4 .8a4.6 4.6 0 0 1 -7.2 -.6a4.2 4.2 0 0 1 -3.8 -7.6Z"/>
      <ellipse class="k" cx="25.5" cy="4.5" rx="3" ry="3.8" transform="rotate(20 25.5 4.5)"/>
      <path class="k" d="M23.4 1.6l-2.6 -1.2l2 2.6Z"/>
    </g><g transform="translate(78 74) scale(0.95)">
      <path d="M5 9V15M9 10V15M17 10V15M21 9V15"/>
      <path class="h" d="M3 3a4.5 4.5 0 0 1 7 -3.4a4.6 4.6 0 0 1 7.6 0a4.4 4.4 0 0 1 6.4 3.6a4 4 0 0 1 -2.6 7.2a4.6 4.6 0 0 1 -7.4 .8a4.6 4.6 0 0 1 -7.2 -.6a4.2 4.2 0 0 1 -3.8 -7.6Z"/>
      <ellipse class="k" cx="25.5" cy="4.5" rx="3" ry="3.8" transform="rotate(20 25.5 4.5)"/>
      <path class="k" d="M23.4 1.6l-2.6 -1.2l2 2.6Z"/>
    </g>
    <ellipse class="h" cx="36" cy="84" rx="15" ry="6.5"/>
    <path d="M58 22q5 -7 9 0M62.5 21V90"/>
    <path class="c" d="M26 79V60C26 51 31 47 37 47S48 51 48 60V79Z"/>
    <path d="M46 80H56V90M40 80H50V90"/>
    <circle class="h" cx="40" cy="39" r="7"/>
    <path class="f" d="M33 33C33 24 35.5 20 39 20S45 24 45 33Z"/>
    <path d="M27 34Q39 30 51 34"/>
    <path d="M46 58L44 46M30 60L36 46"/>`,
  dol: `
    <text class="big" x="56" y="36" text-anchor="middle">3 × 3 × 3</text>
    <path d="M20 54H92"/>
    <path class="t" d="M20 47V61M44 50V58M68 50V58M92 47V61"/>
    <text class="s" x="56" y="74" text-anchor="middle">łokcie</text>
    <path d="M120 10l14 5M127 12L115 60"/>
    <path class="f" d="M105 57l19 5l-6 24q-11 3 -19 -6Z"/>`,
  // --- prices (anchoring) ---
  dywan: `
    <path d="M14 82L28 58H104L94 82Z"/>
    <path class="a t" d="M40 70l10 -7l10 7l-10 7ZM64 70l10 -7l10 7l-10 7Z"/>
    <path class="t" d="M14 82l-4 4M19 74l-4 4M24 66l-4 4"/>
    <ellipse class="h" cx="108" cy="70" rx="9" ry="13"/>
    <ellipse cx="108" cy="70" rx="9" ry="13"/>
    <ellipse class="a" cx="108" cy="70" rx="3.5" ry="5"/>
    ${priceTag(122, 24)}`,
  kon: `
    <path d="M40 90Q36 62 44 36Q52 22 68 24L80 32Q90 46 96 62Q96 70 88 72Q80 73 74 65L68 58Q64 74 68 90Z"/>
    <path class="a" d="M44 36Q34 50 36 68M48 32Q40 44 42 58"/>
    <path d="M62 25l3 -11l6 13"/>
    <circle class="f" cx="70" cy="40" r="2.6"/>
    ${priceTag(118, 30)}`,
  pierscien: `
    <path d="M6 78H154M16 78V96M144 78V96"/>
    <path class="c" d="M34 78L44 60H116L126 78Z"/>
    <ellipse class="h" cx="80" cy="67" rx="13" ry="5.5"/>
    <path class="f" d="M72 60L76 52H84L88 60L80 66Z"/>
    <path class="t" d="M76 52L80 60L84 52M72 60H88"/>
    <path d="M132 78V50M128 50H136"/>
    <path class="f" d="M132 46C128 41 131 37 132 32C134 37 136 41 132 46Z"/>
    <path class="a t" d="M120 34l-5 -3M144 34l5 -3M132 24v-6"/>
    <circle cx="26" cy="62" r="9"/><path d="M19.5 68.5L10 78"/>`,
  // --- framing (setting only; the two scenes of a pair look unrelated) ---
  zaraza: `
    <path d="M14 88V58L32 44L50 58V88M24 88V72H40V88"/>
    <path d="M56 88V64L70 52L84 64V88"/>
    <path class="a" d="M28 60h8M32 56v8"/>
    <path class="t" d="M6 88H90"/>
    <path d="M104 44h12v8l8 14v20h-28v-20l8 -14Z"/>
    <path class="f o" d="M97 72h26v14h-26Z"/>
    <path d="M132 40h10v8l6 12v26h-22v-26l6 -12Z"/>
    <path class="f" d="M127 66h20v20h-20Z"/>`,
  glod: `
    <path d="M26 88Q18 70 32 56L28 46H56L52 56Q66 70 58 88Z"/>
    <path class="a" d="M30 52H54"/>
    <path class="t" d="M34 74q8 4 16 0"/>
    <path class="t" d="M14 88H146"/>
    <path d="M86 70h54q0 18 -27 18q-27 0 -27 -18Z"/>
    <path class="a t" d="M98 60q-3 -6 0 -12M112 58q-3 -6 0 -12M126 60q-3 -6 0 -12"/>`,
  dar: `
    <path d="M28 46q-22 16 -12 34q8 8 26 8q18 0 26 -8q10 -18 -12 -34Z"/>
    <path class="a" d="M28 46h28M30 46l-5 -8M54 46l5 -8"/>
    <text class="big" x="42" y="74" text-anchor="middle">1000</text>
    <text class="big a" x="84" y="70" text-anchor="middle">+</text>
    <path class="h" d="M104 52h40v34h-40Z"/>
    <path d="M104 52h40v34h-40ZM100 44h48v8h-48ZM124 44v42"/>
    <path class="a" d="M124 44q-12 -14 -18 -4q4 6 18 4q12 -14 18 -4q-4 6 -18 4"/>`,
  podatek: `
    <path d="M86 16h54q-5 32 0 64h-54q5 -32 0 -64Z"/>
    <path class="t" d="M96 30h34M96 40h30M96 50h34M96 60h20"/>
    <circle class="f" cx="130" cy="72" r="8"/>
    <path class="a t" d="M127 79l-3 10M133 79l3 10"/>
    <text class="big" x="42" y="50" text-anchor="middle">2000</text>
    <text class="s" x="42" y="62" text-anchor="middle">od cechu</text>`,
  // --- sunk costs ---
  karawany: `
    <path d="M80 94V10"/>
    <path class="h" d="M10 14H76V40H10L2 27Z"/>
    <path d="M10 14H76V40H10L2 27Z"/>
    <text x="42" y="25" text-anchor="middle">Złotogród</text>
    <text class="s" x="42" y="35" text-anchor="middle">100 monet</text>
    <path class="h" d="M84 46H150L158 64L150 82H84Z"/>
    <path d="M84 46H150L158 64L150 82H84Z"/>
    <text x="117" y="57" text-anchor="middle">Srebrna</text>
    <text x="117" y="67" text-anchor="middle">Przystań</text>
    <text class="s" x="117" y="77" text-anchor="middle">50 monet</text>
    <text class="s" x="92" y="96">lepszy handel</text>
    <path class="t" d="M66 94H88"/>`,
  statek: `
    <path d="M10 60H82L74 74H18Z"/>
    <path class="t" d="M22 60V34M40 60V30M58 60V34M18 42H62M18 52H62"/>
    <path class="d" d="M46 60V22"/>
    <path class="t" d="M14 88H74"/>
    <path class="h" d="M14 82H74V88H14Z"/>
    <path class="f" d="M14 82H68V88H14Z"/>
    <path class="t" d="M14 82H74V88H14Z"/>
    <text class="s" x="44" y="98" text-anchor="middle">900 z 1000 monet</text>
    <path d="M100 66H150L142 78H106Z"/>
    <path d="M126 66V24"/>
    <path class="a" d="M128 28Q150 42 128 62Z"/>
    <path class="a" d="M124 32Q108 46 124 62Z"/>
    <text class="s" x="125" y="94" text-anchor="middle">statek rywala</text>`,
  teatr: `
    <path class="a" d="M8 12Q38 30 68 12"/>
    <path class="a t" d="M8 12V80M68 12V80"/>
    <path class="t" d="M8 80H68"/>
    <ellipse cx="38" cy="52" rx="12" ry="15"/>
    <path d="M32 48h4M41 48h4M34 60q4 2 8 0"/>
    <text class="s a" x="46" y="32">zzz</text>
    <path class="t d" d="M80 8V92"/>
    <path d="M98 88V46h44v42M110 88V68h20v20"/>
    <path class="h" d="M108 22h24v18h-24Z"/>
    <path d="M108 22h24v18h-24Z"/>
    <path class="a" d="M114 26h9v10h-9ZM123 28q4 0 4 3t-4 3"/>
    <text class="s" x="120" y="98" text-anchor="middle">przyjaciele</text>
    <path class="a" d="M20 86h16l2 3l-2 3h-16l-2 -3Z"/>
    <text class="s" x="45" y="92">30</text>`,
  // --- intro and result ---
  intro: `
    <g class="rig" transform="translate(6 28) scale(1.6)">${RIG}</g>
    <path class="a t" d="M6 86H154"/>
    <path class="a" d="M16 12a10 10 0 1 0 8 15a8 8 0 1 1 -8 -15Z"/>`,
  result: `
    <path d="M80 22v62M62 86h36"/>
    <path d="M42 46l76 -16"/>
    <circle class="f" cx="80" cy="22" r="4"/>
    <path class="t" d="M42 46l-12 24M42 46l12 24M118 30l-12 24M118 30l12 24"/>
    <path class="f" d="M26 70h32a16 10 0 0 1 -32 0ZM102 54h32a16 10 0 0 1 -32 0Z"/>
    <circle cx="42" cy="61" r="8"/>`,
};

function art(id) {
  const body = ART[id];
  if (!body) return null;
  const d = document.createElement("div");
  d.className = "art";
  d.setAttribute("aria-hidden", "true");
  d.innerHTML = `<svg viewBox="0 0 160 100">${body}</svg>`;
  return d;
}
