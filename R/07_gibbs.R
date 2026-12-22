library(tidyverse)

# Data ----
df_panen <- tibble(
  pupuk = c(20, 25, 30, 35, 40, 45, 50, 55),                  # kg per plot
  hasil = c(41.2, 41.0, 47.1, 46.3, 53.4, 51.2, 58.0, 57.3)  # quintal per ha
)
sigma <- 3  # noise sd, assumed known

# Gibbs sampler for y = alpha + beta * x ----
gibbs <- function(y, x, sigma, n_iter, start) {
  n <- length(y)
  draws <- matrix(NA, n_iter, 2, dimnames = list(NULL, c('alpha', 'beta')))
  beta <- start

  for (i in seq_len(n_iter)) {
    # alpha given beta
    alpha <- rnorm(1, mean = mean(y - beta * x), sd = sigma / sqrt(n))
    # beta given alpha
    beta <- rnorm(1, mean = sum(x * (y - alpha)) / sum(x^2), sd = sigma / sqrt(sum(x^2)))
    draws[i, ] <- c(alpha, beta)
  }

  as_tibble(draws)
}

# Raw x versus centred x ----
set.seed(1)
x_centred <- df_panen$pupuk - mean(df_panen$pupuk)
df_raw <- gibbs(y = df_panen$hasil, x = df_panen$pupuk, sigma = sigma, n_iter = 4000, start = 0)
df_centred <- gibbs(y = df_panen$hasil, x = x_centred, sigma = sigma, n_iter = 4000, start = 0)

bind_rows(raw = df_raw, centred = df_centred, .id = 'x_scale') |> 
  group_by(x_scale) |> 
  slice_tail(n = 3500) |> 
  summarise(
    alpha = mean(alpha),
    beta_mean = mean(beta),
    beta_sd = sd(beta),
    ess_beta = posterior::ess_mean(beta)
  ) |> 
  as.data.frame() |> 
  print(digits = 3)

# 95% credible interval for the fertiliser effect ----
round(quantile(df_centred$beta, probs = c(0.025, 0.975)), 2)

# Correlation between alpha and beta in the posterior ----
round(c(raw = cor(df_raw)[1, 2], centred = cor(df_centred)[1, 2]), 3)

# With a flat prior the posterior mean equals least squares ----
m_ols <- lm(
  formula = hasil ~ pupuk,
  data = df_panen
)
round(coef(m_ols), 3)
