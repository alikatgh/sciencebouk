/**
 * Worked examples for the data-driven subject equations: a concrete scenario and
 * the substitution steps that lead to the answer. Distinct from the live result
 * (which shows the *number*) — this shows the *algebra*, the "how do I actually
 * compute this" a learner often wants. Curated where the arithmetic is clean and
 * instructive; surfaced as a tab in the scene's Learn-more panel.
 *
 * Pure data + a typed accessor.
 */

export interface WorkedExample {
  /** The concrete scenario, e.g. "A 10 kg cart pushed at 2 m/s²". */
  given: string
  /** Substitution steps, rendered as a monospace sequence. */
  steps: string[]
}

export const workedExamples: Record<number, WorkedExample> = {
  1: {
    given: "A ramp rises 3 m vertically over a 4 m horizontal run.",
    steps: ["c² = a² + b² = 3² + 4²", "= 9 + 16 = 25", "c = √25 = 5 m"],
  },
  2: {
    given: "Multiply 20 and 5 using base-10 logarithms.",
    steps: ["log₁₀(20 × 5) = log₁₀(20) + log₁₀(5)", "≈ 1.301 + 0.699", "= 2.000 (since 10² = 100)"],
  },
  3: {
    given: "Find the instantaneous speed of f(t) = t² at t = 3.",
    steps: ["f′(t) = lim(h→0) ((t+h)² − t²) / h", "= lim(h→0) (2t + h) = 2t", "At t = 3: f′(3) = 6"],
  },
  4: {
    given: "Two 5 kg masses sit 2 m apart (with normalized G = 1).",
    steps: ["F = G · m₁ · m₂ / r²", "= 1 × 5 × 5 / 2²", "= 25 / 4 = 6.25"],
  },
  5: {
    given: "A wave oscillates at f = 2 Hz with wavelength λ = 1.5 m.",
    steps: ["v = f · λ", "= 2 × 1.5", "= 3.0 m/s"],
  },
  6: {
    given: "Multiply z = 1 + 2i by i (a 90° counterclockwise turn).",
    steps: ["i(1 + 2i) = i + 2i²", "= i + 2(−1)", "= −2 + i (same radius √5)"],
  },
  7: {
    given: "Verify Euler's invariant for a standard cube.",
    steps: ["V = 8 vertices, E = 12 edges, F = 6 faces", "V − E + F = 8 − 12 + 6", "= 2"],
  },
  8: {
    given: "Find the peak height of a standard normal curve (μ = 0, σ = 1).",
    steps: ["Φ(μ) = 1 / (σ√(2π))", "= 1 / (1 × 2.5066)", "≈ 0.399"],
  },
  9: {
    given: "Combine fundamental a₁ = 1 and 3rd harmonic a₃ = 0.33.",
    steps: ["RMS = √((a₁² + a₃²) / 2)", "= √((1.00 + 0.109) / 2)", "≈ 0.745"],
  },
  10: {
    given: "Compare flow speed U = 3 with viscosity ν = 0.5.",
    steps: ["Re ∝ U / ν", "= 3 / 0.5 = 6", "Higher speed or lower viscosity pushes flow toward turbulence"],
  },
  11: {
    given: "An electromagnetic wave has wavelength λ = 600 nm (orange light).",
    steps: ["f = c / λ", "= 3.0×10⁸ / 6.0×10⁻⁷", "= 5.0×10¹⁴ Hz"],
  },
  12: {
    given: "A system doubles its accessible microstates from Ω = 10 to Ω = 20.",
    steps: ["ΔS / k_B = ln(20) − ln(10)", "= ln(20 / 10) = ln(2)", "≈ +0.693"],
  },
  13: {
    given: "A spacecraft travels at 60% of the speed of light (v = 0.6c).",
    steps: ["γ = 1 / √(1 − v²/c²)", "= 1 / √(1 − 0.36) = 1 / 0.8", "= 1.25 (clocks run 25% slower)"],
  },
  14: {
    given: "Compare the n = 2 excited state to the n = 1 ground state in a box.",
    steps: ["E_n ∝ n² / L²", "E₂ / E₁ = 2² / 1²", "= 4× the ground-state energy"],
  },
  15: {
    given: "Compute the Shannon entropy of a fair coin (p = 0.5).",
    steps: ["H = −(0.5 log₂ 0.5 + 0.5 log₂ 0.5)", "= −(−0.5 − 0.5)", "= 1.00 bit per flip"],
  },
  16: {
    given: "Step the logistic map once with r = 3.2 and x₀ = 0.5.",
    steps: ["x₁ = r · x₀ · (1 − x₀)", "= 3.2 × 0.5 × 0.5", "= 0.80"],
  },
  17: {
    given: "Price an at-the-money call with S = K = $100, σ = 30%, T = 0.5 yr, r = 5%.",
    steps: ["d₁ ≈ 0.224, d₂ ≈ 0.012", "C = 100·N(d₁) − 100·e⁻⁰·⁰²⁵·N(d₂)", "≈ $9.63"],
  },
  21: {
    given: "Disease in 1% of people; test 99% sensitive, 5% false-positive. You test positive.",
    steps: ["P(A|B) = 0.99·0.01 / (0.99·0.01 + 0.05·0.99)", "= 0.0099 / 0.0594", "≈ 0.167"],
  },
  26: {
    given: "1 mol of gas at 300 K in a 24.6 L vessel.",
    steps: ["P = nRT / V", "= (1 × 0.0821 × 300) / 24.6", "= 24.6 / 24.6 = 1 atm"],
  },
  28: {
    given: "A buffer at pKa 4.76 with equal acid and base.",
    steps: ["pH = pKa + log([A⁻]/[HA])", "= 4.76 + log(1)", "= 4.76"],
  },
  34: {
    given: "A 10 kg cart pushed at 2 m/s².",
    steps: ["F = m × a", "= 10 × 2", "= 20 N"],
  },
  35: {
    given: "A 10 kg mass moving at 10 m/s.",
    steps: ["E = ½ m v²", "= ½ × 10 × 10²", "= ½ × 10 × 100 = 500 J"],
  },
  36: {
    given: "Two 1 µC charges, 1 m apart.",
    steps: ["F = k q₁q₂ / r²", "= 8.99×10⁹ × (10⁻⁶)² / 1²", "≈ 9.0×10⁻³ N"],
  },
  37: {
    given: "A current of 2 A through a 10 Ω resistor.",
    steps: ["V = I × R", "= 2 × 10", "= 20 V"],
  },
  40: {
    given: "A 1 m² surface radiating at 300 K.",
    steps: ["P = σ A T⁴", "= 5.67×10⁻⁸ × 1 × 300⁴", "≈ 459 W"],
  },
  51: {
    given: "$1000 invested at 5% for 10 years.",
    steps: ["A = P(1 + r)ᵗ", "= 1000 × 1.05¹⁰", "≈ $1629"],
  },
  62: {
    given: "Events at an average rate λ = 3; find P(k = 2).",
    steps: ["P = λᵏ e⁻λ / k!", "= 3² × e⁻³ / 2!", "≈ 0.224"],
  },
  64: {
    given: "A 20 N/m spring stretched 2 cm.",
    steps: ["F = −k x", "= −20 × 0.02", "= −0.4 N"],
  },
  70: {
    given: "A planet orbiting 4 AU from a 1 M☉ star.",
    steps: ["T = √(a³ / M)", "= √(4³ / 1)", "= √64 = 8 years"],
  },
  30: {
    given: "A solution with ε = 5000 M⁻¹cm⁻¹, in a 1 cm cell, at 0.001 M.",
    steps: ["A = ε l c", "= 5000 × 1 × 0.001", "= 5"],
  },
  31: {
    given: "A reaction with ΔH = −100 kJ/mol at 298 K, ΔS = 50 J/mol·K.",
    steps: ["ΔG = ΔH − T·ΔS", "= −100 − (298 × 50/1000)", "= −100 − 14.9 = −114.9 kJ/mol"],
  },
  47: {
    given: "An enzyme with V_max = 50, K_m = 10 µM, at [S] = 10 µM.",
    steps: ["v = V_max·[S] / (K_m + [S])", "= 50 × 10 / (10 + 10)", "= 500 / 20 = 25"],
  },
  55: {
    given: "Risk-free 3%, market 10%, an asset with beta = 1.5.",
    steps: ["E(Rᵢ) = R_f + β(R_m − R_f)", "= 0.03 + 1.5 × (0.10 − 0.03)", "= 0.03 + 0.105 = 13.5%"],
  },
  58: {
    given: "A dataset with a standard deviation of 5.",
    steps: ["variance = σ²", "= 5²", "= 25"],
  },
  65: {
    given: "Steel (E = 200 GPa) under a strain of 0.005.",
    steps: ["σ = E · ε", "= 200 × 0.005", "= 1 GPa"],
  },
  69: {
    given: "Water (ρ = 1000) flowing at 2 m/s through a 1 m pipe, µ = 0.001 Pa·s.",
    steps: ["Re = ρ v L / µ", "= 1000 × 2 × 1 / 0.001", "= 2,000,000 (turbulent)"],
  },
  71: {
    given: "A galaxy 100 Mpc away, with H₀ = 70 km/s/Mpc.",
    steps: ["v = H₀ · d", "= 70 × 100", "= 7000 km/s"],
  },
  72: {
    given: "A black hole of one solar mass.",
    steps: ["r_s ≈ 2.95 km × (M / M☉)", "= 2.95 × 1", "≈ 2.95 km"],
  },
  73: {
    given: "A Sun-like star: R = 1 R☉, T = 5772 K.",
    steps: ["L/L☉ = R² · (T/5772)⁴", "= 1² × (5772/5772)⁴", "= 1 (one solar luminosity)"],
  },
  24: {
    given: "A model assigns probability q = 0.5 to the true outcome.",
    steps: ["H = −ln q", "= −ln(0.5)", "≈ 0.693 nats"],
  },
  43: {
    given: "Green light at ν = 5 (in units of 10¹⁴ Hz).",
    steps: ["E = h·ν", "≈ 0.414 eV × 5", "≈ 2.07 eV"],
  },
  45: {
    given: "An allele frequency p = 0.5.",
    steps: ["2pq = 2·p·(1 − p)", "= 2 × 0.5 × 0.5", "= 0.5 (half the population are carriers)"],
  },
  53: {
    given: "Consumption 60, investment 15, government 20.",
    steps: ["Y = C + I + G", "= 60 + 15 + 20", "= 95"],
  },
  54: {
    given: "A real rate of 2% with 3% inflation.",
    steps: ["1 + i = (1 + r)(1 + π)", "= 1.02 × 1.03", "i ≈ 5.06%"],
  },
  57: {
    given: "Capital K = 50, labour L = 50, α = 0.3.",
    steps: ["Y = K^α · L^(1−α)", "= 50^0.3 × 50^0.7", "= 50"],
  },
  60: {
    given: "Observed count 60 where 50 was expected.",
    steps: ["χ² = (O − E)² / E", "= (60 − 50)² / 50", "= 100 / 50 = 2"],
  },
  78: {
    given: "The matrix [[2, 1], [1, 2]].",
    steps: ["det = ad − bc", "= 2×2 − 1×1", "= 4 − 1 = 3"],
  },
  80: {
    given: "Two vectors of length 5, 60° apart.",
    steps: ["a·b = |a||b|cos θ", "= 5 × 5 × cos 60°", "= 25 × 0.5 = 12.5"],
  },
  81: {
    given: "Two vectors of length 5, perpendicular (90°).",
    steps: ["|a×b| = |a||b|sin θ", "= 5 × 5 × sin 90°", "= 25 × 1 = 25"],
  },
  22: {
    given: "Starting at θ = 4 with learning rate α = 0.1 (loss J = θ²).",
    steps: ["θ′ = θ(1 − 2α)", "= 4 × (1 − 0.2)", "= 3.2 (one step toward 0)"],
  },
  23: {
    given: "Class scores z = [2, 1, 0].",
    steps: ["P(z₁) = e² / (e² + e¹ + e⁰)", "= 7.39 / (7.39 + 2.72 + 1)", "≈ 0.665"],
  },
  27: {
    given: "Activation energy 50 kJ/mol at 298 K.",
    steps: ["k/A = e^(−Eₐ/RT)", "= e^(−50000 / (8.314 × 298))", "≈ 1.7 × 10⁻⁹"],
  },
  29: {
    given: "A cell with E° = 1.1 V, n = 2, at equilibrium-neutral Q = 1.",
    steps: ["E = E° − (RT/nF)·ln Q", "= 1.1 − (…)·ln(1)", "= 1.1 V  (ln 1 = 0)"],
  },
  41: {
    given: "A particle with mass 1 and speed 1 (SI units).",
    steps: ["λ = h / (m·v)", "= 6.63×10⁻³⁴ / (1 × 1)", "≈ 6.63×10⁻³⁴ m"],
  },
  59: {
    given: "A fit with intercept β₀ = 0 and slope β₁ = 1, predicting at x = 1.",
    steps: ["ŷ = β₀ + β₁·x", "= 0 + 1 × 1", "= 1"],
  },
  67: {
    given: "A first-order system with gain K = 1 and pole at 1.",
    steps: ["DC gain = K / pole", "= 1 / 1", "= 1"],
  },
  68: {
    given: "An open loop with no unstable poles (P = 0) and N = 0 encirclements.",
    steps: ["Z = N + P", "= 0 + 0", "= 0  (closed loop stable)"],
  },
  76: {
    given: "Multiplying two 3×3 matrices the naive way.",
    steps: ["multiplications = n³", "= 3³", "= 27"],
  },
  79: {
    given: "Singular values σ₁ = 5 and σ₂ = 2.",
    steps: ["κ = σ₁ / σ₂", "= 5 / 2", "= 2.5 (condition number)"],
  },
  19: {
    given: "A sorted list of 1024 items.",
    steps: ["comparisons ≈ log₂(n)", "= log₂(1024)", "= 10"],
  },
  20: {
    given: "A recurrence with a = 2 subproblems, each ½ the size (b = 2).",
    steps: ["critical exponent = log_b(a)", "= log₂(2)", "= 1"],
  },
  25: {
    given: "A query–key score of 4 with key dimension dₖ = 64.",
    steps: ["scaled = QKᵀ / √dₖ", "= 4 / √64", "= 4 / 8 = 0.5"],
  },
  32: {
    given: "Rate constant k = 1, [A] = 0.5 M, order m = 1.",
    steps: ["r = k·[A]^m", "= 1 × 0.5¹", "= 0.5 M/s"],
  },
  33: {
    given: "ΔH_vap = 40 kJ/mol, T = 373 K, ΔV = 30 L/mol.",
    steps: ["dP/dT = ΔH_vap·1000 / (T·ΔV)", "= 40000 / (373 × 30)", "≈ 3.57 kPa/K"],
  },
  42: {
    given: "Position pinned to Δx = 2 nm.",
    steps: ["Δp ≥ ℏ / (2·Δx)", "= 1.05×10⁻³⁴ / (2 × 2×10⁻⁹)", "≈ 2.6×10⁻²⁶ kg·m/s"],
  },
  44: {
    given: "A 1 µC charge moving at 5 m/s through a 1 T field.",
    steps: ["F = q·v·B", "= 10⁻⁶ × 5 × 1", "= 5×10⁻⁶ N"],
  },
  49: {
    given: "[K⁺]ₒ = 4 mM, [Na⁺]ₒ = 145 mM (standard permeabilities).",
    steps: ["V_m = (RT/F)·ln((Kₒ + 0.04·Naₒ)/(140 + 0.4))", "= 26.7 mV · ln(9.8 / 140.4)", "≈ −71 mV"],
  },
  74: {
    given: "f_l = 0.5, f_i = 0.1, L = 10 000 yr (other factors = 1).",
    steps: ["N = f_l · f_i · L", "= 0.5 × 0.1 × 10000", "= 500"],
  },
}

/** The worked example for an equation, or null if none is curated. */
export function getWorkedExample(equationId: number): WorkedExample | null {
  return workedExamples[equationId] ?? null
}
