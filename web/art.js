"use strict";

// One drawing per scene: the single thing the stop is about, drawn large and
// alone in the style of the wagon on the road. The text tells the story; the
// drawing only gives the eye something to hold. None of them shows a number,
// a solution, the first thought or an anchor, and the two scenes of a framing
// pair show unrelated things.
// viewBox 0 0 160 100. Classes: (default) ink line, .a accent line, .f accent
// fill, .h card-coloured fill, .c tinted fill, .k ink fill, .t thin.

// The horse of the wagon, 33 × 31 in its own units, heading right.
const HORSE = `
  <path d="M60.4 19C57.6 20 57 24 57.9 28"/>
  <path d="M62.2 23.4V35.3M65.6 24.6V35.3M75.4 24.5V35.3M78.8 24V35.3"/>
  <path class="solid" d="M60.5 18.5C63 16.5 70 16.8 75 16.5C77.5 15 79.5 11 81 7.5L81.6 4.6L83 7C84.5 8 87.5 11.5 88.6 13.6C89 14.6 88.2 15.6 87 15.4C85.5 15 84.5 14 83.6 13.4C83 16 82.8 19 81.5 21.5C80.5 23.5 78 24.5 76 24.5L66 24.8C63 25 60.5 23.5 60 21C59.8 20 60 19 60.5 18.5Z"/>
  <path class="mane" d="M76.4 15.4C78.1 13.4 79.5 10.6 80.6 8"/>
  <path class="thin" d="M79.3 15.6C80.5 17.5 81 19.5 80.8 21.6"/>
  <circle class="dot" cx="84.6" cy="10.6" r=".55"/>`;

// The same horse standing with its hind hooves at (x, y), s times larger.
const horse = (x, y, s) => `
    <g class="rig" style="--s:${s}" transform="translate(${x} ${y}) scale(${s}) translate(-57 -35.5)">${HORSE}</g>`;

// A stack of n coins standing at y = 86.
const coins = (x, n) => Array.from({ length: n }, (_, k) => `
    <ellipse class="h a" cx="${x}" cy="${82 - 9 * k}" rx="20" ry="6.5"/>`).join("");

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
${HORSE}  <g class="wheel"><circle cx="16" cy="29" r="6.5"/><path class="spokes" d="M16 22.5V35.5M10.37 25.75L21.63 32.25M10.37 32.25L21.63 25.75"/><circle class="hub" cx="16" cy="29" r="1.7"/></g>
  <g class="wheel"><circle cx="38" cy="29" r="6.5"/><path class="spokes" d="M38 22.5V35.5M32.37 25.75L43.63 32.25M32.37 32.25L43.63 25.75"/><circle class="hub" cx="38" cy="29" r="1.7"/></g>`;

const ART = {
  // --- riddles ---
  kowal: `
    <path class="c" d="M58 41H118L142 50L118 59H58Z"/>
    <path class="t" d="M70 41V59M106 41V59"/>
    <path d="M52 30V70"/>
    <path class="k" d="M26 46H52V54H26Z"/>
    <circle class="f" cx="20" cy="50" r="6"/>`,
  podkowy: `
    <path class="c" d="M52 84V46a28 28 0 0 1 56 0V84H94V46a14 14 0 0 0 -28 0V84Z"/>
    <circle class="k" cx="59" cy="58" r="1.6"/><circle class="k" cx="59" cy="72" r="1.6"/>
    <circle class="k" cx="101" cy="58" r="1.6"/><circle class="k" cx="101" cy="72" r="1.6"/>`,
  wyscig: `
    <path class="a t" d="M40 88H120"/>
    <path d="M62 88V12"/>
    <path class="f" d="M62 14L114 30L62 46Z"/>`,
  mech: `
    <path d="M66 78V34M82 78V20M98 78V40"/>
    <ellipse class="k" cx="66" cy="32" rx="4" ry="11"/>
    <ellipse class="k" cx="82" cy="20" rx="4" ry="11"/>
    <ellipse class="k" cx="98" cy="40" rx="4" ry="11"/>
    <path d="M74 78Q72 58 58 50M90 78Q94 60 110 54"/>
    <path class="a" d="M22 78q8 -5 16 0t16 0t16 0t16 0t16 0t16 0t16 0"/>
    <path class="a t" d="M38 90q8 -5 16 0t16 0t16 0t16 0t16 0"/>`,
  owce: `
    <path d="M48 66V88M60 68V88M88 68V88M100 66V88"/>
    <path class="h" d="M40 46a14 14 0 0 1 22 -11a14.5 14.5 0 0 1 24 0a14 14 0 0 1 20 11a12.5 12.5 0 0 1 -8 22.5a14.5 14.5 0 0 1 -23 2.5a14.5 14.5 0 0 1 -23 -2a13 13 0 0 1 -12 -23Z"/>
    <ellipse class="k" cx="113" cy="48" rx="9.5" ry="12" transform="rotate(20 113 48)"/>
    <path class="k" d="M106 39l-9 -4l7 9Z"/>`,
  dol: `
    <path d="M80 12V62M68 12H92"/>
    <path class="f" d="M64 60H96V76Q80 96 64 76Z"/>`,
  // --- prices ---
  dywan: `
    <path class="c" d="M12 84L48 22H148L112 84Z"/>
    <path class="t" d="M28 76L54 30H132L106 76Z"/>
    <path class="a" d="M54 53l12 -10l12 10l-12 10ZM86 53l12 -10l12 10l-12 10Z"/>`,
  kon: `
    <path class="a t" d="M20 92H140"/>
    ${horse(36, 92, 2.7)}`,
  pierscien: `
    <ellipse cx="80" cy="64" rx="28" ry="24"/>
    <ellipse cx="80" cy="64" rx="20" ry="16"/>
    <path class="f" d="M64 38L71 24H89L96 38L80 52Z"/>
    <path class="t" style="stroke:var(--card)" d="M71 24L80 38L89 24M64 38H96"/>`,
  // --- framing pairs ---
  zaraza: `
    <path class="h" d="M70 22H90V36L106 52V88H54V52L70 36Z"/>
    <path class="c" d="M54 60H106V88H54Z"/>
    <path class="f" d="M71 10H89V22H71Z"/>
    <path class="a" d="M80 66V82M72 74H88"/>`,
  glod: `
    <path class="a t" d="M8 88H152"/>
    <path class="h" d="M18 88L64 16L94 60L112 38L144 88Z"/>
    <path class="a" d="M55 30L64 16L73 30"/>`,
  dar: `
    <path class="c" d="M66 46C40 56 38 90 62 90H98C122 90 120 56 94 46Z"/>
    <path class="c" d="M66 46L56 26Q80 36 104 26L94 46Z"/>
    <path class="a" d="M62 46H98"/>
    <circle class="a" cx="80" cy="69" r="9"/>`,
  podatek: `
    ${coins(56, 3)}${coins(104, 6)}`,
  // --- sunk costs ---
  karawany: `
    <path class="a t" d="M40 92H120"/>
    <path d="M80 92V14"/>
    <path class="h" d="M28 24H72V44H28L16 34Z"/>
    <path class="h" d="M88 24H132L144 34L132 44H88Z"/>`,
  statek: `
    <path class="a t" d="M18 90q8 -5 16 0t16 0t16 0t16 0t16 0t16 0t16 0t12 0"/>
    <path d="M78 60V12"/>
    <path class="c" d="M83 16L120 54H83Z"/>
    <path class="h" d="M28 60H132L118 84H42Z"/>`,
  teatr: `
    <path d="M16 88H144"/>
    <path class="c" d="M26 34Q46 54 32 88H26ZM134 34Q114 54 128 88H134Z"/>
    <path class="c" d="M22 16H138V32Q80 48 22 32Z"/>`,
  // --- the start and the end ---
  intro: `
    <g class="rig" style="--s:1.6" transform="translate(6 28) scale(1.6)">${RIG}</g>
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
