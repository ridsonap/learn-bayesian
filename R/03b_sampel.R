library(tidyverse)

# Posterior of each village, both with prior Beta(2, 8) ----
a1 <- 2 + 9    # village 1: 9 of 20 households
b1 <- 8 + 11
a2 <- 2 + 12   # village 2: 12 of 40 households
b2 <- 8 + 28

# One village: try the method where the answer is known ----
set.seed(1)
tibble(n_draw = c(10, 100, 1000, 10000)) |>
  mutate(
    estimate = map_dbl(n_draw, \(n) mean(rbeta(n, a1, b1) > 0.30)),
    exact = pbeta(0.30, a1, b1, lower.tail = FALSE),
    std_error = sqrt(exact * (1 - exact) / n_draw)
  ) |>
  as.data.frame() |>
  print(digits = 3)

# Two villages: same recipe, no ready-made function ----
df_draws <- tibble(
  village_1 = rbeta(10000, a1, b1),
  village_2 = rbeta(10000, a2, b2),
  gap = village_1 - village_2
)

df_draws |>
  summarise(
    p_first_worse = mean(gap > 0),
    mean_gap = mean(gap),
    lower = quantile(gap, 0.025),
    upper = quantile(gap, 0.975)
  ) |>
  as.data.frame() |>
  print(digits = 3)

# Exact answer by numerical integration ----
integrate(\(x) dbeta(x, a1, b1) * pbeta(x, a2, b2), 0, 1)$value |>
  round(4)

# Each point is one pair; below the line village 1 is worse ----
ggplot(df_draws, aes(x = village_1, y = village_2, colour = gap > 0)) +
  geom_point(alpha = 0.2, size = 0.6) +
  geom_abline() +
  labs(
    x = 'Proporsi di desa pertama',
    y = 'Proporsi di desa kedua',
    colour = 'Desa pertama lebih parah'
  )
