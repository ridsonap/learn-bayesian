library(tidyverse)

y <- c(4, 7, 3, 6, 5, 8, 4)  # visitors per hour

# Unnormalised log posterior ----
log_post <- function(lambda) {
  if (lambda <= 0) return(-Inf)
  sum(dpois(y, lambda = lambda, log = TRUE)) +
    dlnorm(lambda, meanlog = log(4), sdlog = 0.5, log = TRUE)
}

# Random-walk Metropolis ----
metropolis <- function(n_iter, start, prop_sd) {
  draws <- numeric(n_iter)
  accepted <- 0
  current <- start

  for (i in seq_len(n_iter)) {
    proposal <- rnorm(1, mean = current, sd = prop_sd)
    log_ratio <- log_post(proposal) - log_post(current)
    if (log(runif(1)) < log_ratio) {
      current <- proposal
      accepted <- accepted + 1
    }
    draws[i] <- current  # a rejection repeats the old value
  }

  list(draws = draws, accept_rate = accepted / n_iter)
}

# Effect of the proposal sd ----
set.seed(1)
tibble(prop_sd = c(0.1, 2, 15)) |> 
  mutate(
    fit = map(prop_sd, \(s) metropolis(n_iter = 6000, start = 10, prop_sd = s)),
    accept_rate = map_dbl(fit, 'accept_rate'),
    post_mean = map_dbl(fit, \(f) mean(f$draws[-(1:1000)])),
    ess = map_dbl(fit, \(f) posterior::ess_mean(f$draws[-(1:1000)]))
  ) |> 
  select(-fit) |> 
  as.data.frame() |> 
  print(digits = 3)

# Exact answer by numerical integration ----
kernel <- Vectorize(\(l) exp(log_post(l)))
z <- integrate(kernel, 0, 30, rel.tol = 1e-10)$value
round(integrate(\(l) l * kernel(l), 0, 30, rel.tol = 1e-10)$value / z, 4)

# Answer the question: is the mean above 6 visitors per hour? ----
draws <- metropolis(n_iter = 20000, start = 5, prop_sd = 2)$draws[-(1:1000)]
round(quantile(draws, probs = c(0.025, 0.5, 0.975)), 2)
round(mean(draws > 6), 2)

# Trace plot ----
df_trace <- tibble(
  lambda = metropolis(n_iter = 1000, start = 10, prop_sd = 2)$draws,
  iteration = seq_along(lambda)
)

ggplot(df_trace, aes(x = iteration, y = lambda)) +
  geom_line() +
  labs(
    x = 'Iterasi ke-',
    y = 'Rata-rata pengunjung per jam'
  )
