library(tidyverse)
options(scipen = 20)  # print large numbers in full

# Food poisoning patients per week, and the infusion packs in stock ----
y <- c(0, 2, 0, 7, 0, 1, 0, 0, 9, 1, 4, 0)
stock <- 5

# Prior check: simulate weeks before using the data ----
set.seed(1)
tibble(prior_sd = c(1, 10)) |>
  mutate(
    lambda = map(prior_sd, \(s) rlnorm(10000, meanlog = log(3), sdlog = s)),
    y_sim = map(lambda, \(l) rpois(10000, lambda = l)),
    median = map_dbl(y_sim, median),
    upper = map_dbl(y_sim, \(v) signif(quantile(v, 0.975), 2)),
    p_impossible = map_dbl(y_sim, \(v) mean(v > 30000))  # more patients than residents
  ) |>
  select(-lambda, -y_sim) |>
  as.data.frame() |>
  print(digits = 3)

# Posterior on a grid; size = Inf turns the negative binomial into a Poisson ----
grid_fit <- function(model, centre = 3) {
  poisson <- model == 'poisson'
  expand_grid(
    lambda = exp(seq(-5, 5, length.out = 201)),
    size = if (poisson) Inf else exp(seq(-4, 5, length.out = 61))
  ) |>
    mutate(
      log_prior = dnorm(log(lambda), mean = log(centre), sd = 1, log = TRUE) +
        if (poisson) 0 else dnorm(log(size), mean = 0, sd = 1, log = TRUE),
      log_lik = map2_dbl(lambda, size, \(l, s) sum(dnbinom(y, size = s, mu = l, log = TRUE))),
      prob = exp(log_prior + log_lik - max(log_prior + log_lik)),
      prob = prob / sum(prob)
    )
}

# Probability that a coming week needs more packs than the stock ----
prob_short <- function(df_fit, stock) {
  sum(df_fit$prob * pnbinom(stock, size = df_fit$size, mu = df_fit$lambda, lower.tail = FALSE))
}

# Posterior check: replicate the 12 weeks, then compare them with the data ----
replicate_weeks <- function(df_fit, n_rep = 10000) {
  df_fit |>
    slice_sample(n = n_rep, weight_by = prob, replace = TRUE) |>
    mutate(
      y_rep = map2(lambda, size, \(l, s) rnbinom(length(y), size = s, mu = l)),
      empty_weeks = map_dbl(y_rep, \(v) sum(v == 0)),
      busiest_week = map_dbl(y_rep, max)
    )
}

df_model <- tibble(model = c('poisson', 'negbinomial')) |>
  mutate(
    fit = map(model, grid_fit),
    replicates = map(fit, replicate_weeks),
    p_empty = map_dbl(replicates, \(d) mean(d$empty_weeks >= sum(y == 0))),
    p_busiest = map_dbl(replicates, \(d) mean(d$busiest_week >= max(y))),
    p_short = map_dbl(fit, \(d) prob_short(d, stock))
  )

df_model |>
  select(model, p_empty, p_busiest, p_short) |>
  as.data.frame() |>
  print(digits = 3)

# Sensitivity: the same answer under other reasonable priors ----
expand_grid(
  model = c('poisson', 'negbinomial'),
  centre = c(1, 3, 9)
) |>
  mutate(
    p_short = map2_dbl(model, centre, \(m, c) prob_short(grid_fit(m, centre = c), stock))
  ) |>
  pivot_wider(
    names_from = centre,
    values_from = p_short,
    names_prefix = 'centre_'
  ) |>
  as.data.frame() |>
  print(digits = 3)

# Smallest stock that runs short in fewer than 5% of weeks ----
map_dbl(df_model$fit, \(d) detect(1:50, \(s) prob_short(d, s) < 0.05)) |>
  set_names(df_model$model)

# Empty weeks in the replicated data, with the real data as a line ----
df_model |>
  select(model, replicates) |>
  unnest(replicates) |>
  ggplot(aes(x = empty_weeks)) +
  geom_bar() +
  geom_vline(xintercept = sum(y == 0)) +
  facet_wrap(~ model) +
  labs(
    x = 'Pekan tanpa pasien, dari 12 pekan',
    y = 'Banyaknya data tiruan'
  )
