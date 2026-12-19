# Chaos theory lesson copy

<!-- Keep the ## step ids stable. Edit the Markdown below freely. -->

## stable
### instruction
Start in the calm regime with growth rate **r** around **2.5** and watch the population time series settle smoothly onto one flat equilibrium.

### hint
Slide **r** into the calm region below **3.0** (around **2.0–2.8**) and see the single branch on the bifurcation map.

### insight
For **1 < r < 3**, the logistic map **xₙ₊₁ = r·xₙ(1 − xₙ)** acts like a well-behaved ecosystem: regardless of where the population starts, crowding gently pulls it to a single stable carrying capacity.

## oscillation
### instruction
Nudge **r** past **3.0** (into the **3.1–3.4** range) and watch the single equilibrium split into a clean **2-cycle** oscillation.

### hint
Slide **r** to about **3.2** — notice the bifurcation fork splitting from one branch into two, and the time series bouncing up and down in a steady rhythm.

### insight
Past **r = 3**, the population overshoots carrying capacity one season, crashes the next, and repeats forever. Push a little further (**r ≈ 3.45**) and each branch forks again (**period doubling**: 2 → 4 → 8 → 16…), racing toward chaos along Feigenbaum's universal constant **δ ≈ 4.669**.

## chaos
### instruction
Push **r** past **3.57** (try **r ≈ 3.9**) to enter the dense **chaotic regime** where the time series never repeats.

### hint
Drag **r** above **3.6** (e.g. **3.8–3.95**) where the bifurcation diagram erupts into a dark cloud of points.

### insight
Here is the paradox of **deterministic chaos**: there is zero randomness in **xₙ₊₁ = r·xₙ(1 − xₙ)**, yet the trajectory wanders aperiodically forever. Even inside chaos, thin white **windows of order** (like the famous period-3 window near **r ≈ 3.83**) pop out like magic.

## butterfly
### instruction
While still in the chaotic regime (**r > 3.6**), nudge the starting population **x₀** by just a tiny step and watch how completely the later time series diverges.

### hint
Change **x₀** slightly (even by **0.01–0.05**) while **r** is above **3.6** and compare the trajectory after 15–20 steps.

### insight
**Sensitive dependence on initial conditions** — the **Butterfly Effect**. Any microscopic measurement error doubles again and again until two nearly identical starting states end up in completely different futures. That's why we can forecast tomorrow's weather accurately, yet never predict the exact raindrop 30 days out.
