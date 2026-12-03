"use strict";

// One drawing per scene, all in the style of the wagon on the road: a small
// scene with the people and things the text names, nothing else. None shows
// the way to an answer:
// - riddles (CRT): who speaks and where, never the numbers, the solution or
//   the first thought;
// - prices (anchoring): the thing for sale, never a number;
// - framing pairs: only the setting, and the two scenes of a pair look
//   unrelated, so the player does not recognise the second one;
// - sunk costs: both sides of the choice drawn with the same weight.
// viewBox 0 0 160 100, the ground at y = 92. Classes: (default) ink line,
// .a accent line, .f accent fill, .h card-coloured fill (covers what is
// behind), .c tinted fill, .k ink fill, .t thin, .d dashed.

const GROUND = `<path class="a t" d="M4 92H156"/>`;

// A standing figure 57 high with its feet at (x, y): legs, tunic, head, hat.
const person = (x, y, hat = "brim") => `
    <path d="M${x - 3} ${y - 12}V${y}M${x + 3} ${y - 12}V${y}"/>
    <path class="c" d="M${x - 8} ${y - 11}V${y - 26}C${x - 8} ${y - 32} ${x - 4} ${y - 34} ${x} ${y - 34}S${x + 8} ${y - 32} ${x + 8} ${y - 26}V${y - 11}Z"/>
    <circle class="h" cx="${x}" cy="${y - 41}" r="6"/>` + (hat === "brim" ? `
    <path class="f" d="M${x - 5.5} ${y - 46}C${x - 5.5} ${y - 54} ${x - 3} ${y - 57} ${x} ${y - 57}S${x + 5.5} ${y - 54} ${x + 5.5} ${y - 46}Z"/>
    <path d="M${x - 10} ${y - 45.5}Q${x} ${y - 48.5} ${x + 10} ${y - 45.5}"/>` : hat === "cap" ? `
    <path class="f" d="M${x - 6} ${y - 44}C${x - 6} ${y - 52} ${x + 6} ${y - 52} ${x + 6} ${y - 44}Z"/>` : "");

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

const house = (x, w, top) => `
    <path class="h" d="M${x} 92V${top + 14}L${x + w / 2} ${top}L${x + w} ${top + 14}V92Z"/>`;

// A stack of n coins standing on a table top at y = 66.
const coins = (x, n) => Array.from({ length: n }, (_, k) => `
    <ellipse class="h a" cx="${x}" cy="${63.5 - 3.6 * k}" rx="7" ry="2.6"/>`).join("");

const stall = (x) => `
    <path d="M${x + 4} 92V72M${x + 32} 92V72M${x + 4} 82H${x + 32}"/>
    <path class="c" d="M${x} 72L${x + 6} 62H${x + 30}L${x + 36} 72Z"/>`;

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
    ${GROUND}
    ${person(36, 92, "cap")}
    <path class="h" d="M31 66H41V80H31Z"/>
    <path d="M44 63L60 59"/>
    <path d="M78 70V92M144 70V92"/>
    <path class="h" d="M70 64H152V70H70Z"/>
    <path class="c" d="M108 55H144L149 58.5L144 62H108Z"/>
    <path d="M104 51V66M92 58.5H104"/>
    <circle class="f" cx="89" cy="58.5" r="3"/>`,
  podkowy: `
    ${GROUND}
    ${person(34, 92, "cap")}
    <path d="M42 62L54 47"/>
    <path class="k" d="M50 37H64V46H50Z"/>
    <path class="k" d="M66 64H104C104 69 97 70 92 71V84H100V92H72V84H80V71C74 70 68 69 66 64Z"/>
    <path class="a" d="M79 62V55a6 6 0 0 1 12 0V62"/>
    <path class="h" d="M118 92V60C118 46 150 46 150 60V92Z"/>
    <path class="f" d="M134 88C125 81 130 72 134 63C138 72 143 81 134 88Z"/>`,
  wyscig: `
    ${GROUND}
    <path class="a t" d="M8 58H24M4 70H22"/>
    ${horse(32, 92, 2)}
    <path d="M60 54L63 68"/>
    <path class="c" d="M50 55V43C50 37 53 34 57 34S64 37 64 43V55Z"/>
    <path d="M63 44L78 47"/>
    <circle class="h" cx="57" cy="27.5" r="5.5"/>
    <path class="f" d="M51.5 25C51.5 18 62.5 18 62.5 25Z"/>
    <path d="M140 92V28"/>
    <path class="f" d="M140 30L155 36L140 42Z"/>`,
  mech: `
    <path class="a t" d="M4 92H52"/>
    ${person(28, 92)}
    <path d="M36 62L72 34"/>
    <path class="t" d="M72 34V76"/>
    <ellipse class="h" cx="102" cy="82" rx="52" ry="11"/>
    <ellipse class="c" cx="84" cy="80" rx="13" ry="4"/>
    <ellipse class="c" cx="116" cy="85" rx="16" ry="4"/>
    <ellipse class="c" cx="126" cy="77" rx="9" ry="3"/>
    <path d="M146 80V56M152 83V62"/>
    <path class="k" d="M144.5 48H147.5V58H144.5ZM150.5 54H153.5V64H150.5Z"/>`,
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
    ${GROUND}
    ${person(44, 92, "cap")}
    <path d="M52 62L64 57"/>
    <path d="M64 42V82"/>
    <path class="f" d="M59 78H69V87Q64 92 59 87Z"/>
    <path class="t" d="M92 92Q124 68 156 86"/>
    <path d="M112 60V80M106 66H118M138 64V82M132.5 70H143.5"/>`,
  // --- prices ---
  dywan: `
    ${GROUND}
    ${person(28, 92)}
    <path d="M36 62L52 68"/>
    <path class="c" d="M56 90L74 64H142L124 90Z"/>
    <path class="t" d="M66 86L80 68H134L120 86Z"/>
    <path class="a t" d="M88 77l6 -5l6 5l-6 5ZM108 77l6 -5l6 5l-6 5Z"/>`,
  kon: `
    ${GROUND}
    ${horse(14, 92, 2.2)}
    ${person(126, 92, "cap")}
    <path d="M118 64L106 60"/>
    <path class="t" d="M106 60Q94 52 81 47"/>`,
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
  // --- framing pairs ---
  zaraza: `
    ${GROUND}
    ${house(66, 28, 56)}${house(98, 24, 50)}${house(126, 28, 58)}
    <path d="M110 50V38M106 42H114"/>
    <path d="M76 92V80H84V92"/>
    ${person(30, 92)}
    <path d="M38 62L44 70"/>
    <path d="M41 70V67H49V70"/>
    <path class="f" d="M38 70H52V82H38Z"/>`,
  glod: `
    ${GROUND}
    <path class="h" d="M44 92L86 28L112 64L128 44L158 92Z"/>
    <path class="a t" d="M78 40L86 28L94 40"/>
    <g transform="translate(12 92) scale(.45)">${person(0, 0)}<path d="M14 -40V0"/></g>
    <g transform="translate(26 92) scale(.45)">${person(0, 0, "cap")}<path d="M14 -40V0"/></g>
    <g transform="translate(40 92) scale(.45)">${person(0, 0)}<path d="M14 -40V0"/></g>`,
  dar: `
    ${GROUND}
    ${person(30, 92)}
    <path d="M38 62L54 66"/>
    <path class="c" d="M68 92C60 81 66 71 74 69H88C96 71 102 81 94 92Z"/>
    <path d="M74 69L71 62M88 69L91 62M73 67H89"/>
    <circle class="a" cx="81" cy="81" r="4.5"/>
    <path class="h" d="M116 70H148V92H116Z"/>
    <path class="h" d="M113 63H151V70H113Z"/>
    <path class="a" d="M132 63V92M132 63C125 52 118 58 132 63C146 58 139 52 132 63"/>`,
  podatek: `
    ${GROUND}
    <path class="c" d="M50 66V52C50 44 54 41 60 41S70 44 70 52V66Z"/>
    <circle class="h" cx="60" cy="34" r="6"/>
    <path class="f" d="M54 31C54 23 66 23 66 31Z"/>
    <path d="M34 72V92M126 72V92"/>
    <path class="h" d="M26 66H134V72H26Z"/>
    ${coins(92, 3)}${coins(112, 5)}
    <path class="h" d="M30 66L34 58H46L42 66Z"/>`,
  // --- sunk costs ---
  karawany: `
    ${GROUND}
    <path d="M80 92V32"/>
    <path class="h" d="M34 38H78V54H34L26 46Z"/>
    <path class="h" d="M82 38H126L134 46L126 54H82Z"/>
    ${stall(8)}${stall(116)}`,
  statek: `
    <path class="a t" d="M4 92H78"/>
    <path d="M22 88V92M62 88V92"/>
    <path class="h d" d="M12 70H72L64 88H20Z"/>
    <path class="a t" d="M36 70V50M50 70V50M36 57H50M36 64H50"/>
    <path class="a t" d="M86 90q6 -4 12 0t12 0t12 0t12 0t12 0t10 0"/>
    <path d="M122 72V28"/>
    <path class="c" d="M125 32L147 64H125Z"/>
    <path class="h" d="M96 72H152L144 88H104Z"/>`,
  teatr: `
    ${GROUND}
    <path d="M12 38V78M68 38V78"/>
    <path class="c" d="M8 28H72V38Q40 48 8 38Z"/>
    <g transform="translate(40 78) scale(.62)">${person(0, 0, "none")}</g>
    <path class="h" d="M6 78H74V92H6Z"/>
    <path class="h" d="M98 92V56L124 40L150 56V92Z"/>
    <path d="M115 92V74a9 9 0 0 1 18 0V92"/>
    <path d="M150 58H158M154 58V62"/>
    <path class="f" d="M150.5 62H157.5V71H150.5Z"/>`,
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
