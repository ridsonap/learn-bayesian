library(tidyverse)
library(cmdstanr)

# Data ----
df_dosis <- tibble(
  x = c(-0.86, -0.30, -0.05, 0.73),  # log dose
  n = c(5, 5, 5, 5),                 # insects per dose
  y = c(0, 1, 3, 5)                  # insects killed
)

# Log posterior and its gradient, q = c(alpha, beta) ----
log_post <- function(q) {
  eta <- q[1] + q[2] * df_dosis$x
  sum(df_dosis$y * eta - df_dosis$n * log1p(exp(eta))) - 
    q[1]^2 / (2 * 2^2) - q[2]^2 / (2 * 10^2)
}
grad <- function(q) {
  resid <- df_dosis$y - df_dosis$n * plogis(q[1] + q[2] * df_dosis$x)
  c(sum(resid) - q[1] / 2^2, sum(resid * df_dosis$x) - q[2] / 10^2)
}

# Hamiltonian Monte Carlo ----
hmc <- function(n_iter, start, eps, n_leap) {
  draws <- matrix(NA, n_iter, 2, dimnames = list(NULL, c('alpha', 'beta')))
  q <- start
  accepted <- 0

  for (i in seq_len(n_iter)) {
    p0 <- rnorm(2)  # random push
    q_new <- q
    p <- p0 + eps / 2 * grad(q_new)
    for (l in seq_len(n_leap)) {
      q_new <- q_new + eps * p
      p <- p + if (l < n_leap) eps * grad(q_new) else eps / 2 * grad(q_new)
    }
    log_ratio <- log_post(q_new) - sum(p^2) / 2 - log_post(q) + sum(p0^2) / 2
    if (is.finite(log_ratio) && log(runif(1)) < log_ratio) {
      q <- q_new
      accepted <- accepted + 1
    }
    draws[i, ] <- q
  }

  list(draws = as_tibble(draws), accept_rate = accepted / n_iter)
}

set.seed(1)
m_hmc <- hmc(n_iter = 4000, start = c(0, 5), eps = 0.6, n_leap = 12)
round(m_hmc$accept_rate, 3)

m_hmc$draws |> 
  slice_tail(n = 3500) |> 
  mutate(
    ld50 = -alpha / beta  # log dose that kills half of the insects
  ) |> 
  posterior::summarise_draws('mean', 'sd', 'ess_bulk')

# The same model in Stan, which tunes eps and path length for you ----
stan_code <- '
data {
  int<lower=0> K;
  vector[K] x;
  array[K] int n;
  array[K] int y;
}
parameters {
  real alpha;
  real beta;
}
model {
  alpha ~ normal(0, 2);
  beta ~ normal(0, 10);
  y ~ binomial_logit(n, alpha + beta * x);
}
generated quantities {
  real ld50 = -alpha / beta;
}
'

m_stan <- cmdstan_model(write_stan_file(stan_code))
fit <- m_stan$sample(
  data = c(list(K = nrow(df_dosis)), as.list(df_dosis)),
  seed = 1,
  chains = 4,
  refresh = 0,
  show_messages = FALSE
)
fit$summary(c('alpha', 'beta', 'ld50'), 'mean', 'sd', 'rhat', 'ess_bulk')
