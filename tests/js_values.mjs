// Prints results from src/math.js as JSON, so check.R can compare them with R. Adds the R code that src/runr.js runs first.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/math.js', import.meta.url), 'utf8'), runr = readFileSync(new URL('../src/runr.js', import.meta.url), 'utf8');
const out = new Function(`${src}
  const K = KASUS, prior = t => (t < 0.5 ? 0 : 1), R = rng(7);
  const chains = [44, 48, 52, 56].map((s, i) => metropolis(lpTimbang(8), s, 1, 1501, rng(i + 1)).draws);
  const ar = metropolis(lpAntre, 10, 1, 3000, rng(3)).draws;
  const q = [0.3, 4], e = 1e-5, sampleG = gibbsRegression(K.hasil, K.pupuk, 3, 40000, 0, rng(2)).b.slice(500);
  const sampleH = hmc(lpHama, gradHama, [0, 5], 0.6, 12, 20000, rng(2));
  const hb = hierarchicalBayes(K.kecY, K.kecSe);
  const undian = betaDraws(40000, 11, 19, rng(3));
  const is = importanceSampling(lpKlinik, 0.7, 0.8, 50000, rng(5));
  const weeks = (clumped, centre, width) => { const q = countPosterior(countModel(K.pekan, clumped), centre, width); return [q.over(5), q.emptyFrom(6), q.busiestFrom(9)]; };
  const spread = f => { const r = rng(9), v = Array.from({ length: 60000 }, () => f(r)); return [mean(v), variance(v)]; };
  const shared = sharedProblem(9, 20, 0.3, 60000, 4);
  return {
    bayes: [bayesTest(0.02, 0.9, 0.92), bayesTest(0.02, 0.9, 0.92, false)], bayes_zero: [bayesTest(0, 0.9, 1), bayesTest(0, 1, 0.9, false)],
    beta: [betaPdf(0.3, 11, 19), betaCdf(0.3, 11, 19), betaInv(0.025, 11, 19), betaInv(0.975, 11, 19), betaCdf(0.02, 0.5, 30), betaCdf(0.9, 200, 14)],
    beats: [betaBeats(11, 19, 14, 36), betaBeats(11, 19, 22, 28)], beta_draws: [mean(undian), Math.sqrt(variance(undian)), mean(undian.map(t => +(t > 0.3)))],
    norm: [normCdf(1.3), normCdf(-2.4), normInv(0.001), normInv(0.37), normInv(0.99)],
    grid: [5, 11, 21, 101, 10001].flatMap(G => { const g = gridPosterior(G, 6, 9, prior); return [g.mean, g.above(0.8)]; }),
    is_exact: gridDensity(lpKlinik, -10, 10).expect(plogis), is_estimate: is.expect(plogis),
    laplace: [laplaceBinomial(2, 20, 'theta'), laplaceBinomial(2, 20, 'logit')].flatMap(l => [l.mode, l.sd]),
    antre_exact: gridDensity(lpAntre, 0.001, 30, 6001).mean, antre_draws: mean(metropolis(lpAntre, 5, 2, 60000, rng(4)).draws),
    chains, rhat: rhat(chains), ess_bulk: essBulk(chains), ar, ess_ar: essMean([ar]), acf_ar: acf(ar, 5).map(d => d[1]),
    reg: Object.values(regressionPosterior(K.hasil, K.pupuk, 3)), gibbs: [mean(sampleG), Math.sqrt(variance(sampleG))],
    grad: gradHama(q), grad_num: [(lpHama([q[0] + e, q[1]]) - lpHama([q[0] - e, q[1]])) / (2 * e), (lpHama([q[0], q[1] + e]) - lpHama([q[0], q[1] - e])) / (2 * e)],
    hmc: [mean(sampleH.draws.map(d => d[0])), mean(sampleH.draws.map(d => d[1]))], hmc_accept: sampleH.accept,
    timbang: gridDensity(lpTimbang(14), 0, 100, 20001).expect(t => (t > 50 ? 1 : t === 50 ? 0.5 : 0)),
    gamma: [0.2, 0.7, 5].flatMap(k => spread(r => gammaDraw(k, r))), count: [[2, Infinity], [2, 0.5], [60, Infinity], [900, Infinity]].flatMap(a => spread(r => countDraw(...a, r))),
    weeks_poisson: weeks(false, 3, 1), weeks_clumped: weeks(true, 3, 1), weeks_vague: [weeks(false, 3, 10), weeks(true, 3, 10)], weeks_moved: [weeks(false, 9, 1), weeks(true, 0.5, 0.1)],
    shared_exact: shared.exact, shared_laplace: shared.laplace.p, shared_grid: shared.grid.p, shared_drawn: [shared.direct.p, shared.importance.p, shared.metropolis.p, shared.hmc.p], shared_error: [shared.direct.se, shared.importance.se],
    hb: hb.theta, hb_sd: hb.sd, hb_tau: hb.tau,
  };`)();
process.stdout.write(JSON.stringify({ ...out, opening: new Function(`${runr}\nreturn AWAL;`)() }));
