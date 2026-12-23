library(tidyverse)

# One question for every method: P(theta > 0.30), prior Beta(2, 8), 9 of 20 households ----
a <- 2 + 9
b <- 8 + 11
cutoff <- 0.30
n_draw <- 10000
set.seed(1)

# Formula: the posterior is Beta(11, 19) ----
p_exact <- pbeta(cutoff, a, b, lower.tail = FALSE)

# Grid: prior x likelihood at many points ----
theta_grid <- seq(0, 1, length.out = n_draw)
prob_grid <- dbeta(theta_grid, 2, 8) * dbinom(9, 20, theta_grid)
prob_grid <- prob_grid / sum(prob_grid)

# Direct sampling: random numbers from the posterior itself ----
theta_direct <- rbeta(n_draw, a, b)

# Importance sampling: draw from the prior, weight by the likelihood ----
theta_is <- rbeta(n_draw, 2, 8)
weight <- dbinom(9, 20, theta_is)
weight <- weight / sum(weight)

# Log posterior and gradient on the logit scale, shared by the last three ----
log_post <- \(eta) a * eta - (a + b) * log1p(exp(eta))
grad <- \(eta) a - (a + b) * plogis(eta)

# Laplace: a normal curve at the peak ----
m_peak <- optim(
  par = 0,
  fn = \(eta) -log_post(eta),
  method = 'BFGS',
  hessian = TRUE
)
eta_sd <- sqrt(1 / m_peak$hessian[1, 1])

# Metropolis: propose a nearby point, then accept or reject ----
metropolis <- function(n_iter, prop_sd) {
  eta <- numeric(n_iter)
  current <- 0
  for (i in seq_len(n_iter)) {
    proposal <- rnorm(1, mean = current, sd = prop_sd)
    if (log(runif(1)) < log_post(proposal) - log_post(current)) current <- proposal
    eta[i] <- current
  }
  eta
}

# Hamiltonian Monte Carlo: follow the slope before accepting ----
hmc <- function(n_iter, eps, n_leap) {
  eta <- numeric(n_iter)
  q <- 0
  for (i in seq_len(n_iter)) {
    p0 <- rnorm(1)
    q_new <- q
    p <- p0 + eps / 2 * grad(q_new)
    for (l in seq_len(n_leap)) {
      q_new <- q_new + eps * p
      p <- p + if (l < n_leap) eps * grad(q_new) else eps / 2 * grad(q_new)
    }
    log_ratio <- log_post(q_new) - p^2 / 2 - log_post(q) + p0^2 / 2
    if (log(runif(1)) < log_ratio) q <- q_new
    eta[i] <- q
  }
  eta
}

# Both chains start away from the peak, so their first 100 steps are dropped ----
warmup <- 1:100
theta_metropolis <- plogis(metropolis(n_draw + 100, prop_sd = 0.9)[-warmup])
theta_hmc <- plogis(hmc(n_draw + 100, eps = 0.25, n_leap = 3)[-warmup])

# All answers side by side ----
tribble(
  ~method,       ~p_above_30,
  'formula',     p_exact,
  'grid',        sum(prob_grid[theta_grid > cutoff]),
  'direct',      mean(theta_direct > cutoff),
  'importance',  sum(weight[theta_is > cutoff]),
  'laplace',     pnorm(qlogis(cutoff), m_peak$par, eta_sd, lower.tail = FALSE),
  'metropolis',  mean(theta_metropolis > cutoff),
  'hmc',         mean(theta_hmc > cutoff)
) |>
  mutate(
    error_points = 100 * (p_above_30 - p_exact)
  ) |>
  as.data.frame() |>
  print(digits = 3)

# The four sets of draws against the exact curve ----
df_draws <- tibble(
  direct = theta_direct,
  importance = sample(theta_is, n_draw, replace = TRUE, prob = weight),
  metropolis = theta_metropolis,
  hmc = theta_hmc
) |>
  pivot_longer(
    cols = everything(),
    names_to = 'method',
    values_to = 'theta'
  )

ggplot(df_draws, aes(x = theta)) +
  geom_histogram(aes(y = after_stat(density)), bins = 50, alpha = 0.4) +
  stat_function(fun = dbeta, args = list(shape1 = a, shape2 = b)) +
  facet_wrap(~ method) +
  labs(
    x = 'Proporsi rumah tangga tanpa sanitasi layak',
    y = 'Kepadatan peluang'
  )
