library(tidyverse)

y <- 9   # patients recovered
n <- 12  # patients treated

# Unnormalised log posterior, eta = logit(theta) ----
log_target <- function(eta) {
  dbinom(y, size = n, prob = plogis(eta), log = TRUE) +
    dnorm(eta, mean = 0, sd = 1, log = TRUE)
}

# Importance sampling ----
importance_sampling <- function(n_draw, m, s) {
  eta <- rnorm(n_draw, mean = m, sd = s)
  log_w <- log_target(eta) - dnorm(eta, mean = m, sd = s, log = TRUE)
  w <- exp(log_w - max(log_w))  # subtract the max to avoid underflow
  w <- w / sum(w)

  tibble(
    m = m,
    s = s,
    estimate = sum(w * plogis(eta)),
    ess = 1 / sum(w^2),
    max_weight = max(w)
  )
}

set.seed(1)
bind_rows(
  importance_sampling(n_draw = 2000, m = 0.7, s = 0.8),  # good proposal
  importance_sampling(n_draw = 2000, m = 0.7, s = 4),    # too wide
  importance_sampling(n_draw = 2000, m = -2, s = 0.6)    # wrong place
) |> 
  as.data.frame() |> 
  print(digits = 3)

# Exact answer by numerical integration ----
z <- integrate(\(e) exp(log_target(e)), -10, 10)$value
exact <- integrate(\(e) plogis(e) * exp(log_target(e)), -10, 10)$value / z
round(exact, 4)
