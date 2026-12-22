library(tidyverse)

y <- 2   # underweight packs
n <- 20  # packs inspected

# Log posterior on two scales (flat prior on theta) ----
lp_theta <- function(theta) {
  dbeta(theta, y + 1, n - y + 1, log = TRUE)
}
lp_logit <- function(eta) {
  theta <- plogis(eta)
  lp_theta(theta) + log(theta) + log1p(-theta)  # add the log Jacobian
}

# Laplace: find the peak, then measure its curvature ----
laplace <- function(lp, start) {
  fit <- optim(
    par = start,
    fn = \(p) -lp(p),
    method = 'BFGS',
    hessian = TRUE
  )
  c(mode = fit$par, sd = sqrt(1 / fit$hessian[1, 1]))
}

la_theta <- laplace(lp_theta, start = 0.15)
la_logit <- laplace(lp_logit, start = -2)

# Compare 95% intervals ----
z <- c(-1.96, 1.96)
rbind(
  exact = qbeta(c(0.025, 0.975), y + 1, n - y + 1),
  laplace_theta = la_theta['mode'] + z * la_theta['sd'],
  laplace_logit = plogis(la_logit['mode'] + z * la_logit['sd'])
) |> 
  round(4)

# Probability mass that leaks below zero on the theta scale ----
round(pnorm(0, la_theta['mode'], la_theta['sd']), 4) |> 
  unname()
