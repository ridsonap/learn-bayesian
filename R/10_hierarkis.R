library(tidyverse)
library(cmdstanr)

# Data (fictional) ----
df_kec <- tibble(
  kecamatan = c('Sukamaju', 'Mekarsari', 'Harapan', 'Tanjung', 'Cempaka',
                'Rawa Indah', 'Bukit Raya', 'Muara', 'Lestari', 'Padang Luas'),
  n = c(12, 15, 20, 25, 40, 60, 80, 120, 150, 200),                       # sample size
  y = c(33.3, 6.7, 25.0, 8.0, 20.0, 11.7, 17.5, 13.3, 18.7, 10.5),       # direct estimate, %
  se = c(10.2, 9.1, 7.9, 7.1, 5.6, 4.6, 4.0, 3.2, 2.9, 2.5)              # smoothed standard error
)

# Posterior of theta for one fixed tau ----
shrink <- function(tau, y, se) {
  w <- 1 / (se^2 + tau^2)
  mu <- sum(w * y) / sum(w)
  gamma <- tau^2 / (tau^2 + se^2)  # weight given to the direct estimate
  tibble(
    theta = gamma * y + (1 - gamma) * mu,
    var = gamma * se^2 + (1 - gamma)^2 / sum(w)
  )
}

# Average over tau on a grid, prior tau ~ half-normal(0, 10) ----
log_post_tau <- function(tau, y, se) {
  w <- 1 / (se^2 + tau^2)
  mu <- sum(w * y) / sum(w)
  dnorm(tau, 0, 10, log = TRUE) - 0.5 * log(sum(w)) +
    sum(dnorm(y, mean = mu, sd = sqrt(se^2 + tau^2), log = TRUE))
}

df_tau <- tibble(tau = seq(0.025, 40, by = 0.05)) |> 
  mutate(
    lp = map_dbl(tau, \(t) log_post_tau(t, df_kec$y, df_kec$se)),
    prob = exp(lp - max(lp)),
    prob = prob / sum(prob)
  )

df_hb <- df_tau |> 
  mutate(
    fit = map(tau, \(t) shrink(t, df_kec$y, df_kec$se) |> mutate(id = row_number()))
  ) |> 
  unnest(fit) |> 
  group_by(id) |> 
  summarise(
    hb = sum(prob * theta),
    hb_sd = sqrt(sum(prob * (var + theta^2)) - hb^2)
  )

df_kec |> 
  bind_cols(select(df_hb, hb, hb_sd)) |> 
  as.data.frame() |> 
  print(digits = 3)

round(sum(df_tau$tau * df_tau$prob), 2)  # posterior mean of tau

# The same model in Stan (non-centred parameterisation) ----
stan_code <- '
data {
  int<lower=1> J;
  vector[J] y;
  vector<lower=0>[J] se;
}
parameters {
  real mu;
  real<lower=0> tau;
  vector[J] z;
}
transformed parameters {
  vector[J] theta = mu + tau * z;
}
model {
  tau ~ normal(0, 10);
  z ~ std_normal();
  y ~ normal(theta, se);
}
'

m_stan <- cmdstan_model(write_stan_file(stan_code))
fit <- m_stan$sample(
  data = list(J = nrow(df_kec), y = df_kec$y, se = df_kec$se),
  seed = 1,
  chains = 4,
  adapt_delta = 0.95,
  refresh = 0,
  show_messages = FALSE
)
fit$summary(c('mu', 'tau', 'theta'), 'mean', 'sd', 'rhat', 'ess_bulk')
