library(tidyverse)

# Inputs ----
prior <- 0.02  # P(sick), prevalence
sens <- 0.90   # P(positive | sick)
spec <- 0.92   # P(negative | healthy)

# Bayes' theorem ----
update_positive <- function(prior, sens, spec) {
  evidence <- sens * prior + (1 - spec) * (1 - prior)
  sens * prior / evidence
}

after_test_1 <- update_positive(prior, sens, spec)
after_test_2 <- update_positive(after_test_1, sens, spec)  # posterior becomes prior

round(c(prior = prior, test_1 = after_test_1, test_2 = after_test_2), 4)

# Check by simulating one million people ----
set.seed(1)
df_sim <- tibble(
  sick = rbinom(n = 1e6, size = 1, prob = prior),
  positive = rbinom(n = 1e6, size = 1, prob = if_else(sick == 1, sens, 1 - spec))
)

df_sim |> 
  filter(positive == 1) |> 
  summarise(
    n_positive = n(),
    p_sick = mean(sick)
  )

# Effect of the prior ----
tibble(prior = seq(0.001, 0.5, by = 0.001)) |> 
  mutate(
    posterior = update_positive(prior, sens, spec)
  ) |> 
  ggplot(aes(x = prior, y = posterior)) +
  geom_line() +
  labs(
    x = 'Prior: P(sakit) sebelum tes',
    y = 'Posterior: P(sakit | tes positif)'
  )
