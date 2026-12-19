# Black-Scholes lesson copy

<!-- Keep the ## step ids stable. Edit the Markdown below freely. -->

## strike-price
### instruction
Vary the stock price **S** relative to the strike price **K** and watch the smooth call option curve stay above the sharp intrinsic payoff kink **max(S − K, 0)**.

### hint
Move slider **S** below **K** ("out of the money") and then above **K** ("in the money") while watching the vertical gap between the curve and the dashed payoff line.

### insight
A European call option gives you the **right, not the obligation**, to buy stock at strike **K**. Even when **S < K** (zero immediate payoff), the option still trades above $0 because the stock *might* rally before expiration — that extra cushion is **time value**.

## volatility
### instruction
Raise market **volatility (σ)** and watch the entire option price curve lift upward — even though the stock's current price **S** hasn't moved a cent.

### hint
Slide **σ** upward (e.g. from **0.20** toward **0.60**) and watch the option value climb across every strike.

### insight
Volatility helps an option buyer because payoffs are **asymmetric**: huge upside rallies earn unbounded profit, while crashes are floored at **$0** (you simply don't exercise). More uncertainty therefore makes optionality strictly **more valuable** — an insight that applies to startups and R&D bets as much as Wall Street.

## time-decay
### instruction
Shrink time to expiration **T** down toward **0** and watch the smooth option curve collapse down onto the sharp dashed payoff line.

### hint
Slide **T** down toward **0.05–0.1 yr** (and optionally toggle **Greeks** to inspect Delta and Gamma).

### insight
As expiration nears, there is less time left for a lucky move, so **time value melts away** (known as **Theta decay**) until at **T = 0** only intrinsic value **max(S − K, 0)** remains. Black–Scholes priced this dynamically by showing a continuously rebalanced stock-and-bond portfolio can replicate the option's exact risk.
