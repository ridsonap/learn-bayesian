# Compares the JavaScript in the page with independent results in R.
# Run from the project folder: Rscript tests/check.R
suppressMessages(library(posterior))
js <- jsonlite::fromJSON(paste(system2('node', 'tests/js_values.mjs', stdout = TRUE), collapse = ''))
failed <- 0
check <- function(name, js, r, tol) {
  ok <- length(js) == length(r) && isTRUE(all(abs(js - r) <= tol)) # NaN counts as a failure
  cat(if (ok) 'ok  ' else 'FAIL', name, if (!ok) paste('\n  js', toString(signif(js, 6)), '\n  r ', toString(signif(r, 6))), '\n')
  if (!ok) failed <<- failed + 1
}
integral <- function(f, lo, hi) integrate(f, lo, hi, rel.tol = 1e-10, subdivisions = 2000)$value

check('bayes', js$bayes, c(.018 / (.018 + .08 * .98), .002 / (.002 + .92 * .98)), 1e-12)
check('bayes, prior of zero', js$bayes_zero, c(0, 0), 0)
check('beta', js$beta, c(dbeta(.3, 11, 19), pbeta(.3, 11, 19), qbeta(c(.025, .975), 11, 19), pbeta(.02, .5, 30), pbeta(.9, 200, 14)), 1e-8)
beats <- \(a, b, c, d) integral(\(x) dbeta(x, a, b) * pbeta(x, c, d), 0, 1)
check('two villages, exact', js$beats, c(beats(11, 19, 14, 36), beats(11, 19, 22, 28)), 1e-7)
check('beta draws', js$beta_draws, c(11 / 30, sqrt(11 * 19 / (30^2 * 31)), pbeta(.3, 11, 19, lower.tail = FALSE)), .006)
check('normal', js$norm, c(pnorm(c(1.3, -2.4)), qnorm(c(.001, .37, .99))), 2e-7)
grid <- unlist(lapply(c(5, 11, 21, 101, 10001), \(g) {
  x <- seq(0, 1, length.out = g)
  p <- (x >= .5) * dbinom(6, 9, x)
  p <- p / sum(p)
  c(sum(x * p), sum(p[x > .8 + 1e-12]))
}))
check('grid', js$grid, grid, 1e-9)
f <- \(e) dbinom(9, 12, plogis(e)) * dnorm(e)
is_exact <- integral(\(e) plogis(e) * f(e), -10, 10) / integral(f, -10, 10)
check('importance, exact', js$is_exact, is_exact, 1e-6)
check('importance, sampled', js$is_estimate, is_exact, .003)
check('laplace', js$laplace, c(.1, sqrt(.1 * .9 / 20), qlogis(3 / 22), 1 / sqrt(22 * 3 / 22 * 19 / 22)), 1e-9)
y <- c(4, 7, 3, 6, 5, 8, 4)
f <- Vectorize(\(l) prod(dpois(y, l)) * dlnorm(l, log(4), .5))
antre <- integral(\(l) l * f(l), 0, 30) / integral(f, 0, 30)
check('metropolis, exact', js$antre_exact, antre, 1e-4)
check('metropolis, sampled', js$antre_draws, antre, .05)
ch <- t(js$chains)
check('rhat = posterior::rhat', js$rhat, rhat(ch), 1e-6)
check('ess_bulk = posterior::ess_bulk', js$ess_bulk, ess_bulk(ch), 1e-3)
check('ess = posterior::ess_mean', js$ess_ar, ess_mean(js$ar), 1e-3)
check('acf = stats::acf', js$acf_ar, acf(js$ar, 5, plot = FALSE)$acf[, 1, 1], 1e-9)
x <- seq(20, 55, 5)
hasil <- c(41.2, 41, 47.1, 46.3, 53.4, 51.2, 58, 57.3)
V <- 9 * solve(crossprod(cbind(1, x)))
b <- coef(lm(hasil ~ x))
check('regression posterior', js$reg, c(b, sqrt(diag(V)), cov2cor(V)[1, 2]), 1e-9)
check('gibbs, sampled', js$gibbs, c(b[2], sqrt(V[2, 2])), .01)
check('hmc gradient', js$grad, js$grad_num, 1e-6)
g <- expand.grid(a = seq(-6, 8, .02), b = seq(-20, 60, .1))
lp <- -g$a^2 / 8 - g$b^2 / 200
for (i in 1:4) lp <- lp + dbinom(c(0, 1, 3, 5)[i], 5, plogis(g$a + g$b * c(-.86, -.3, -.05, .73)[i]), log = TRUE)
p <- exp(lp - max(lp))
check('hmc, sampled', js$hmc, c(sum(g$a * p), sum(g$b * p)) / sum(p), c(.05, .25))
check('two scales, symmetric', js$timbang, .5, 1e-9)
check('gamma draws', js$gamma, c(.2, .2, .7, .7, 5, 5), c(.008, .02, .015, .04, .04, .16))
check('count draws', js$count, c(2, 2, 2, 2 + 4 / .5, 60, 60, 900, 900), c(.03, .06, .06, .8, .2, 1.6, .6, 25))
y <- c(0, 2, 0, 7, 0, 1, 0, 0, 9, 1, 4, 0)
weeks <- \(clumped, centre, width) {
  g <- expand.grid(l = exp(seq(-7, 7, .04)), k = if (clumped) exp(seq(-6, 7, .08)) else Inf)
  lp <- dnorm(log(g$l), log(centre), width, log = TRUE) + if (clumped) dnorm(log(g$k), log = TRUE) else 0
  for (v in y) lp <- lp + dnbinom(v, size = g$k, mu = g$l, log = TRUE)
  p <- exp(lp - max(lp))
  p <- p / sum(p)
  upto <- \(c) pnbinom(c, size = g$k, mu = g$l)
  c(sum(p * (1 - upto(5))), sum(p * pbinom(5, 12, upto(0), lower.tail = FALSE)), sum(p * (1 - upto(8)^12)))
}
check('weekly counts, Poisson', js$weeks_poisson, weeks(FALSE, 3, 1), 1e-6)
check('weekly counts, clumped', js$weeks_clumped, weeks(TRUE, 3, 1), 1e-6)
check('weekly counts, vague prior', t(js$weeks_vague), c(weeks(FALSE, 3, 10), weeks(TRUE, 3, 10)), 1e-4) # its tail runs past the grid of the page
check('weekly counts, other priors', t(js$weeks_moved), c(weeks(FALSE, 9, 1), weeks(TRUE, .5, .1)), 1e-6)
p <- pbeta(.3, 11, 19, lower.tail = FALSE)
check('shared problem, exact', js$shared_exact, p, 1e-9)
check('shared problem, Laplace', js$shared_laplace, pnorm(qlogis(.3), qlogis(11 / 30), 1 / sqrt(30 * 11 / 30 * 19 / 30), lower.tail = FALSE), 2e-7)
check('shared problem, grid', js$shared_grid, p, 1e-4)
check('shared problem, four samplers', js$shared_drawn, rep(p, 4), .012)
ratio <- integral(\(t) dbeta(t, 11, 19)^2 / dbeta(t, 2, 8) * ((t > .3) - p)^2, 0, .3) + integral(\(t) dbeta(t, 11, 19)^2 / dbeta(t, 2, 8) * ((t > .3) - p)^2, .3, 1)
check('shared problem, standard errors', js$shared_error, sqrt(c(p * (1 - p), ratio) / 60000), 1e-4)
env <- new.env()
txt <- readLines('R/10_hierarkis.R')
eval(parse(text = grep('cmdstanr', txt[seq_len(grep('^# The same model in Stan', txt) - 1)], invert = TRUE, value = TRUE)), env) |> 
  capture.output() |> suppressMessages() |> invisible()
check('hierarchical mean', js$hb, env$df_hb$hb, 1e-6)
check('hierarchical sd', js$hb_sd, env$df_hb$hb_sd, 1e-6)
check('hierarchical tau', js$hb_tau, sum(env$df_tau$tau * env$df_tau$prob), 1e-6)
# What the page runs first in the browser, tried here in a separate R
opening <- tempfile(fileext = '.R')
writeLines(c(js$opening,
  "library(tidyverse); library('posterior'); x <- 1; options(scipen = 20, pager = 'none')",
  "cat(c('package:dplyr', 'package:ggplot2', 'package:posterior') %in% search(), '\\n')",
  "bersihkan()",
  "cat(!exists('x'), getOption('scipen') == 0, !any(grepl('dplyr|ggplot2|posterior', search())), exists('bersihkan'), '\\n')",
  "?pbeta"
), opening)
out <- system2('Rscript', c('--vanilla', opening), stdout = TRUE)
check('page, library() loads the packages', as.logical(strsplit(out[1], ' ')[[1]]) + 0, rep(1, 3), 0)
check('page, the next run starts clean', as.logical(strsplit(out[2], ' ')[[1]]) + 0, rep(1, 4), 0)
check('page, help is printed as plain text', c(any(grepl('^The Beta Distribution', out)), any(grepl('\b', out, fixed = TRUE))) + 0, c(1, 0), 0)
if (failed) quit(status = 1)
