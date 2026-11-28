// Procedural "charcoal on paper" drawings for the Sahkō emblem study. Deterministic jitter, multiple passes per stroke,
// grain through SVG filters. Output: illustrated.svg
import fs from 'node:fs';
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const j = (a) => (rnd() - 0.5) * a;
const INK = '#1a1816';

// A rough stroke: the polyline is resampled, jittered and drawn `passes` times with varying width.
function stroke(points, { width = 9, passes = 3, jitter = 1.6, close = false, color = INK, opacity = 0.92 } = {}) {
  const out = [];
  for (let p = 0; p < passes; p++) {
    const pts = resample(points, 6).map(([x, y]) => [x + j(jitter * (1 + p * 0.4)), y + j(jitter * (1 + p * 0.4))]);
    const d = pts.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ') + (close ? ' Z' : '');
    const w = width * (0.75 + rnd() * 0.5) * (p === 0 ? 1 : 0.7);
    out.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${w.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" opacity="${(opacity - p * 0.18).toFixed(2)}"/>`);
  }
  return out.join('');
}
function resample(points, step) {
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1], [x1, y1] = points[i];
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 1; k <= n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  }
  return out;
}
function circlePts(cx, cy, r, n = 40, from = 0, to = Math.PI * 2) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n; pts.push([cx + Math.cos(a) * r * (1 + j(0.03)), cy + Math.sin(a) * r * (1 + j(0.03))]); }
  return pts;
}
// Filled shape with a dry, uneven edge: several offset fills at reduced opacity.
function fill(points, { color = INK, passes = 3, jitter = 2.5, opacity = 0.96 } = {}) {
  let out = '';
  for (let p = 0; p < passes; p++) {
    const pts = resample(points, 8).map(([x, y]) => [x + j(jitter), y + j(jitter)]);
    const d = pts.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ') + ' Z';
    out += `<path d="${d}" fill="${color}" opacity="${(opacity - p * 0.12).toFixed(2)}" filter="url(#dry)"/>`;
    out += `<path d="${d}" fill="none" stroke="${color}" stroke-width="${(3 + rnd() * 3).toFixed(1)}" stroke-linejoin="round" opacity="0.8" filter="url(#wobble)"/>`;
  }
  return out;
}
// Hand-ish lettering: the serif face pushed through a displacement filter, drawn twice with a small offset.
function letters(text, x, y, size, { weight = 400, family = "'Instrument Serif', Georgia, serif", anchor = 'start', spacing = 0 } = {}) {
  return `<g filter="url(#wobble)"><text x="${x}" y="${y}" font-family="${family}" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing}" text-anchor="${anchor}" fill="${INK}" opacity="0.9">${text}</text><text x="${x + 0.8}" y="${y + 0.6}" font-family="${family}" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing}" text-anchor="${anchor}" fill="${INK}" opacity="0.6">${text}</text></g>`;
}
function paper(x, y, w, h) {
  return `<g><rect x="${x + 6}" y="${y + 8}" width="${w}" height="${h}" fill="#000" opacity="0.06"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f4f1e8"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#paperGrain)" opacity="0.35"/></g>`;
}

// ---------- Panel 1: the bag ----------
function bag(ox, oy) {
  // folded-top pouch: shoulders under the fold, a gentle belly, a block bottom with a gusset line
  const body = [[ox + 52, oy + 86], [ox + 262, oy + 80], [ox + 276, oy + 150], [ox + 282, oy + 300], [ox + 274, oy + 410], [ox + 246, oy + 420], [ox + 70, oy + 424], [ox + 40, oy + 414], [ox + 34, oy + 300], [ox + 42, oy + 150]];
  let g = `<path d="${body.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ')} Z" fill="#f7f4ec"/>`;
  g += stroke([...body, body[0]], { width: 12, passes: 3, jitter: 2.4 });
  // the fold: a heavy black bar with its two ears
  g += fill([[ox + 44, oy + 48], [ox + 272, oy + 42], [ox + 270, oy + 92], [ox + 46, oy + 98]], { passes: 3, jitter: 2.2 });
  g += stroke([[ox + 30, oy + 72], [ox + 44, oy + 70]], { width: 10, passes: 2, jitter: 1 });
  g += stroke([[ox + 272, oy + 66], [ox + 288, oy + 64]], { width: 10, passes: 2, jitter: 1 });
  // gusset: a thin line across the bottom block
  g += stroke([[ox + 56, oy + 392], [ox + 258, oy + 388]], { width: 4, passes: 2, jitter: 1.4, opacity: 0.55 });
  // the small label, lower left, as on the real bag
  const lab = [[ox + 66, oy + 252], [ox + 170, oy + 249], [ox + 172, oy + 376], [ox + 68, oy + 379]];
  g += fill(lab, { color: '#fbfaf6', passes: 1, jitter: 0, opacity: 1 });
  g += stroke([...lab, lab[0]], { width: 3.5, passes: 2, jitter: 1.2 });
  g += letters('Sahkō', ox + 78, oy + 280, 21);
  for (let i = 0; i < 6; i++) g += stroke([[ox + 78, oy + 302 + i * 11], [ox + 78 + 42 + (i % 3) * 14 + j(8), oy + 302 + i * 11 + j(1)]], { width: 2.4, passes: 1, jitter: 0.9, opacity: 0.75 });
  g += stroke([[ox + 78, oy + 366], [ox + 122, oy + 366]], { width: 2.4, passes: 1, jitter: 0.9, opacity: 0.75 });
  return `<g transform="rotate(-2.5 ${ox + 160} ${oy + 240})">${g}</g>`;
}

// ---------- Panel 2: dawn, the ō ----------
function dawn(ox, oy) {
  let g = '';
  // horizon: one long, slightly broken charcoal line
  g += stroke([[ox + 20, oy + 140], [ox + 130, oy + 136], [ox + 240, oy + 142], [ox + 320, oy + 138]], { width: 11, passes: 3, jitter: 2.4 });
  // the sun just under it: a heavy filled disc, dry at the edges
  g += fill(circlePts(ox + 168, oy + 268, 96, 72), { passes: 4, jitter: 3.2 });
  // the letter beneath, as a caption, hand-set
  g += letters('saḥar', ox + 40, oy + 410, 22, { family: "'Inter', system-ui, sans-serif", weight: 300 });
  g += letters('香', ox + 300, oy + 412, 30, { anchor: 'end', family: "'Noto Serif JP', 'Hiragino Mincho ProN', serif" });
  return g;
}

// ---------- Panel 3: the molecule (2-furfurylthiol) ----------
// furan ring: five-membered, O at the top vertex; CH2–SH chain from C2.
function molecule(ox, oy, R = 74, cx = 120, cy = 262) {
  cx += ox; cy += oy;
  const ang = (k) => -Math.PI / 2 + (k * 2 * Math.PI) / 5; // k=0 is O at top
  const V = [0, 1, 2, 3, 4].map((k) => [cx + Math.cos(ang(k)) * R, cy + Math.sin(ang(k)) * R]);
  let g = '';
  // ring edges, leaving the O vertex open (the oxygen is drawn as a small ring)
  g += stroke([V[1], V[2], V[3], V[4]], { width: 8, passes: 3, jitter: 1.8 });
  // bonds into O, stopping short of the circle
  const gapTo = (a, b, gap) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const t = (d - gap) / d; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  g += stroke([V[1], gapTo(V[1], V[0], 16)], { width: 8, passes: 3, jitter: 1.8 });
  g += stroke([V[4], gapTo(V[4], V[0], 16)], { width: 8, passes: 3, jitter: 1.8 });
  // O as an open circle
  g += stroke(circlePts(V[0][0], V[0][1], 12, 30), { width: 6, passes: 3, jitter: 1.2 });
  // the two double bonds as inner parallel strokes (C2=C3, C4=C5)
  const inner = (a, b) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; const vx = cx - mx, vy = cy - my; const L = Math.hypot(vx, vy); const ux = vx / L, uy = vy / L; const o = 13; const sh = 0.78; return [[mx + (a[0] - mx) * sh + ux * o, my + (a[1] - my) * sh + uy * o], [mx + (b[0] - mx) * sh + ux * o, my + (b[1] - my) * sh + uy * o]]; };
  g += stroke(inner(V[1], V[2]), { width: 6, passes: 2, jitter: 1.4 });
  g += stroke(inner(V[3], V[4]), { width: 6, passes: 2, jitter: 1.4 });
  // side chain from C2 (V[1]): CH2 then S then H
  const c2 = V[1];
  const ch2 = [c2[0] + 64, c2[1] - 40];
  const s = [ch2[0] + 66, ch2[1] + 30];
  g += stroke([c2, ch2, s], { width: 8, passes: 3, jitter: 1.8 });
  // S as a heavy letter, H as a short stroke after it
  // S drawn as two arcs, like a charcoal letter
  const sx = s[0] + 14, sy = s[1];
  const bez = (p0, c1, c2, p1, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0], u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1]]; });
  const sPts = [...bez([sx + 12, sy - 20], [sx - 18, sy - 24], [sx - 16, sy - 1], [sx, sy]), ...bez([sx, sy], [sx + 16, sy + 1], [sx + 18, sy + 24], [sx - 12, sy + 20]).slice(1)];
  g += stroke(sPts, { width: 7, passes: 3, jitter: 1.2 });
  g += stroke([[s[0] + 44, s[1] - 14], [s[0] + 44, s[1] + 14]], { width: 6, passes: 2, jitter: 1.2 });
  g += stroke([[s[0] + 44, s[1]], [s[0] + 66, s[1]]], { width: 6, passes: 2, jitter: 1.2 });
  g += stroke([[s[0] + 66, s[1] - 14], [s[0] + 66, s[1] + 14]], { width: 6, passes: 2, jitter: 1.2 });
  // the O written small inside its ring
  return g;
}

// ---------- clean emblem (vector, for the system) ----------
function emblemClean(ox, oy, R = 26, sw = 2.2) {
  const cx = ox, cy = oy;
  const ang = (k) => -Math.PI / 2 + (k * 2 * Math.PI) / 5;
  const V = [0, 1, 2, 3, 4].map((k) => [cx + Math.cos(ang(k)) * R, cy + Math.sin(ang(k)) * R]);
  const gapTo = (a, b, gap) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const t = (d - gap) / d; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const P = (pts) => pts.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2)).join(' ');
  const c2 = V[1], ch2 = [c2[0] + R * 0.95, c2[1] - R * 0.55], s = [ch2[0] + R * 1.0, ch2[1] + R * 0.42];
  return `<g fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">
    <path d="${P([V[1], V[2], V[3], V[4]])}"/>
    <path d="${P([V[1], gapTo(V[1], V[0], R * 0.28)])}"/><path d="${P([V[4], gapTo(V[4], V[0], R * 0.28)])}"/>
    <circle cx="${V[0][0].toFixed(2)}" cy="${V[0][1].toFixed(2)}" r="${(R * 0.2).toFixed(2)}"/>
    <path d="${P([c2, ch2, s])}"/>
    <circle cx="${s[0].toFixed(2)}" cy="${s[1].toFixed(2)}" r="${(R * 0.2).toFixed(2)}" fill="${INK}"/>
  </g>`;
}

const W = 1800, H = 1240;
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
  <filter id="dry" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.12 0.5" numOctaves="3" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 9 -3.2" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>
  <filter id="wobble" x="-10%" y="-20%" width="120%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="11" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter>
  <filter id="paperGrain"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" seed="5"/><feColorMatrix type="saturate" values="0"/></filter>
  <pattern id="paperGrainP" width="400" height="400" patternUnits="userSpaceOnUse"><rect width="400" height="400" filter="url(#paperGrain)" opacity="0.5"/></pattern>
</defs>
<rect width="${W}" height="${H}" fill="#fbfaf7"/>
`;
// three sheets, like a triptych on a wall
const sheetW = 440, sheetH = 580, top = 160, gap = 60, left = (W - (sheetW * 3 + gap * 2)) / 2;
const sx = (i) => left + i * (sheetW + gap);
svg += paper(sx(0), top, sheetW, sheetH) + paper(sx(1), top, sheetW, sheetH) + paper(sx(2), top, sheetW, sheetH);
svg = svg.replace('fill="url(#paperGrain)"', 'fill="url(#paperGrainP)"').replaceAll('fill="url(#paperGrain)" opacity="0.35"', 'fill="url(#paperGrainP)" opacity="0.35"');
svg += `<g transform="translate(${sx(0) + 60},${top + 56})">${bag(0, 0)}</g>`;
svg += `<g transform="translate(${sx(1) + 50},${top + 70})">${dawn(0, 0)}</g>`;
svg += `<g transform="translate(${sx(2) + 40},${top + 40})">${molecule(0, 0)}</g>`;
// captions under the sheets, quiet
const cap = (x, t) => `<text x="${x}" y="${top + sheetH + 44}" font-family="Inter, system-ui, sans-serif" font-size="12" letter-spacing="2" fill="#8a847a">${t}</text>`;
svg += cap(sx(0), 'THE BAG') + cap(sx(1), 'SAḤAR · 香 · DAWN') + cap(sx(2), '2-FURFURYLTHIOL · THE SMELL OF ROASTING');
// header and the clean emblem row
svg += `<text x="${W / 2}" y="88" text-anchor="middle" font-family="'Instrument Serif', Georgia, serif" font-size="54" letter-spacing="-1.5" fill="${INK}">Sahkō</text>`;
svg += `<text x="${W / 2}" y="118" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12" letter-spacing="3" fill="#8a847a">THE FRAGRANCE OF DAWN · EMBLEM STUDY</text>`;
const rowY = top + sheetH + 150;
svg += `<text x="${left}" y="${rowY - 40}" font-family="Inter, system-ui, sans-serif" font-size="12" letter-spacing="2" fill="#8a847a">THE EMBLEM, DRAWN CLEAN · FURAN RING, OXYGEN OPEN, SULPHUR SOLID</text>`;
svg += emblemClean(left + 60, rowY + 40, 34, 2.4);
svg += emblemClean(left + 210, rowY + 40, 22, 1.8);
svg += emblemClean(left + 300, rowY + 40, 14, 1.4);
svg += emblemClean(left + 360, rowY + 40, 9, 1.1);
// lockup with wordmark
svg += emblemClean(left + 520, rowY + 40, 18, 1.6);
svg += `<text x="${left + 580}" y="${rowY + 54}" font-family="'Instrument Serif', Georgia, serif" font-size="46" letter-spacing="-1.4" fill="${INK}">Sahkō</text>`;
// the letters S H O picked out of the name
svg += `<text x="${left + 900}" y="${rowY + 54}" font-family="'Instrument Serif', Georgia, serif" font-size="46" letter-spacing="-1.4" fill="#c9c2b4">S<tspan fill="#c9c2b4">a</tspan><tspan fill="${INK}">h</tspan><tspan fill="#c9c2b4">k</tspan><tspan fill="${INK}">ō</tspan></text>`;
svg = svg.replace(`font-size="46" letter-spacing="-1.4" fill="#c9c2b4">S<tspan`, `font-size="46" letter-spacing="-1.4" fill="${INK}">S<tspan`);
svg += `<text x="${left + 900}" y="${rowY + 84}" font-family="Inter, system-ui, sans-serif" font-size="12" letter-spacing="2" fill="#8a847a">S · H · O — THE ATOMS OF AROMA ARE IN THE NAME</text>`;
svg += '</svg>';
fs.writeFileSync('illustrated.svg', svg);
// standalone clean emblem file
fs.writeFileSync('sahko-emblem.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100">${emblemClean(44, 52, 30, 2.2).replaceAll(INK, 'currentColor')}</svg>`);
console.log('ok', (svg.length / 1024).toFixed(0), 'KB');
