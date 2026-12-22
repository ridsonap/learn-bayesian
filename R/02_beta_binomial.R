library(tidyverse)

# Prior and data ----
a <- 2
b <- 8
y <- 9   # households without proper sanitation
n <- 20  # households visited

# Conjugate update ----
a_post <- a + y
b_post <- b + n - y

tibble(
  prior_mean = a / (a + b),
  data_mean = y / n,
  post_mean = a_post / (a_post + b_post),
  lower = qbeta(0.025, a_post, b_post),
  upper = qbeta(0.975, a_post, b_post),
  p_above_30 = pbeta(0.30, a_post, b_post, lower.tail = FALSE)
) |> 
  round(4)

# Prior, likelihood, posterior on one plot ----
tibble(theta = seq(0, 1, length.out = 501)) |> 
  mutate(
    Prior = dbeta(theta, a, b),
    Likelihood = dbeta(theta, y + 1, n - y + 1),  # likelihood scaled to area 1
    Posterior = dbeta(theta, a_post, b_post)
  ) |> 
  pivot_longer(
    cols = -theta,
    names_to = 'curve',
    values_to = 'density'
  ) |> 
  ggplot(aes(x = theta, y = density, colour = curve)) +
  geom_line() +
  labs(
    x = 'Proporsi rumah tangga tanpa sanitasi layak',
    y = 'Kepadatan peluang',
    colour = NULL
  )
