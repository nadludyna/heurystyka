"use strict";

// One line drawing per scene. Each shows what the question is about, so it
// helps to read the situation; none of them shows the way to an answer.
// - riddles (CRT): the givens only, never the solution;
// - bets: the coin toss with what each side wins or loses;
// - prices (anchoring): the thing with an empty price tag, never the anchor;
// - framing pairs: only the setting, no outcomes, and the two scenes of a
//   pair look unrelated, so the player does not recognise the second one;
// - sunk costs: what was paid against what is on offer.
// viewBox 0 0 160 100. Classes: (default) ink line, .a accent line, .f accent
// fill, .h card-coloured fill (covers what is behind), .t thin, .d dashed,
// .w wide; text: .big, .s small and dim, .a accent.

const M = "\u2212"; // a real minus sign

// A 50/50 bet: the coin (or another sign on top) and what each side brings.
const bet = (win, lose = 100, top = coin, left = "orzeł", right = "reszka") => `
    ${top}
    <path class="t" d="M70 36L46 54M90 36L114 54"/>
    <text class="s" x="50" y="40" text-anchor="end">50%</text>
    <text class="s" x="110" y="40">50%</text>
    <text class="s" x="42" y="68" text-anchor="middle">${left}</text>
    <text class="big a" x="42" y="86" text-anchor="middle">+${win}</text>
    <text class="s" x="118" y="68" text-anchor="middle">${right}</text>
    <text class="big" x="118" y="86" text-anchor="middle">${M}${lose}</text>`;
const coin = `
    <circle cx="80" cy="22" r="13"/>
    <circle class="t" cx="80" cy="22" r="9"/>`;

// A price tag on a string: the question "how much?".
const tag = (x, y) => `
    <path class="t" d="M${x - 24} ${y - 12}Q${x - 20} ${y - 2} ${x - 16} ${y + 5}"/>
    <path class="h" d="M${x - 14} ${y - 6}H${x + 16}V${y + 16}H${x - 14}L${x - 22} ${y + 5}Z"/>
    <path class="a" d="M${x - 14} ${y - 6}H${x + 16}V${y + 16}H${x - 14}L${x - 22} ${y + 5}Z"/>
    <circle class="a t" cx="${x - 16}" cy="${y + 5}" r="1.4"/>
    <text class="big a" x="${x + 3}" y="${y + 10}" text-anchor="middle">?</text>`;

// A small covered wagon, for counting wagons.
const wagon = (x, y) => `
    <g transform="translate(${x} ${y})">
      <path d="M-9 0V-6Q-9 -12 -3 -12H3Q9 -12 9 -6V0"/>
      <path d="M-11 0H11"/>
      <circle class="a t" cx="-6" cy="3" r="2.6"/><circle class="a t" cx="6" cy="3" r="2.6"/>
    </g>`;

const ART = {
  // --- riddles (CRT) ---
  kowal: `
    <path d="M38 26H106L118 32L106 38H38Z"/>
    <path class="t" d="M42 32H104"/>
    <path class="w" d="M35 21V43"/>
    <path d="M20 32H31"/><circle cx="16" cy="32" r="3.5"/>
    <text class="s" x="76" y="52" text-anchor="middle">miecz</text>
    <path class="a" d="M38 62H108L118 68L108 74H38Z"/>
    <path class="a w" d="M35 57V79"/>
    <text class="s" x="76" y="90" text-anchor="middle">pochwa</text>
    <path class="t" d="M126 26Q132 26 132 32V44Q132 50 138 50Q132 50 132 56V68Q132 74 126 74"/>
    <text class="big" x="150" y="50" text-anchor="middle">110</text>
    <text class="s" x="150" y="60" text-anchor="middle">razem</text>`,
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
    <text class="big a" x="72" y="64" text-anchor="middle">1</text>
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
    ${[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => `
    <g transform="translate(${20 + c * 21} ${28 + r * 22})"><ellipse rx="7" ry="5"/><circle class="f" cx="7" cy="-2" r="2.6"/><path class="t" d="M-4 5v4M3 5v4"/></g>`).join("")).join("")}
    <text class="big" x="140" y="54" text-anchor="middle">15</text>
    <text class="s" x="140" y="64" text-anchor="middle">owiec</text>`,
  dol: `
    <path class="t" d="M4 40H40M118 28H156"/>
    <path class="h" d="M40 40L56 28H112L96 40Z"/>
    <path d="M40 40L56 28H112L96 40Z"/>
    <path class="d" d="M40 40V80H96V40M96 80L112 68V28"/>
    <text class="big" x="68" y="94" text-anchor="middle">3</text>
    <text class="big" x="118" y="60">3</text>
    <text class="big" x="44" y="24">3</text>
    <path class="t" d="M50 27l-4 -4"/>
    <text class="s" x="68" y="64" text-anchor="middle">łokcie</text>
    <path d="M140 28L150 4M145 2l10 4"/>
    <path class="f" d="M136 36l4 -10l8 3l-4 10Z"/>`,
  // --- prices (anchoring) ---
  dywan: `
    <path d="M14 82L28 58H104L94 82Z"/>
    <path class="a t" d="M40 70l10 -7l10 7l-10 7ZM64 70l10 -7l10 7l-10 7Z"/>
    <path class="t" d="M14 82l-4 4M19 74l-4 4M24 66l-4 4"/>
    <ellipse class="h" cx="108" cy="70" rx="9" ry="13"/>
    <ellipse cx="108" cy="70" rx="9" ry="13"/>
    <ellipse class="a" cx="108" cy="70" rx="3.5" ry="5"/>
    ${tag(122, 24)}`,
  kon: `
    <path d="M40 90Q36 62 44 36Q52 22 68 24L80 32Q90 46 96 62Q96 70 88 72Q80 73 74 65L68 58Q64 74 68 90Z"/>
    <path class="a" d="M44 36Q34 50 36 68M48 32Q40 44 42 58"/>
    <path d="M62 25l3 -11l6 13"/>
    <circle class="f" cx="70" cy="40" r="2.6"/>
    ${tag(118, 30)}`,
  pierscien: `
    <ellipse class="w" cx="62" cy="64" rx="26" ry="12"/>
    <path class="f" d="M51 51L57 38H67L73 51L62 59Z"/>
    <path class="t" d="M22 90Q62 78 102 90"/>
    ${tag(116, 30)}`,
  // --- bets (loss aversion) ---
  karczma: `${bet(120)}`,
  najemnik: `${bet(200)}`,
  przewoznik: `${bet(150)}`,
  pogoda: `${bet(250, 100, `
    <path d="M56 24a7 7 0 0 1 6 -10a9 9 0 0 1 16 -2a7 7 0 0 1 8 8a5 5 0 0 1 -2 10H60a5 5 0 0 1 -4 -6Z"/>
    <path class="a t" d="M64 34l-2 5M72 34l-2 5M80 34l-2 5"/>
    <circle class="f" cx="104" cy="20" r="6"/>
    <path class="t" d="M104 8v3M104 29v3M92 20h3M113 20h3M96 12l2 2M110 26l2 2M112 12l-2 2M98 26l-2 2"/>`, "trafisz", "nie trafisz")}`,
  brama: `${bet(300)}`,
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
  napad: `
    ${wagon(48, 70)}${wagon(80, 70)}${wagon(112, 70)}${wagon(48, 90)}${wagon(80, 90)}${wagon(112, 90)}
    <path d="M14 18L40 40M30 10L58 36M122 12L104 36"/>
    <path class="a" d="M40 40l-8 -1M40 40l-1 -8M58 36l-8 -1M58 36l-1 -8M104 36l8 -2M104 36l0 -8"/>`,
  powodz: `
    ${[20, 44, 68, 92, 116, 140].map((x) => wagon(x, 50)).join("")}
    <path class="t" d="M4 56H156"/>
    <path class="a" d="M4 70q10 -8 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0"/>
    <path class="a t" d="M4 82q10 -6 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0"/>
    <path class="t" d="M30 10l-3 8M60 6l-3 8M96 10l-3 8M128 6l-3 8"/>`,
  dar: `
    <path d="M28 46q-22 16 -12 34q8 8 26 8q18 0 26 -8q10 -18 -12 -34Z"/>
    <path class="a" d="M28 46h28M30 46l-5 -8M54 46l5 -8"/>
    <text class="big" x="42" y="74" text-anchor="middle">1000</text>
    <text class="big a" x="84" y="70" text-anchor="middle">+</text>
    <path class="h" d="M104 52h40v34h-40Z"/>
    <path d="M104 52h40v34h-40ZM100 44h48v8h-48ZM124 44v42"/>
    <path class="a" d="M124 44q-12 -14 -18 -4q4 6 18 4q12 -14 18 -4q-4 6 -18 4"/>`,
  podatek: `
    <path d="M96 20h46q-4 28 0 56h-46q4 -28 0 -56Z"/>
    <path class="t" d="M104 32h30M104 40h26M104 48h30M104 56h18"/>
    <circle class="f" cx="134" cy="70" r="7"/>
    <path class="a t" d="M131 76l-3 9M137 76l3 9"/>
    <path d="M30 48q-22 16 -12 34q8 8 26 8q18 0 26 -8q10 -18 -12 -34Z"/>
    <path class="a" d="M30 48h28M32 48l-5 -8M56 48l5 -8"/>
    <text class="big" x="44" y="76" text-anchor="middle">2000</text>
    <text class="big a" x="83" y="72" text-anchor="middle">${M}</text>`,
  // --- sunk costs ---
  karawany: `
    <path d="M80 94V10"/>
    <path class="h" d="M10 14H76V40H10L2 27Z"/>
    <path class="a" d="M10 14H76V40H10L2 27Z"/>
    <text x="42" y="25" text-anchor="middle">Złotogród</text>
    <text class="s" x="42" y="35" text-anchor="middle">100 monet</text>
    <path class="h" d="M84 46H150L158 64L150 82H84Z"/>
    <path d="M84 46H150L158 64L150 82H84Z"/>
    <text x="117" y="57" text-anchor="middle">Srebrna</text>
    <text x="117" y="67" text-anchor="middle">Przystań</text>
    <text class="s" x="117" y="77" text-anchor="middle">50 monet</text>
    <text class="s a" x="121" y="94" text-anchor="middle">lepszy targ</text>
    <path class="t" d="M60 94H100"/>`,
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
    <path class="f o" d="M128 28Q150 42 128 62Z"/>
    <path class="f o" d="M124 32Q108 46 124 62Z"/>
    <path class="a t" d="M88 56H98M84 64H96M90 72H100"/>
    <text class="s" x="125" y="94" text-anchor="middle">statek konkurenta</text>`,
  teatr: `
    <path class="a" d="M8 12Q38 30 68 12"/>
    <path class="a t" d="M8 12V80M68 12V80"/>
    <path class="t" d="M8 80H68"/>
    <ellipse cx="38" cy="52" rx="12" ry="15"/>
    <path d="M32 48h4M41 48h4M34 60q4 2 8 0"/>
    <text class="s a" x="56" y="34">zzz</text>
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
    <g transform="translate(26 88) scale(.68)">
      <path d="M-6 -50C-2 -74 6 -92 20 -96Q74 -104 128 -96C142 -92 150 -74 154 -50Z"/>
      <path class="t" d="M44 -100V-50M74 -102V-50M104 -100V-50"/>
      <path d="M4 -50H144L138 -30H10Z"/>
      <circle class="h" cx="36" cy="-24" r="22"/><circle class="h" cx="116" cy="-18" r="17"/>
      <path class="t" d="M36 -46V-2M14 -24H58M116 -35V-1M99 -18H133"/>
      <path d="M132 -24L192 -30"/>
    </g>
    <path class="a t" d="M4 92Q80 80 156 92"/>
    <path class="a" d="M16 18a10 10 0 1 0 8 15a8 8 0 1 1 -8 -15Z"/>`,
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
