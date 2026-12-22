library(tidyverse)
library(posterior)

y <- c(43, 57)  # two scales disagree (kg)

# Each scale is accurate (sd 1) or, with probability 0.2%, broken (sd 15) ----
log_post <- function(theta) {
  sum(log(0.998 * dnorm(y, mean = theta, sd = 1) + 0.002 * dnorm(y, mean = theta, sd = 15))) +
    dnorm(theta, mean = 50, sd = 10, log = TRUE)
}

run_chain <- function(start, n_iter, prop_sd) {
  draws <- numeric(n_iter)
  current <- start
  for (i in seq_len(n_iter)) {
    proposal <- rnorm(1, mean = current, sd = prop_sd)
    if (log(runif(1)) < log_post(proposal) - log_post(current)) current <- proposal
    draws[i] <- current
  }
  draws
}

# Four chains, half of each run discarded as warm-up ----
diagnose <- function(starts, prop_sd, n_iter = 4000) {
  draws <- map(starts, \(s) run_chain(start = s, n_iter = n_iter, prop_sd = prop_sd)) |> 
    do.call(what = cbind)
  draws <- draws[-seq_len(n_iter / 2), ]
  tibble(
    prop_sd = prop_sd,
    post_mean = mean(draws),
    p_above_50 = mean(draws > 50),
    rhat = rhat(draws),
    ess_bulk = ess_bulk(draws)
  )
}

set.seed(1)
bind_rows(
  `spread, small step` = diagnose(starts = c(41, 47, 53, 59), prop_sd = 0.6),
  `same start, small step` = diagnose(starts = c(57, 57, 57, 57), prop_sd = 0.6),
  `spread, large step` = diagnose(starts = c(41, 47, 53, 59), prop_sd = 14),
  .id = 'setting'
) |> 
  as.data.frame() |> 
  print(digits = 3)
