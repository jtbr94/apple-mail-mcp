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

// ---------- Panel 2: a heap of roasted beans ----------
function bean(cx, cy, r, a) {
  // an ellipse with the centre seam, rotated by a
  const pts = circlePts(0, 0, 1, 28).map(([x, y]) => { const X = x * r * 1.55, Y = y * r; return [cx + X * Math.cos(a) - Y * Math.sin(a), cy + X * Math.sin(a) + Y * Math.cos(a)]; });
  let g = fill(pts, { passes: 2, jitter: 1.2 });
  const seam = [[-r * 1.2, 0], [-r * 0.4, r * 0.18], [r * 0.4, -r * 0.18], [r * 1.2, 0]].map(([X, Y]) => [cx + X * Math.cos(a) - Y * Math.sin(a), cy + X * Math.sin(a) + Y * Math.cos(a)]);
  g += stroke(seam, { width: 3.4, passes: 1, jitter: 0.5, color: '#f4f1e8', opacity: 0.95 });
  return g;
}
function beans(ox, oy) {
  let g = '';
  // a loose heap: denser at the centre, scattered at the edges, like beans tipped from a scoop
  const cx = ox + 170, cy = oy + 290;
  for (let i = 0; i < 26; i++) {
    const t = Math.pow(rnd(), 0.55);
    const ang = rnd() * Math.PI * 2;
    const dx = Math.cos(ang) * t * 150, dy = Math.sin(ang) * t * 92 - t * 8;
    g += bean(cx + dx, cy + dy, 21 + rnd() * 6, rnd() * Math.PI);
  }
  // the shadow of the heap: a thin charcoal line beneath
  g += stroke([[cx - 170, cy + 116], [cx - 40, cy + 120], [cx + 60, cy + 117], [cx + 170, cy + 121]], { width: 4, passes: 2, jitter: 1.6, opacity: 0.5 });
  return g;
}

// ---------- Panel 3: the ō, drawn ----------
function omark(ox, oy) {
  let g = '';
  // the horizon: one long, slightly broken charcoal line
  g += stroke([[ox + 24, oy + 170], [ox + 130, oy + 166], [ox + 240, oy + 172], [ox + 316, oy + 168]], { width: 12, passes: 3, jitter: 2.6 });
  // the sun just under it: a heavy filled disc, dry at the edges
  g += fill(circlePts(ox + 170, oy + 300, 92, 72), { passes: 4, jitter: 3.2 });
  return g;
}

// ---------- clean ō mark (vector, for the system) ----------
function omarkClean(cx, cy, r, { solid = true, sw = 2 } = {}) {
  const lineW = r * 2.66, lineY = cy - r - r; // the line sits one radius above the disc and is a third longer each side
  return solid
    ? `<g fill="${INK}"><rect x="${(cx - lineW / 2).toFixed(2)}" y="${(lineY - r * 0.07).toFixed(2)}" width="${lineW.toFixed(2)}" height="${(r * 0.14).toFixed(2)}" rx="${(r * 0.07).toFixed(2)}"/><circle cx="${cx}" cy="${cy}" r="${r}"/></g>`
    : `<g fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round"><line x1="${(cx - lineW / 2).toFixed(2)}" y1="${lineY.toFixed(2)}" x2="${(cx + lineW / 2).toFixed(2)}" y2="${lineY.toFixed(2)}"/><circle cx="${cx}" cy="${cy}" r="${r}"/></g>`;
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
svg += `<g transform="translate(${sx(1) + 50},${top + 50})">${beans(0, 0)}</g>`;
svg += `<g transform="translate(${sx(2) + 50},${top + 60})">${omark(0, 0)}</g>`;
// captions under the sheets, quiet
const cap = (x, t) => `<text x="${x}" y="${top + sheetH + 44}" font-family="Inter, system-ui, sans-serif" font-size="12" letter-spacing="2" fill="#8a847a">${t}</text>`;
svg += cap(sx(0), 'THE BAG') + cap(sx(1), 'THE BEANS') + cap(sx(2), 'THE Ō');
// header and the clean emblem row
svg += `<text x="${W / 2}" y="88" text-anchor="middle" font-family="'Instrument Serif', Georgia, serif" font-size="54" letter-spacing="-1.5" fill="${INK}">Sahkō</text>`;
svg += `<text x="${W / 2}" y="118" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12" letter-spacing="3" fill="#8a847a">ILLUSTRATION STUDY</text>`;
const rowY = top + sheetH + 150;
svg += `<text x="${left}" y="${rowY - 40}" font-family="Inter, system-ui, sans-serif" font-size="12" letter-spacing="2" fill="#8a847a">THE SAME MARK, DRAWN CLEAN · SOLID FOR STAMP AND THREAD, HAIRLINE FOR WEB AND LABEL</text>`;
svg += omarkClean(left + 60, rowY + 60, 26);
svg += omarkClean(left + 160, rowY + 60, 16);
svg += omarkClean(left + 230, rowY + 60, 9);
svg += omarkClean(left + 275, rowY + 60, 5);
svg += omarkClean(left + 380, rowY + 60, 26, { solid: false, sw: 1.6 });
svg += omarkClean(left + 480, rowY + 60, 16, { solid: false, sw: 1.4 });
svg += omarkClean(left + 640, rowY + 60, 14);
svg += `<text x="${left + 690}" y="${rowY + 74}" font-family="'Instrument Serif', Georgia, serif" font-size="46" letter-spacing="-1.4" fill="${INK}">Sahkō</text>`;
svg += `<text x="${left + 900}" y="${rowY + 74}" font-family="'Instrument Serif', Georgia, serif" font-size="46" letter-spacing="-1.4" fill="#c9c2b4">Sahk<tspan fill="${INK}">ō</tspan></text>`;
svg += `<text x="${left + 900}" y="${rowY + 104}" font-family="Inter, system-ui, sans-serif" font-size="12" letter-spacing="2" fill="#8a847a">THE MARK IS THE LAST LETTER OF THE NAME</text>`;
svg += '</svg>';
fs.writeFileSync('illustrated.svg', svg);
// standalone clean emblem file

console.log('ok', (svg.length / 1024).toFixed(0), 'KB');
