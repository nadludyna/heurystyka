"use strict";

// Line-art illustration for every scene, in the style of the project cover.
// viewBox 0 0 160 100, ground at about y = 88.
// Classes: (default) light ink stroke, .a accent stroke, .f accent fill,
// .h hole (background fill), .t thin stroke, .d dashed.
// Paired framing scenes get unrelated pictures on purpose, so the player does
// not recognise the second version of the same problem.
const ART = {
  // --- reflection (CRT) ---
  kowal: `
    <path d="M44 58H116L108 66H94V76H102V86H58V76H66V66H54Q40 66 34 58Z"/>
    <path class="t" d="M66 70H94"/>
    <path d="M110 18L134 46"/>
    <path class="f" d="M98 26L112 12L122 22L108 36Z"/>
    <path class="a" d="M74 50l-5 -8M82 48v-10M90 50l5 -8"/>`,
  podkowy: `
    <g transform="translate(46 58) rotate(-14)"><path class="w" d="M-11 -14V0A11 11 0 0 0 11 0V-14"/><g class="n"><circle cx="-11" cy="-9" r="1.3"/><circle cx="-10" cy="3" r="1.3"/><circle cx="11" cy="-9" r="1.3"/><circle cx="10" cy="3" r="1.3"/></g></g>
    <g transform="translate(80 50)"><path class="w a" d="M-11 -14V0A11 11 0 0 0 11 0V-14"/><g class="n"><circle cx="-11" cy="-9" r="1.3"/><circle cx="-10" cy="3" r="1.3"/><circle cx="11" cy="-9" r="1.3"/><circle cx="10" cy="3" r="1.3"/></g></g>
    <g transform="translate(114 58) rotate(14)"><path class="w" d="M-11 -14V0A11 11 0 0 0 11 0V-14"/><g class="n"><circle cx="-11" cy="-9" r="1.3"/><circle cx="-10" cy="3" r="1.3"/><circle cx="11" cy="-9" r="1.3"/><circle cx="10" cy="3" r="1.3"/></g></g>
    <path class="t" d="M30 88H130"/>`,
  mech: `
    <ellipse cx="86" cy="68" rx="54" ry="19"/>
    <path class="f o" d="M86 49A54 19 0 0 1 86 87Z"/>
    <path class="a t" d="M100 60q4 -3 8 0M114 68q4 -3 8 0M100 76q4 -3 8 0"/>
    <path d="M16 84l-5 -22M21 84v-26M26 84l5 -20"/>
    <circle class="a" cx="126" cy="24" r="8"/>`,
  wyscig: `
    <path d="M28 88V22M132 88V22"/>
    <path class="t" d="M28 26Q80 44 132 26"/>
    <path class="f" d="M42 30l4 10l4 -8ZM62 35l4 10l4 -9ZM84 36l4 10l4 -10ZM106 34l4 10l4 -9Z"/>
    <path d="M132 22h22v14h-22"/>
    <path class="f" d="M132 22h7v7h-7ZM146 22h8v7h-8ZM139 29h7v7h-7Z"/>
    <path class="t d" d="M8 80H152"/>`,
  owce: `
    <path d="M56 66a8 8 0 0 1 2 -14a9 9 0 0 1 14 -8a9 9 0 0 1 16 0a9 9 0 0 1 14 8a8 8 0 0 1 2 14a8 8 0 0 1 -14 6a9 9 0 0 1 -18 0a8 8 0 0 1 -16 -6Z"/>
    <ellipse class="f" cx="54" cy="62" rx="7" ry="9" transform="rotate(-20 54 62)"/>
    <path class="a" d="M50 54l-8 -2"/>
    <path d="M64 72v14M74 74v12M90 74v12M98 72v14"/>
    <path class="t" d="M118 60v28M134 60v28M150 60v28M112 68h44M112 80h44"/>`,
  dol: `
    <ellipse class="h" cx="66" cy="80" rx="36" ry="9"/>
    <path class="f o" d="M102 84Q118 56 140 84Z"/>
    <path d="M110 20L124 66M103 22h14"/>
    <path class="f" d="M118 62l12 -4l6 14l-12 5Z"/>`,
  // --- anchoring ---
  dywan: `
    <path d="M22 86L38 62H118L106 86Z"/>
    <path class="a t" d="M48 74l12 -8l12 8l-12 8ZM76 74l12 -8l12 8l-12 8Z"/>
    <path class="t" d="M22 86l-4 4M26 80l-4 4M30 74l-4 4M34 68l-4 4"/>
    <ellipse class="h" cx="124" cy="72" rx="10" ry="15"/>
    <ellipse class="a" cx="124" cy="72" rx="4" ry="6"/>
    <path class="t" d="M118 62h6M106 86h18"/>`,
  kon: `
    <path d="M58 88Q54 60 62 34Q70 20 86 22L98 30Q108 44 114 60Q114 68 106 70Q98 71 92 63L86 56Q82 72 86 88Z"/>
    <path class="a" d="M62 34Q52 48 54 66M66 30Q58 42 60 56"/>
    <path d="M80 23l3 -11l6 13"/>
    <circle class="f" cx="88" cy="38" r="2.6"/>
    <path class="t" d="M104 66l3 -3"/>`,
  pierscien: `
    <ellipse class="w" cx="80" cy="64" rx="24" ry="11"/>
    <path class="f" d="M70 52L76 40H84L90 52L80 60Z"/>
    <path class="a t" d="M108 30v10M103 35h10M50 36v8M46 40h8"/>
    <path class="t" d="M38 88Q80 76 122 88"/>`,
  // --- loss aversion (bets) ---
  karczma: `
    <path d="M34 62h24v24h-24ZM34 62l8 -8h24l-8 8M58 62l8 -8v24l-8 8"/>
    <g class="f"><circle cx="40" cy="68" r="2"/><circle cx="46" cy="74" r="2"/><circle cx="52" cy="80" r="2"/></g>
    <g transform="translate(78 70) rotate(12)"><path d="M0 0h16v16h-16Z"/><circle class="f" cx="8" cy="8" r="2"/></g>
    <path d="M108 50h26v36h-26ZM134 58q12 0 12 12q0 10 -12 10"/>
    <path class="f o" d="M106 50q4 -9 11 -4q6 -9 13 0q7 -4 7 4Z"/>`,
  najemnik: `
    <path class="w" d="M70 30V86"/>
    <path d="M58 40h24M70 30v-10"/>
    <circle class="f" cx="70" cy="17" r="3.5"/>
    <path class="t d" d="M90 80Q96 30 118 26"/>
    <ellipse class="f" cx="122" cy="24" rx="9" ry="4" transform="rotate(-20 122 24)"/>`,
  przewoznik: `
    <path d="M38 64H122L110 80H50Z"/>
    <path d="M100 64L116 20"/>
    <path class="a" d="M44 64V50M40 50h8v6h-8Z"/>
    <path class="a t" d="M8 86q10 -6 20 0t20 0t20 0t20 0t20 0t20 0t20 0"/>
    <path class="t" d="M18 94q10 -5 20 0t20 0t20 0t20 0t20 0t20 0"/>`,
  pogoda: `
    <path d="M32 48a12 12 0 0 1 10 -16a14 14 0 0 1 26 -4a11 11 0 0 1 14 12a9 9 0 0 1 -2 16H38a8 8 0 0 1 -6 -8Z"/>
    <path class="a" d="M42 66l-3 8M54 66l-3 8M66 66l-3 8M48 78l-3 8M60 78l-3 8"/>
    <circle class="f" cx="118" cy="44" r="12"/>
    <path d="M118 22v-6M118 72v-6M96 44h-6M146 44h-6M102 28l-4 -4M134 60l4 4M134 28l4 -4M102 60l-4 4"/>
    <path class="t d" d="M86 20V88"/>`,
  brama: `
    <path d="M30 88V34h8v-6h8v6h8v-6h8v6h4V88M94 88V34h4v-6h8v6h8v-6h8v6h8V88"/>
    <path d="M66 50h28M66 88V64Q80 48 94 64V88"/>
    <path class="h" d="M70 88V66Q80 54 90 66V88Z"/>
    <path class="a t" d="M74 60V88M80 56V88M86 60V88M70 72h20M70 80h20"/>
    <path class="a" d="M46 46v8M114 46v8"/>`,
  // --- framing (pairs drawn differently on purpose) ---
  zaraza: `
    <path d="M50 64h50q0 22 -25 22q-25 0 -25 -22Z"/>
    <path class="w" d="M88 64L112 32"/>
    <path class="a" d="M36 60q-10 -20 4 -36M36 40q-10 -2 -12 -10M38 50q8 -6 14 -4M40 32q6 -6 12 -2"/>
    <path class="t" d="M34 88H116"/>`,
  glod: `
    <path d="M40 60h72q0 26 -36 26q-36 0 -36 -26Z"/>
    <path class="t" d="M46 68h60"/>
    <path d="M118 84L140 50"/>
    <ellipse class="f" cx="143" cy="45" rx="5" ry="8" transform="rotate(34 143 45)"/>
    <path class="t" d="M30 88H124"/>`,
  napad: `
    <circle cx="70" cy="62" r="24"/>
    <circle class="f" cx="70" cy="62" r="4"/>
    <path class="t" d="M70 38V86M46 62H94M53 45l34 34M53 79l34 -34"/>
    <path d="M86 52L122 24M100 70L136 52"/>
    <path class="a" d="M122 24l-1 -9M122 24l9 2M116 29l-1 -9M116 29l9 2M136 52l2 -9M136 52l7 6M130 55l2 -9M130 55l7 6"/>`,
  powodz: `
    <path d="M68 40q-7 16 0 32h24q7 -16 0 -32Z"/>
    <path class="t" d="M64 48h32M64 64h32"/>
    <path class="a" d="M6 72q12 -10 24 0t24 0M106 72q12 -10 24 0t24 0"/>
    <path class="a" d="M8 82q12 -8 24 0t24 0t24 0t24 0t24 0t24 0"/>
    <path class="t" d="M14 92q12 -6 24 0t24 0t24 0t24 0t24 0"/>
    <path class="a t" d="M30 20l-3 8M44 14l-3 8M118 18l-3 8M132 24l-3 8"/>`,
  dar: `
    <path d="M62 44q-24 18 -12 38q10 8 30 8q20 0 30 -8q12 -20 -12 -38Z"/>
    <path class="a" d="M62 44h36M64 44l-6 -9M96 44l6 -9M80 44v-10"/>
    <g class="f"><ellipse cx="128" cy="84" rx="10" ry="4"/><ellipse cx="128" cy="78" rx="10" ry="4"/><ellipse cx="130" cy="72" rx="10" ry="4"/></g>`,
  podatek: `
    <path d="M44 26h70q-6 28 0 56h-70q6 -28 0 -56Z"/>
    <path class="t" d="M56 38h44M56 46h40M56 54h44M56 62h28"/>
    <circle class="f" cx="104" cy="76" r="9"/>
    <path class="a" d="M100 84l-4 12M108 84l4 12"/>`,
  // --- sunk cost ---
  karawany: `
    <g transform="translate(10 86) scale(.52)">
      <path d="M-6 -50C-2 -74 6 -92 20 -96Q74 -104 128 -96C142 -92 150 -74 154 -50Z"/>
      <path class="t" d="M44 -100V-50M74 -102V-50M104 -100V-50"/>
      <path d="M4 -50H144L138 -30H10Z"/>
      <circle class="h" cx="36" cy="-24" r="22"/><circle class="h" cx="116" cy="-18" r="17"/>
      <path class="t" d="M36 -46V-2M14 -24H58M116 -35V-1M99 -18H133"/>
      <path d="M132 -24L192 -30"/>
    </g>
    <path d="M138 88V38"/>
    <path class="a" d="M120 44h24l6 5l-6 5h-24ZM156 60h-24l-6 5l6 5h24Z"/>`,
  statek: `
    <path d="M36 62H124L112 78H48Z"/>
    <path d="M84 62V16"/>
    <path class="f o" d="M86 20Q112 34 86 56Z"/>
    <path class="a t" d="M40 62L50 30L60 62M44 50H56M46 40H54"/>
    <path class="t" d="M10 86q10 -5 20 0t20 0t20 0t20 0t20 0t20 0t20 0"/>`,
  teatr: `
    <path class="a" d="M6 8Q40 30 74 8M86 8Q120 30 154 8"/>
    <path class="a t" d="M6 8V88M154 8V88"/>
    <ellipse cx="66" cy="56" rx="17" ry="21"/>
    <path d="M58 50q2 -3 5 0M70 50q2 -3 5 0M58 64q8 8 16 0"/>
    <g transform="rotate(12 100 60)">
      <ellipse class="f o" cx="100" cy="60" rx="17" ry="21"/>
      <ellipse cx="100" cy="60" rx="17" ry="21"/>
      <path d="M92 54q2 3 5 0M104 54q2 3 5 0M92 72q8 -8 16 0"/>
    </g>`,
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
