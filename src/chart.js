/* A small SVG chart: named axes, legend, crosshair tooltip, keyboard reading and a table twin. */
const fmt = (x, d = 2) => (Number.isFinite(x) ? (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−') : '–');
const pct = (x, d = 1) => fmt(100 * x, d) + '%';
const auto = x => (x === 0 ? '0' : Math.abs(x) >= 1000 ? fmt(x, 0) : Math.abs(x) >= 100 ? fmt(x, 1) : Math.abs(x) >= 0.095 ? fmt(x, 2) : fmt(x, 4));

function ticksFor(lo, hi, n) {
  const raw = (hi - lo) / n, mag = 10 ** Math.floor(Math.log10(raw)), k = raw / mag;
  const step = (k < 1.5 ? 1 : k < 3.5 ? 2 : k < 7.5 ? 5 : 10) * mag, d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  const out = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-6; v += step) out.push({ v, label: fmt(Math.abs(v) < step / 1e6 ? 0 : v, d) });
  return out;
}

let chartId = 0;
const col = l => `--c:var(--${l.c || 'algo'})`;
const num = v => v.toFixed(1);

const MARK = {
  line(l, X, Y) {
    if (l.p.length < 1) return '';
    const d = 'M' + l.p.map(p => num(X(p[0])) + ' ' + num(Y(p[1]))).join('L');
    const area = l.fill ? `<path d="${d}L${num(X(l.p.at(-1)[0]))} ${num(Y(0))}L${num(X(l.p[0][0]))} ${num(Y(0))}Z" style="fill:var(--c);opacity:${l.fill}"/>` : '';
    return area + (l.areaOnly ? '' : `<path d="${d}" style="fill:none;stroke:var(--c);stroke-width:${l.sw || 2};stroke-linejoin:round;stroke-linecap:round;opacity:${l.o || 1};${l.dash ? 'stroke-dasharray:6 5' : ''}"/>`);
  },
  bars: (l, X, Y) => l.b.filter(b => b[2] > 0).map(b => `<rect x="${num(X(b[0]) + 0.75)}" y="${num(Y(b[2]))}" width="${num(Math.max(0.5, X(b[1]) - X(b[0]) - 1.5))}" height="${num(Math.max(0, Y(0) - Y(b[2])))}" style="fill:var(--c);opacity:${l.o || .3}"/>`).join(''),
  stems: (l, X, Y) => `<path d="${l.p.map(p => `M${num(X(p[0]))} ${num(Y(0))}V${num(Y(p[1]))}`).join('')}" style="stroke:var(--c);stroke-width:1.5;opacity:.45"/>` + (l.p.length <= 80 ? MARK.dots({ ...l, r: 4 }, X, Y) : ''),
  dots: (l, X, Y) => { const d = l.p.map(p => `M${num(X(p[0]))} ${num(Y(p[1]))}h0`).join(''), r = 2 * (l.r || 4); return (l.ring === false ? '' : `<path d="${d}" style="stroke:var(--bg);stroke-width:${r + 4};stroke-linecap:round"/>`) + `<path d="${d}" style="stroke:var(--c);stroke-width:${r};stroke-linecap:round;opacity:${l.o || 1}"/>`; },
  cross: (l, X, Y) => l.p.map(p => { const x = X(p[0]), y = Y(p[1]); return `<path d="M${num(x - 6)} ${num(y - 6)}l12 12m0 -12l-12 12" style="stroke:var(--c);stroke-width:3;stroke-linecap:round"/>`; }).join(''),
  segs: (l, X, Y) => `<path d="${l.p.map(s => `M${num(X(s[0]))} ${num(Y(s[1]))}L${num(X(s[2]))} ${num(Y(s[3]))}`).join('')}" style="fill:none;stroke:var(--c);stroke-width:${l.sw || 1.5};stroke-linecap:round;opacity:${l.o || 1}"/>`,
  image: (l, X, Y) => `<image href="${l.href}" x="${num(X(l.x0))}" y="${num(Y(l.y1))}" width="${num(X(l.x1) - X(l.x0))}" height="${num(Y(l.y0) - Y(l.y1))}" preserveAspectRatio="none"/>`,
  v: (l, X, Y, B) => `<path d="M${num(X(l.x))} ${B.t}V${B.b}" style="stroke:var(--c);stroke-width:1.5;stroke-dasharray:6 4"/>`,
  h: (l, X, Y, B) => `<path d="M${B.l} ${num(Y(l.y))}H${B.r}" style="stroke:var(--c);stroke-width:1.5;stroke-dasharray:6 4"/>`,
};

// The title of the x axis sits under the middle of the plot. On a narrow screen it moves aside, and a long one shrinks
function judulX(s, W) {
  const w = 7 * s.x.lab.length, k = Math.min(1, W / w), tepi = k * w / 2;
  return { x: clamp(((s.y.wide || 62) + W - 16) / 2, tepi, W - tepi), ukuran: 14 * k };
}

function drawPlot(box, s) {
  const W = box.clientWidth, H = Math.min(s.h || 300, Math.max(230, innerHeight - 110)); // lower on a phone turned sideways
  if (!W) return;
  const m = { l: s.y.wide || 62, r: 16, t: 12, b: s.x.lab ? 50 : 26 };
  if (s.y.max == null) s.y.max = 1.08 * Math.max(1e-9, ...s.layers.flatMap(l => (l.free ? [] : l.b ? l.b.map(b => b[2]) : l.p && l.t !== 'segs' ? l.p.map(p => p[1]) : [])));
  s.y.min ??= 0;
  const B = { l: m.l, r: W - m.r, t: m.t, b: H - m.b };
  const X = v => B.l + (v - s.x.min) / (s.x.max - s.x.min) * (B.r - B.l), Y = v => clamp(B.b - (v - s.y.min) / (s.y.max - s.y.min) * (B.b - B.t), -4000, 4000);
  const id = 'k' + ++chartId, xt = s.x.ticks || ticksFor(s.x.min, s.x.max, Math.max(3, Math.floor(W / 95))), yt = s.y.ticks || ticksFor(s.y.min, s.y.max, H < 200 ? 3 : 5);
  let g = '';
  for (const t of yt) g += `<path d="M${B.l} ${num(Y(t.v))}H${B.r}" style="stroke:var(--grid)"/><text class="tick" x="${B.l - 8}" y="${num(Y(t.v) + 4.5)}" text-anchor="end">${t.label}</text>`;
  let akhir = -99; // of the last label; one that would almost touch it is left out
  for (const t of xt) {
    const x = X(t.v), separuh = sum([...String(t.label)].map(c => (/\d/.test(c) ? 3.8 : 2.2)));
    if (x - separuh < akhir + 4) continue;
    akhir = x + separuh;
    g += `<text class="tick" x="${num(x)}" y="${B.b + 19}" text-anchor="middle">${t.label}</text>`;
  }
  g += `<path d="M${B.l} ${B.b}H${B.r}" style="stroke:var(--axis)"/>`;
  if (s.x.lab) { const { x, ukuran } = judulX(s, W); g += `<text class="axt" style="font-size:${num(ukuran)}px" x="${num(x)}" y="${H - 8}" text-anchor="middle">${s.x.lab}</text>`; }
  if (s.y.lab) g += `<text class="axt" transform="translate(13 ${Math.max((B.t + B.b) / 2, 3.5 * s.y.lab.length)}) rotate(-90)" text-anchor="middle">${s.y.lab}</text>`; // a long one moves down
  g += `<clipPath id="${id}"><rect x="${B.l}" y="${B.t - 6}" width="${B.r - B.l}" height="${B.b - B.t + 6}"/></clipPath><g clip-path="url(#${id})">`;
  for (const l of s.layers) g += `<g style="${col(l)}">${MARK[l.t](l, X, Y, B)}</g>`;
  g += '</g>';
  for (const l of s.layers) if (l.label) {
    const x = l.t === 'v' ? X(l.x) : l.t === 'h' ? B.r - 4 : X(l.at?.[0] ?? l.p.at(-1)[0]), y = l.t === 'v' ? B.t + 12 + 17 * (l.row || 0) : (l.t === 'h' ? Y(l.y) : Y(l.at?.[1] ?? l.p.at(-1)[1])) - 9;
    const left = l.t === 'h' || (l.t === 'v' ? x + 7.2 * l.label.length > B.r : x > (B.l + B.r) / 2 && !l.right);
    g += `<text class="mk" x="${num(x + (l.t === 'h' ? 0 : left ? -7 : 7))}" y="${num(y)}" text-anchor="${left ? 'end' : 'start'}">${l.label}</text>`;
  }
  box.querySelector('svg')?.remove();
  box.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${s.title || ''}. Sumbu X: ${s.x.lab || ''}. Sumbu Y: ${s.y.lab || ''}.">${g}<path class="hair" style="stroke:var(--muted);display:none"/></svg>`);
  box._ = { s, X, Y, B, W };
  if (box._last != null) hover(box, box._last, box._lastY);
}

const at = (p, x) => {
  if (!p.length || x < p[0][0] || x > p.at(-1)[0]) return null;
  let a = 0, b = p.length - 1;
  while (b - a > 1) { const k = (a + b) >> 1; p[k][0] <= x ? (a = k) : (b = k); }
  const w = p[b][0] === p[a][0] ? 0 : (x - p[a][0]) / (p[b][0] - p[a][0]);
  return p[a][1] * (1 - w) + p[b][1] * w;
};
const named = l => l.name && l.tip !== false;

function tipRows(s, x, y) {
  if (s.tip) return s.tip(x, y);
  const rows = [[s.x.short || s.x.lab, auto(x)]];
  for (const l of s.layers.filter(named)) {
    let v = null;
    if (l.t === 'line') v = at(l.p, x);
    else if (l.t === 'bars') v = l.b.find(b => x >= b[0] && x < b[1])?.[2];
    else if (l.t === 'stems' || l.t === 'dots') { const n = l.p.reduce((a, p) => (Math.abs(p[0] - x) < Math.abs(a[0] - x) ? p : a), l.p[0] || [NaN, NaN]); v = n[1]; }
    if (v != null) rows.push([l.name, auto(v)]);
  }
  return rows;
}

function hover(box, px, py) {
  const c = box._, tip = box.querySelector('.tip'), hair = box.querySelector('.hair');
  if (!c || !tip) return;
  if (px == null || px < c.B.l || px > c.B.r) { tip.hidden = true; if (hair) hair.style.display = 'none'; box._last = null; return; }
  box._last = px; box._lastY = py;
  const x = c.s.x.min + (px - c.B.l) / (c.B.r - c.B.l) * (c.s.x.max - c.s.x.min), y = c.s.y.min + (c.B.b - py) / (c.B.b - c.B.t) * (c.s.y.max - c.s.y.min);
  const rows = tipRows(c.s, x, y);
  if (!rows) { tip.hidden = true; return; }
  hair.style.display = ''; hair.setAttribute('d', `M${px} ${c.B.t}V${c.B.b}`);
  tip.innerHTML = rows.map(r => `${r[0]}: <b>${r[1]}</b>`).join('<br>');
  tip.hidden = false;
  const w = tip.offsetWidth;
  tip.style.left = clamp(px + 14 + w > c.W ? px - w - 14 : px + 14, 0, Math.max(0, c.W - w)) + 'px'; tip.style.top = c.B.t + 'px';
}

const KEY = {
  line: l => `<svg width="22" height="10"><path d="M1 5H21" style="stroke:var(--${l.c || 'algo'});stroke-width:${l.dash ? 2 : 3};opacity:${l.o || 1};${l.dash ? 'stroke-dasharray:5 4' : ''}"/></svg>`,
  bars: l => `<svg width="14" height="12"><rect width="14" height="12" style="fill:var(--${l.c || 'algo'});opacity:${l.o || .35}"/></svg>`,
  dots: l => `<svg width="12" height="12"><circle cx="6" cy="6" r="5" style="fill:var(--${l.c || 'algo'});opacity:${l.o || 1}"/></svg>`,
  cross: l => `<svg width="12" height="12"><path d="M2 2l8 8m0-8l-8 8" style="stroke:var(--${l.c || 'algo'});stroke-width:2.5"/></svg>`,
};
KEY.v = KEY.h = l => KEY.line({ ...l, dash: 1 }); KEY.segs = KEY.line; KEY.stems = KEY.dots; KEY.image = l => KEY.bars(l);

function tableFor(specs) {
  const s = specs[0];
  let head, rows;
  if (s.table) ({ head, rows } = s.table());
  else {
    const lines = specs.flatMap(q => q.layers.filter(named).filter(l => l.t === 'line' || l.t === 'bars').map(l => ({ ...l, name: specs.length > 1 ? q.title : l.name })));
    const other = s.layers.find(l => named(l) && (l.t === 'stems' || l.t === 'dots'));
    const read = (l, x) => (l.t === 'line' ? at(l.p, x) : l.b.find(b => x >= b[0] && x < b[1])?.[2]);
    head = [s.x.lab || 'x', ...lines.map(l => l.name)];
    rows = lines.length ? seq(s.x.min, s.x.max, 21).map(x => [auto(x), ...lines.map(l => { const v = read(l, x); return v == null ? '–' : auto(v); })]) : [];
    if (lines.length && other) { head.push(other.name); rows = other.p.slice(0, 60).map(p => [auto(p[0]), ...lines.map(l => { const v = read(l, p[0]); return v == null ? '–' : auto(v); }), auto(p[1])]); }
    if (!lines.length && other) { head = [s.x.lab, s.y.lab]; rows = other.p.slice(0, 60).map(r => r.slice(0, 2).map(auto)); }
  }
  return `<table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

const chartShell = (g, full) => `<figure class="chart${full ? ' full' : ''}"><h3>${g.judul}</h3><div class="legend"></div><div class="body"></div><p class="read"></p>${g.html ? '' : '<details><summary>Lihat angkanya dalam tabel</summary><div class="tbl"></div></details>'}</figure>`;

function renderChart(fig, g, S, R) {
  const body = fig.querySelector('.body');
  isi(fig.querySelector('.read'), typeof g.baca === 'function' ? g.baca(S, R) : g.baca);
  if (g.html) { body.innerHTML = g.html(S, R); fig.querySelector('.legend').innerHTML = g.legend || ''; return; }
  const specs = [g.spec(S, R)].flat();
  if (body.childElementCount !== specs.length) {
    body.className = 'body' + (specs.length > 1 ? ' multi' : '');
    body.innerHTML = specs.map(() => '<div class="plot" tabindex="0"><div class="tip" hidden></div></div>').join('');
    for (const box of body.children) {
      box.addEventListener('pointermove', e => { const r = box.getBoundingClientRect(); hover(box, e.clientX - r.left, e.clientY - r.top); });
      box.addEventListener('pointerleave', () => hover(box, null));
      box.addEventListener('blur', () => hover(box, null));
      box.addEventListener('keydown', e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault(); const { B } = box._;
        hover(box, clamp((box._last ?? (B.l + B.r) / 2) + (e.key === 'ArrowLeft' ? -1 : 1) * (B.r - B.l) / 60, B.l, B.r), (B.t + B.b) / 2);
      });
    }
  }
  const seen = new Set();
  fig.querySelector('.legend').innerHTML = specs.flatMap(s => s.layers).filter(l => l.name && !seen.has(l.name) && seen.add(l.name)).map(l => `<span>${KEY[l.t](l)}${l.name}</span>`).join('');
  specs.forEach((s, i) => { s.title ??= g.judul; drawPlot(body.children[i], s); });
  const det = fig.querySelector('details'), fill = () => { if (det.open) det.querySelector('.tbl').innerHTML = tableFor(specs); };
  det.ontoggle = fill; fill();
}

// Contour segments of a gridded surface (marching squares), and the levels that enclose given probabilities.
function contourSegs(z, xs, ys, lev) {
  const out = [], nx = xs.length;
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = c.map(([a, b]) => z[b * nx + a] - lev), pts = [];
    for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; if (v[k] > 0 !== v[n] > 0) { const w = v[k] / (v[k] - v[n]); pts.push(xs[c[k][0]] + w * (xs[c[n][0]] - xs[c[k][0]]), ys[c[k][1]] + w * (ys[c[n][1]] - ys[c[k][1]])); } }
    for (let k = 0; k + 3 < pts.length; k += 4) out.push(pts.slice(k, k + 4));
  }
  return out;
}
function massLevel(z, p) { const s = [...z].sort((a, b) => b - a), T = sum(s); let c = 0; for (const v of s) if ((c += v) >= p * T) return v; return 0; }
