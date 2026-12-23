/* Pure functions: random numbers, distributions, diagnostics and the algorithms. */

// Random numbers (mulberry32). Each normal draw uses exactly two uniforms, so a longer run extends a shorter one.
function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  const u = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (((t ^ (t >>> 14)) >>> 0) + 0.5) / 4294967296;
  };
  return { u, n: () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()) };
}

const sum = v => v.reduce((a, b) => a + b, 0);
const mean = v => sum(v) / v.length;
const variance = v => { const m = mean(v); return sum(v.map(x => (x - m) ** 2)) / (v.length - 1); };
const plogis = x => 1 / (1 + Math.exp(-x));
const logit = p => Math.log(p / (1 - p));
const log1pexp = x => (x > 30 ? x : Math.log1p(Math.exp(x)));
const seq = (lo, hi, n) => Array.from({ length: n }, (_, i) => lo + (hi - lo) * i / (n - 1));
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

function lgamma(x) {
  const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x, t = x + 5.5, s = 1.000000000190015;
  t -= (x + 0.5) * Math.log(t);
  for (const c of g) s += c / ++y;
  return -t + Math.log(2.5066282746310005 * s / x);
}

function betaPdf(x, a, b) {
  if (x < 0 || x > 1) return 0;
  if (x === 0) return a > 1 ? 0 : a === 1 ? b : Infinity;
  if (x === 1) return b > 1 ? 0 : b === 1 ? a : Infinity;
  return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log1p(-x) + lgamma(a + b) - lgamma(a) - lgamma(b));
}

function betaCdf(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (x > (a + 1) / (a + b + 2)) return 1 - betaCdf(1 - x, b, a);
  const front = Math.exp(a * Math.log(x) + b * Math.log1p(-x) + lgamma(a + b) - lgamma(a) - lgamma(b));
  const tiny = 1e-300;
  let c = 1, d = 1 / (1 - (a + b) * x / (a + 1)), h = d;
  for (let m = 1; m < 500; m++) {
    let k = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m));
    d = 1 / (1 + k * d || tiny); c = 1 + k / c || tiny; h *= d * c;
    k = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1));
    d = 1 / (1 + k * d || tiny); c = 1 + k / c || tiny;
    h *= d * c;
    if (Math.abs(d * c - 1) < 1e-14) break;
  }
  return front * h / a;
}

function betaInv(p, a, b) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; betaCdf(m, a, b) < p ? (lo = m) : (hi = m); }
  return (lo + hi) / 2;
}

// Draws from Beta(a, b) with a, b >= 1, as a ratio of gammas (Marsaglia & Tsang 2000)
function betaDraws(n, a, b, R) {
  const gamma = k => {
    const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) {
      const x = R.n(), v = (1 + c * x) ** 3;
      if (v > 0 && Math.log(R.u()) < x * x / 2 + d - d * v + d * Math.log(v)) return d * v;
    }
  };
  return Array.from({ length: n }, () => { const g = gamma(a); return g / (g + gamma(b)); });
}

const normPdf = (x, m = 0, s = 1) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));

function normCdf(x, m = 0, s = 1) {
  const z = (x - m) / s / Math.SQRT2, a = Math.abs(z), t = 1 / (1 + 0.5 * a);
  const p = [-1.26551223, 1.00002368, 0.37409196, 0.09678418, -0.18628806, 0.27886807, -1.13520398, 1.48851587, -0.82215223, 0.17087277];
  const e = t * Math.exp(-a * a + p.reduceRight((acc, c) => acc * t + c, 0));
  return z >= 0 ? 1 - e / 2 : e / 2;
}

function normInv(p) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const tail = q => (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  if (p < 0.02425) return tail(Math.sqrt(-2 * Math.log(p)));
  if (p > 0.97575) return -tail(Math.sqrt(-2 * Math.log(1 - p)));
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

// Normalise a log density on an even grid. Returns the curve plus helpers for exact answers.
function gridDensity(logf, lo, hi, n = 2001) {
  const x = seq(lo, hi, n), lp = x.map(logf), top = Math.max(...lp), h = (hi - lo) / (n - 1);
  const w = lp.map((l, i) => Math.exp(l - top) * (i === 0 || i === n - 1 ? 0.5 : 1));
  const z = sum(w) * h, y = lp.map(l => Math.exp(l - top) / z);
  const expect = f => sum(x.map((v, i) => (w[i] ? f(v) * w[i] : 0))) * h / z;
  const quantile = p => { let c = 0; for (let i = 0; i < n; i++) { c += w[i] * h / z; if (c >= p) return x[i]; } return hi; };
  return { x, y, points: x.map((v, i) => [v, y[i]]), expect, quantile, mean: expect(v => v) };
}

// P(X > Y) for independent X ~ Beta(a, b) and Y ~ Beta(c, d), all above 1
const betaBeats = (a, b, c, d) => gridDensity(x => Math.log(betaPdf(x, a, b)), 0, 1).expect(x => betaCdf(x, c, d));

function histogram(v, lo, hi, bins) {
  const h = (hi - lo) / bins, k = new Array(bins).fill(0);
  for (const x of v) { const i = Math.floor((x - lo) / h); if (i >= 0 && i < bins) k[i]++; }
  return k.map((c, i) => [lo + i * h, lo + (i + 1) * h, c / (v.length * h)]);
}

// Diagnostics, same formulas as the R package posterior (Vehtari et al. 2021) ----
function autocov(v, lag) {
  const m = mean(v); let s = 0;
  for (let i = 0; i + lag < v.length; i++) s += (v[i] - m) * (v[i + lag] - m);
  return s / v.length;
}
function acf(v, maxLag) {
  const c0 = autocov(v, 0);
  return Array.from({ length: Math.min(maxLag, v.length - 2) + 1 }, (_, l) => [l, c0 ? autocov(v, l) / c0 : 1]);
}
const splitChains = ch => {
  const n = ch[0].length, h = Math.floor(n / 2);
  return [...ch.map(c => c.slice(0, h)), ...ch.map(c => c.slice(n - h))];
};
function zScale(ch) {
  const all = ch.flat(), idx = all.map((_, i) => i).sort((i, j) => all[i] - all[j]), z = new Array(all.length);
  for (let i = 0; i < idx.length;) {
    let j = i; while (j + 1 < idx.length && all[idx[j + 1]] === all[idx[i]]) j++;
    const q = normInv(((i + j) / 2 + 1 - 3 / 8) / (all.length + 1 - 3 / 4));
    for (; i <= j; i++) z[idx[i]] = q;
  }
  const n = ch[0].length;
  return ch.map((_, k) => z.slice(k * n, (k + 1) * n));
}
function rhatBasic(ch) {
  const n = ch[0].length, W = mean(ch.map(variance)), B = n * variance(ch.map(mean));
  return W > 0 ? Math.sqrt((B / W + n - 1) / n) : NaN;
}
function essBasic(ch) {
  const m = ch.length, n = ch[0].length, cache = [];
  const centred = ch.map(c => { const u = mean(c); return Float64Array.from(c, v => v - u); });
  const ac = l => {
    if (cache[l] == null) { let s = 0; for (const c of centred) for (let i = 0; i + l < n; i++) s += c[i] * c[i + l]; cache[l] = s / (n * m); }
    return cache[l];
  };
  if (n < 3 || !(ac(0) > 1e-300)) return NaN;
  const mv = ac(0) * n / (n - 1), vp = ac(0) + (m > 1 ? variance(ch.map(mean)) : 0);
  const rho = new Array(n + 2).fill(0), r = l => 1 - (mv - ac(l)) / vp;
  let t = 0, even = 1, odd = r(1);
  rho[0] = even; rho[1] = odd;
  while (t < n - 5 && even + odd > 0) {
    t += 2; even = r(t); odd = r(t + 1);
    if (even + odd >= 0) { rho[t] = even; rho[t + 1] = odd; }
  }
  const T = t;
  if (even > 0) rho[T] = even;
  for (t = 2; t <= T - 2; t += 2)
    if (rho[t] + rho[t + 1] > rho[t - 2] + rho[t - 1]) rho[t] = rho[t + 1] = (rho[t - 2] + rho[t - 1]) / 2;
  const total = m * n, tau = -1 + 2 * sum(rho.slice(0, Math.max(T, 1))) + rho[T];
  return total / Math.max(tau, 1 / Math.log10(total));
}
const median = v => { const s = [...v].sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
const essMean = ch => essBasic(splitChains(ch));
const essBulk = ch => essBasic(zScale(splitChains(ch)));
function rhat(ch) {
  const md = median(ch.flat());
  return Math.max(rhatBasic(zScale(splitChains(ch))), rhatBasic(zScale(splitChains(ch.map(c => c.map(x => Math.abs(x - md)))))));
}

// Algorithms ----
function bayesTest(prior, sens, spec, positive = true) {
  const pd = positive ? sens : 1 - sens, ph = positive ? 1 - spec : spec;
  return prior === 0 ? 0 : pd * prior / (pd * prior + ph * (1 - prior)); // zero stays zero, even for an impossible result (0 / 0)
}

function gridPosterior(G, y, n, prior) {
  const x = seq(0, 1, G);
  const w = x.map(t => prior(t) * t ** y * (1 - t) ** (n - y)), z = sum(w);
  const p = w.map(v => (z ? v / z : 0));
  return { x, p, ok: z > 0, mean: sum(x.map((t, i) => t * p[i])), above: c => sum(p.filter((_, i) => x[i] > c + 1e-12)) };
}

function importanceSampling(logTarget, m, s, S, R) {
  const x = [], lw = [];
  for (let i = 0; i < S; i++) {
    const e = m + s * R.n();
    x.push(e); lw.push(logTarget(e) - Math.log(normPdf(e, m, s)));
  }
  const top = Math.max(...lw), w = lw.map(l => Math.exp(l - top)), z = sum(w), p = w.map(v => v / z);
  return { x, p, ess: 1 / sum(p.map(v => v * v)), max: Math.max(...p), expect: f => sum(x.map((v, i) => f(v) * p[i])) };
}

function laplaceBinomial(y, n, scale) {
  if (scale === 'theta') {
    const p = y / n;
    return y === 0 || y === n ? null : { mode: p, sd: Math.sqrt(p * (1 - p) / n) };
  }
  const p = (y + 1) / (n + 2);  // peak on the logit scale, Jacobian included
  return { mode: logit(p), sd: 1 / Math.sqrt((n + 2) * p * (1 - p)) };
}

function metropolis(logPost, start, sd, n, R) {
  const draws = [], step = {};
  let cur = start, lp = logPost(start), acc = 0;
  for (let i = 0; i < n; i++) {
    const prop = cur + sd * R.n(), u = R.u(), lq = logPost(prop), ok = Math.log(u) < lq - lp;
    if (i === n - 1) Object.assign(step, { from: cur, prop, u, ratio: Math.min(1, Math.exp(lq - lp)), ok });
    if (ok) { cur = prop; lp = lq; acc++; }
    draws.push(cur);
  }
  return { draws, accept: acc / n, step };
}

function gibbsRegression(y, x, sigma, n, start, R) {
  const J = y.length, sxx = sum(x.map(v => v * v)), a = [], b = [];
  let beta = start;
  for (let i = 0; i < n; i++) {
    const alpha = mean(y.map((v, k) => v - beta * x[k])) + sigma / Math.sqrt(J) * R.n();
    beta = sum(x.map((v, k) => v * (y[k] - alpha))) / sxx + sigma / Math.sqrt(sxx) * R.n();
    a.push(alpha); b.push(beta);
  }
  return { a, b };
}

function regressionPosterior(y, x, sigma) {
  const J = y.length, mx = mean(x), my = mean(y), s = sum(x.map(v => (v - mx) ** 2));
  const b = sum(x.map((v, i) => (v - mx) * (y[i] - my))) / s;
  const vb = sigma ** 2 / s, va = sigma ** 2 * (1 / J + mx ** 2 / s);
  return { a: my - b * mx, b, sa: Math.sqrt(va), sb: Math.sqrt(vb), rho: -mx * vb / Math.sqrt(va * vb) };
}

function hmc(logPost, grad, start, eps, L, n, R) {
  const draws = [];
  let q = start, acc = 0, last;
  for (let i = 0; i < n; i++) {
    const p0 = [R.n(), R.n()], u = R.u(), h0 = -logPost(q) + (p0[0] ** 2 + p0[1] ** 2) / 2;
    let z = q, g = grad(z), p = [p0[0] + eps / 2 * g[0], p0[1] + eps / 2 * g[1]];
    const path = [z], dh = [0];
    for (let l = 1; l <= L; l++) {
      z = [z[0] + eps * p[0], z[1] + eps * p[1]];
      g = grad(z);
      const half = [p[0] + eps / 2 * g[0], p[1] + eps / 2 * g[1]];
      dh.push(-logPost(z) + (half[0] ** 2 + half[1] ** 2) / 2 - h0);
      path.push(z);
      p = l < L ? [p[0] + eps * g[0], p[1] + eps * g[1]] : half;
    }
    const d = dh[L], ok = Number.isFinite(d) && Math.log(u) < -d;
    last = { path, dh, ok, ratio: Number.isFinite(d) ? Math.min(1, Math.exp(-d)) : 0, from: q };
    if (ok) { q = z; acc++; }
    draws.push(q);
  }
  return { draws, accept: acc / n, last };
}

function shrink(tau, y, se) {
  const w = se.map(s => 1 / (s * s + tau * tau)), W = sum(w), mu = sum(w.map((v, i) => v * y[i])) / W;
  const gamma = se.map(s => tau * tau / (tau * tau + s * s));
  return {
    mu, gamma,
    theta: gamma.map((g, i) => g * y[i] + (1 - g) * mu),
    v: gamma.map((g, i) => g * se[i] ** 2 + (1 - g) ** 2 / W),
  };
}
function logPostTau(tau, y, se) {
  const v = se.map(s => s * s + tau * tau), W = sum(v.map(x => 1 / x)), mu = sum(v.map((x, i) => y[i] / x)) / W;
  return -0.5 * (tau / 10) ** 2 - 0.5 * Math.log(W) - 0.5 * sum(v.map((x, i) => Math.log(x) + (y[i] - mu) ** 2 / x));
}
function hierarchicalBayes(y, se) {
  const taus = Array.from({ length: 800 }, (_, i) => 0.025 + 0.05 * i), lp = taus.map(t => logPostTau(t, y, se));
  const top = Math.max(...lp), w = lp.map(l => Math.exp(l - top)), W = sum(w), pr = w.map(v => v / W);
  const fits = taus.map(t => shrink(t, y, se)), avg = f => sum(fits.map((o, k) => pr[k] * f(o)));
  const theta = y.map((_, i) => avg(o => o.theta[i]));
  return {
    theta, mu: avg(o => o.mu), gamma: y.map((_, i) => avg(o => o.gamma[i])),
    sd: y.map((_, i) => Math.sqrt(avg(o => o.v[i] + o.theta[i] ** 2) - theta[i] ** 2)),
    tau: sum(taus.map((t, k) => t * pr[k])), curve: taus.map((t, k) => [t, pr[k] / 0.05]),
  };
}

// Case data shared by the pages and the tests ----
const KASUS = {
  antre: [4, 7, 3, 6, 5, 8, 4],
  pupuk: [20, 25, 30, 35, 40, 45, 50, 55],
  hasil: [41.2, 41.0, 47.1, 46.3, 53.4, 51.2, 58.0, 57.3],
  dosis: [-0.86, -0.3, -0.05, 0.73], mati: [0, 1, 3, 5], ekor: 5,
  kec: ['Sukamaju', 'Mekarsari', 'Harapan', 'Tanjung', 'Cempaka', 'Rawa Indah', 'Bukit Raya', 'Muara', 'Lestari', 'Padang Luas'],
  kecN: [12, 15, 20, 25, 40, 60, 80, 120, 150, 200],
  kecY: [33.3, 6.7, 25.0, 8.0, 20.0, 11.7, 17.5, 13.3, 18.7, 10.5],
  kecSe: [10.2, 9.1, 7.9, 7.1, 5.6, 4.6, 4.0, 3.2, 2.9, 2.5],
};
const lpKlinik = e => 9 * e - 12 * log1pexp(e) - e * e / 2;
const lpAntre = l => (l <= 0 ? -Infinity : sum(KASUS.antre) * Math.log(l) - KASUS.antre.length * l - Math.log(l) - 0.5 * ((Math.log(l) - Math.log(4)) / 0.5) ** 2);
const lpHama = ([a, b]) => sum(KASUS.dosis.map((x, i) => KASUS.mati[i] * (a + b * x) - KASUS.ekor * log1pexp(a + b * x))) - a * a / 8 - b * b / 200;
const gradHama = ([a, b]) => {
  const r = KASUS.dosis.map((x, i) => KASUS.mati[i] - KASUS.ekor * plogis(a + b * x));
  return [sum(r) - a / 4, sum(r.map((v, i) => v * KASUS.dosis[i])) - b / 100];
};
const lpTimbang = d => t => [50 - d / 2, 50 + d / 2].reduce((l, y) => l + Math.log(0.98 * normPdf(y, t, 1) + 0.02 * normPdf(y, t, 15)), -0.5 * ((t - 50) / 10) ** 2);
