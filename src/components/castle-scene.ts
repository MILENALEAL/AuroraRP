// Cenário do castelo gerado por código: sem imagens externas, sempre igual no servidor e no navegador.
// Silhueta original inspirada em castelos góticos escoceses (não é uma reprodução de nenhuma arte oficial).

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n: number) => Math.round(n * 10) / 10;

const INK = "#0a0614"; // silhueta do castelo
const GROUND = 642; // base do castelo
const WATER = 700; // linha d'água

function stars() {
  const r = rng(7);
  let out = "";
  for (let i = 0; i < 170; i++) {
    const x = r() * 1600;
    const y = Math.pow(r(), 1.5) * 560;
    const big = r() < 0.12;
    out += `<circle class="tw" cx="${f(x)}" cy="${f(y)}" r="${f(big ? 1.5 + r() * 0.8 : 0.5 + r() * 0.7)}" fill="${big ? "#fff3cf" : "#e8dcff"}" style="animation-delay:-${f(r() * 6)}s;animation-duration:${f(3 + r() * 4)}s"/>`;
  }
  return out;
}

function ridge(seed: number, baseY: number, amp: number, fill: string, step = 32) {
  const r = rng(seed);
  const ph = r() * 10;
  let d = `M-40 ${WATER} L-40 ${baseY}`;
  for (let x = -40; x <= 1640; x += step) {
    const y = baseY - amp * (0.5 * Math.sin(x * 0.0042 + ph) + 0.32 * Math.sin(x * 0.0105 + ph * 2) + 0.18 * r());
    d += ` L${x} ${f(y)}`;
  }
  return `<path d="${d} L1640 ${WATER} Z" fill="${fill}"/>`;
}

// ───────── castelo ─────────
let winN = 0;
function win(x: number, y: number, w = 6, h = 10, arch = true) {
  const r = rng(winN++ * 977 + 13);
  if (r() < 0.22) return ""; // algumas janelas apagadas
  const d = f(r() * 5);
  const c = r() < 0.7 ? "#ffd27a" : "#ffe9b0";
  const shape = arch
    ? `M${x} ${y + h} V${y + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} V${y + h} Z`
    : `M${x} ${y}h${w}v${h}h-${w}Z`;
  return `<path class="win" d="${shape}" fill="${c}" style="animation-delay:-${d}s"/>`;
}

function crenels(x0: number, x1: number, y: number, w = 8, gap = 7, h = 9) {
  let d = "";
  for (let x = x0; x + w <= x1; x += w + gap) d += `M${x} ${y}h${w}v${-h}h${-w}Z`;
  return `<path d="${d}" fill="${INK}"/>`;
}

function tower(cx: number, w: number, top: number, roofH: number, opts: { windows?: number; round?: boolean; flag?: boolean } = {}) {
  const l = cx - w / 2;
  const r = cx + w / 2;
  let s = `<rect x="${f(l)}" y="${top}" width="${w}" height="${GROUND - top + 8}" fill="${INK}"/>`;
  // coroa saliente sob o telhado
  s += `<rect x="${f(l - 4)}" y="${top - 2}" width="${w + 8}" height="9" fill="${INK}"/>`;
  s += `<path d="M${f(l - 7)} ${top - 2} L${cx} ${top - roofH} L${f(r + 7)} ${top - 2} Z" fill="${INK}"/>`;
  if (opts.flag !== false) s += `<path d="M${cx} ${top - roofH} v-18 l11 4 l-11 4" fill="${INK}" stroke="${INK}" stroke-width="1.2"/>`;
  const n = opts.windows ?? Math.floor((GROUND - top) / 46);
  for (let i = 0; i < n; i++) s += win(cx - 3, top + 24 + i * 42, 6, 11);
  return s;
}

function viaduct(x0: number, x1: number, deckY: number, spring: number) {
  const n = Math.round((x1 - x0) / 48);
  const sp = (x1 - x0) / n;
  let s = `<rect x="${x0}" y="${deckY - 20}" width="${x1 - x0}" height="20" fill="${INK}"/>`; // galeria coberta
  s += `<path d="M${x0 - 4} ${deckY - 20} L${x0 + 40} ${deckY - 32} H${x1 - 40} L${x1 + 4} ${deckY - 20} Z" fill="${INK}"/>`;
  for (let x = x0 + 14; x < x1 - 20; x += 34) s += win(x, deckY - 15, 5, 9, false);
  for (let i = 0; i < n; i++) {
    const a = x0 + i * sp;
    const b = a + sp;
    const r = (sp - 14) / 2;
    s += `<path d="M${a} ${deckY} H${b} V${spring} L${b - 7} ${spring} A${r} ${r} 0 0 0 ${a + 7} ${spring} L${a} ${spring} Z" fill="${INK}"/>`;
    s += `<rect x="${a - 5}" y="${spring - 2}" width="14" height="${WATER - spring + 6}" fill="${INK}"/>`;
  }
  s += `<rect x="${x1 - 5}" y="${spring - 2}" width="14" height="${WATER - spring + 6}" fill="${INK}"/>`;
  return s;
}

function castle() {
  winN = 0;
  let s = "";

  // rochedo
  s += `<path d="M520 ${WATER + 6} L548 688 L572 676 L596 668 L618 652 L650 648 L700 642 L900 642 L948 650 L982 664 L1010 672 L1038 686 L1074 700 L1096 ${WATER + 6} Z" fill="${INK}"/>`;
  // pontes e aqueduto à esquerda
  s += viaduct(210, 610, 628, 668);

  // torres atrás (mais altas primeiro, para os blocos ficarem na frente)
  s += tower(806, 38, 292, 104, { windows: 5 }); // Torre de Astronomia
  s += tower(866, 28, 336, 92, { windows: 4 });
  s += tower(754, 26, 330, 80, { windows: 4 });
  s += tower(950, 34, 396, 78, { windows: 3 });
  s += tower(684, 30, 420, 74, { windows: 3 });
  s += tower(1006, 26, 462, 60, { windows: 2 });
  s += tower(640, 22, 488, 52, { windows: 2 });
  s += tower(778, 13, 300, 52, { windows: 0 });
  s += tower(836, 12, 312, 46, { windows: 0 });

  // corpo principal
  s += `<rect x="690" y="472" width="236" height="176" fill="${INK}"/>`;
  s += crenels(690, 926, 472);
  s += `<rect x="926" y="544" width="94" height="104" fill="${INK}"/>`;
  s += crenels(926, 1020, 544, 7, 6, 8);
  s += `<rect x="600" y="556" width="92" height="92" fill="${INK}"/>`;
  s += crenels(600, 692, 556, 7, 6, 8);

  // Salão Principal: janelas altas e acesas
  for (let i = 0; i < 6; i++) s += `<path class="win hall" d="M${712 + i * 33} 640 V560 A6.5 6.5 0 0 1 ${725 + i * 33} 560 V640 Z" fill="#ffe3a0" style="animation-delay:-${f(i * 0.7)}s"/>`;
  // janelas dos andares
  for (let row = 0; row < 3; row++) for (let col = 0; col < 8; col++) s += win(702 + col * 27, 492 + row * 24, 6, 11);
  for (let col = 0; col < 3; col++) s += win(942 + col * 26, 562, 6, 11);
  for (let col = 0; col < 3; col++) s += win(616 + col * 26, 574, 6, 11);

  // arcos da base e portão
  s += `<path d="M796 648 V620 A12 12 0 0 1 820 620 V648 Z" fill="#050309"/>`;
  s += `<path d="M797 648 V620 A11 11 0 0 1 819 620 V648 Z" fill="#ffcf70" opacity=".55" class="win"/>`;
  return s;
}

function trees(side: "l" | "r") {
  const r = rng(side === "l" ? 31 : 77);
  let s = "";
  const count = 16;
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const x = side === "l" ? -30 + t * 360 + r() * 30 : 1630 - t * 360 - r() * 30;
    const h = 130 + (1 - t) * 210 * (0.6 + r() * 0.6);
    const w = 34 + h * 0.2;
    const base = 905;
    let d = `M${f(x - w / 2)} ${base}`;
    const tiers = 6;
    for (let k = 0; k < tiers; k++) {
      const yy = base - (h * (k + 1)) / tiers;
      const ww = (w / 2) * (1 - k / (tiers + 0.6));
      d += ` L${f(x - ww - 6)} ${f(yy + h / tiers / 3)} L${f(x - ww + 3)} ${f(yy + h / tiers / 3)}`;
    }
    d += ` L${f(x)} ${f(base - h - 14)}`;
    for (let k = tiers - 1; k >= 0; k--) {
      const yy = base - (h * (k + 1)) / tiers;
      const ww = (w / 2) * (1 - k / (tiers + 0.6));
      d += ` L${f(x + ww - 3)} ${f(yy + h / tiers / 3)} L${f(x + ww + 6)} ${f(yy + h / tiers / 3)}`;
    }
    d += ` L${f(x + w / 2)} ${base} Z`;
    s += `<path d="${d}" fill="${i % 3 === 0 ? "#0b0617" : "#070410"}"/>`;
  }
  return s;
}

function birds() {
  const flock = (x: number, y: number, n: number, cls: string, dur: number, delay: number) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const dx = i * 26;
      const dy = (i % 2) * 12 - i * 3;
      s += `<path d="M${dx} ${dy} q7 -9 14 0 q7 -9 14 0" fill="none" stroke="#06030d" stroke-width="2.2" stroke-linecap="round"/>`;
    }
    return `<g class="${cls}" style="animation-duration:${dur}s;animation-delay:-${delay}s"><g transform="translate(${x} ${y})">${s}</g></g>`;
  };
  return flock(0, 170, 5, "fly", 70, 12) + flock(0, 260, 3, "fly", 95, 50);
}

export function buildCastleScene(): string {
  const moonX = 1210;
  const moonY = 190;
  let mist = "";
  const r = rng(5);
  for (let i = 0; i < 9; i++) {
    const cx = r() * 1900 - 150;
    const cy = 600 + r() * 100;
    mist += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(180 + r() * 220)}" ry="${f(22 + r() * 26)}" fill="url(#mist)"/>`;
  }
  let sparkle = "";
  for (let i = 0; i < 16; i++) {
    const y = WATER + 10 + i * 12;
    const w = 90 - i * 3.5 + (i % 3) * 12;
    sparkle += `<rect class="shim" x="${f(moonX - w / 2 + (i % 2 ? 8 : -8))}" y="${y}" width="${f(w)}" height="2.2" rx="1" fill="#fff0c4" opacity=".35" style="animation-delay:-${f(i * 0.37)}s"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" width="100%" height="100%" role="presentation">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#04020a"/><stop offset=".28" stop-color="#0e0821"/><stop offset=".5" stop-color="#22103f"/>
    <stop offset=".66" stop-color="#46234f"/><stop offset=".78" stop-color="#7a4260"/>
  </linearGradient>
  <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#3a1e52"/><stop offset=".25" stop-color="#1a0d31"/><stop offset="1" stop-color="#05030b"/>
  </linearGradient>
  <radialGradient id="moonGlow"><stop offset="0" stop-color="#fff2c8" stop-opacity=".55"/><stop offset=".3" stop-color="#d6b8ff" stop-opacity=".18"/><stop offset="1" stop-color="#7a4cc0" stop-opacity="0"/></radialGradient>
  <radialGradient id="moon" cx=".38" cy=".35"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#ead9a6"/></radialGradient>
  <radialGradient id="castleGlow" cx=".5" cy=".6"><stop offset="0" stop-color="#ffb35a" stop-opacity=".38"/><stop offset=".5" stop-color="#b9569c" stop-opacity=".16"/><stop offset="1" stop-color="#b9569c" stop-opacity="0"/></radialGradient>
  <radialGradient id="mist"><stop offset="0" stop-color="#cdb4f0" stop-opacity=".34"/><stop offset="1" stop-color="#cdb4f0" stop-opacity="0"/></radialGradient>
  <linearGradient id="aur" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3be0c4" stop-opacity="0"/><stop offset=".5" stop-color="#7a5cff" stop-opacity=".22"/><stop offset="1" stop-color="#e06bd0" stop-opacity="0"/></linearGradient>
  <linearGradient id="fade" x1="0" y1="${WATER}" x2="0" y2="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <mask id="reflMask"><rect x="0" y="${WATER}" width="1600" height="200" fill="url(#fade)"/></mask>
  <filter id="soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="2.6"/></filter>
  <g id="castle">${castle()}</g>
</defs>

<rect width="1600" height="${WATER}" fill="url(#sky)"/>
<path d="M-100 300 C300 160 700 330 1100 190 S1500 240 1700 150 V330 C1300 380 900 250 500 400 S-50 360 -100 420 Z" fill="url(#aur)"/>
<g>${stars()}</g>

<circle cx="${moonX}" cy="${moonY}" r="260" fill="url(#moonGlow)"/>
<circle cx="${moonX}" cy="${moonY}" r="62" fill="url(#moon)"/>
<g fill="#c9b27a" opacity=".22"><circle cx="${moonX - 18}" cy="${moonY - 12}" r="11"/><circle cx="${moonX + 20}" cy="${moonY + 14}" r="8"/><circle cx="${moonX + 6}" cy="${moonY - 28}" r="5"/><circle cx="${moonX - 26}" cy="${moonY + 22}" r="6"/></g>
${birds()}

${ridge(11, 560, 120, "#2a1646", 36)}
<g class="mist mist-b">${mist}</g>
${ridge(23, 600, 90, "#1c0f35", 30)}
<ellipse cx="800" cy="560" rx="460" ry="300" fill="url(#castleGlow)"/>

<use href="#castle" />
<g class="mist mist-a">${mist}</g>
${ridge(41, 668, 46, "#0d0719", 26)}

<rect y="${WATER}" width="1600" height="200" fill="url(#lake)"/>
<g mask="url(#reflMask)" opacity=".42" filter="url(#soft)"><use href="#castle" transform="translate(0 ${WATER * 1.55}) scale(1 -0.55)"/></g>
${sparkle}
<g stroke="#e9d7ff" stroke-opacity=".12" stroke-width="1.2" fill="none">${Array.from({ length: 9 }, (_, i) => `<path class="ripple" d="M${100 + i * 170} ${728 + (i % 4) * 36} q40 -6 80 0 t80 0" style="animation-delay:-${f(i * 0.9)}s"/>`).join("")}</g>

<g>${trees("l")}</g>
<g>${trees("r")}</g>
</svg>`;
}
