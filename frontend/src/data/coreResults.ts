import type { ExperimentMeasurement } from "../components/teaching/types"

function normalCDF(x: number): number {
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741
  const a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911
  const sign = x < 0 ? -1 : 1
  const t = 1 / (1 + p * Math.abs(x))
  const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x / 2)
  return 0.5 * (1 + sign * y)
}

function blackScholesAtMoneyCall(K: number, T: number, r: number, sigma: number): number {
  if (K <= 0 || T <= 0 || sigma <= 0) return NaN
  const sqrtT = Math.sqrt(T)
  const d1 = ((r + (sigma * sigma) / 2) * T) / (sigma * sqrtT)
  const d2 = d1 - sigma * sqrtT
  return K * normalCDF(d1) - K * Math.exp(-r * T) * normalCDF(d2)
}

/**
 * Quantitative experiment measurements for the 17 flagship visual scenes
 * (excluding #7 Euler's Polyhedra, whose V/E/F are discrete solid constants).
 * Powers "Predict, then test" experiments across all flagship equations.
 */
export const coreResults: Record<number, ExperimentMeasurement> = {
  1: {
    symbol: "c",
    note: "hypotenuse √(a² + b²)",
    compute: (v) => Math.sqrt(v.a * v.a + v.b * v.b),
  },
  2: {
    symbol: "log₁₀(xy)",
    compute: (v) => (v.x <= 0 || v.y <= 0 ? NaN : Math.log10(v.x * v.y)),
  },
  3: {
    symbol: "secant slope",
    note: "(f(t + h) − f(t)) / h",
    compute: (v) => {
      if (v.h === 0) return NaN
      const f = (x: number) => 2 * Math.sin(x * 0.8) + 0.15 * x * x - x + 3
      return (f(v.t + v.h) - f(v.t)) / v.h
    },
  },
  4: {
    symbol: "F",
    unit: "N",
    note: "normalized G = 1",
    compute: (v) => (v.r <= 0 ? NaN : (v.m1 * v.m2) / (v.r * v.r)),
  },
  5: {
    symbol: "v",
    unit: "px/s",
    note: "wave speed f · λ",
    compute: (v) => v.freq * v.wavelength,
  },
  6: {
    symbol: "|z|",
    note: "distance from origin √(a² + b²)",
    compute: (v) => Math.sqrt(v.a * v.a + v.b * v.b),
  },
  8: {
    symbol: "Φ(μ)",
    note: "peak density at the mean 1/(σ√2π)",
    compute: (v) => (v.sigma <= 0 ? NaN : 1 / (v.sigma * Math.sqrt(2 * Math.PI))),
  },
  9: {
    symbol: "RMS",
    note: "combined signal power √((Σaᵢ²)/2)",
    compute: (v) => Math.sqrt((v.a1 * v.a1 + v.a2 * v.a2 + v.a3 * v.a3 + v.a4 * v.a4) / 2),
  },
  10: {
    symbol: "Re",
    note: "relative Reynolds ratio U / ν",
    compute: (v) => (v.viscosity <= 0 ? NaN : v.flowSpeed / v.viscosity),
  },
  11: {
    symbol: "f",
    note: "relative wave frequency c / λ (c = 300)",
    compute: (v) => (v.wavelength <= 0 ? NaN : 300 / v.wavelength),
  },
  12: {
    symbol: "S / k_B",
    note: "Boltzmann entropy ln(Ω)",
    compute: (v) => Math.log(Math.max(1, Math.round(Math.exp(v.temperature / 15)))),
  },
  13: {
    symbol: "γ",
    note: "Lorentz time-dilation factor",
    compute: (v) => (Math.abs(v.v) >= 1 ? NaN : 1 / Math.sqrt(1 - v.v * v.v)),
  },
  14: {
    symbol: "E_n",
    note: "relative energy n² / L²",
    compute: (v) => (v.L <= 0 ? NaN : (v.n * v.n) / (v.L * v.L)),
  },
  15: {
    symbol: "H",
    unit: "bits",
    note: "binary Shannon entropy",
    compute: (v) => {
      if (v.p <= 0 || v.p >= 1) return 0
      return -(v.p * Math.log2(v.p) + (1 - v.p) * Math.log2(1 - v.p))
    },
  },
  16: {
    symbol: "x₁",
    note: "next population r·x₀·(1 − x₀)",
    compute: (v) => v.r * v.x0 * (1 - v.x0),
  },
  17: {
    symbol: "C",
    unit: "$",
    note: "at-the-money call price (S = K)",
    compute: (v) => blackScholesAtMoneyCall(v.K, v.T, v.r, v.sigma),
  },
}
