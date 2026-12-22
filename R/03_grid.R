library(tidyverse)

y <- 6  # trips on time
n <- 9  # trips observed

# Grid approximation ----
grid_posterior <- function(n_grid) {
  tibble(theta = seq(0, 1, length.out = n_grid)) |> 
    mutate(
      prior = if_else(theta < 0.5, 0, 1),
      likelihood = dbinom(y, size = n, prob = theta),
      unnormalised = prior * likelihood,
      posterior = unnormalised / sum(unnormalised)
    )
}

# Coarse grid versus fine grid ----
tibble(n_grid = c(5, 11, 21, 101, 10001)) |> 
  mutate(
    df_grid = map(n_grid, grid_posterior),
    post_mean = map_dbl(df_grid, \(df) sum(df$theta * df$posterior)),
    p_above_80 = map_dbl(df_grid, \(df) sum(df$posterior[df$theta > 0.8]))
  ) |> 
  select(-df_grid) |> 
  as.data.frame() |> 
  print(digits = 4)

# Draw samples from the grid ----
set.seed(1)
df_grid <- grid_posterior(n_grid = 1001)
draws <- sample(df_grid$theta, size = 1e4, replace = TRUE, prob = df_grid$posterior)
quantile(draws, probs = c(0.025, 0.5, 0.975))

ggplot(df_grid, aes(x = theta, y = posterior)) +
  geom_line() +
  labs(
    x = 'Peluang bus tepat waktu',
    y = 'Peluang posterior per titik grid'
  )
