import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  // Tailwind v3: hover: only when the pointer can actually hover, so a tap
  // does not leave the hover style stuck on a phone.
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      colors: {
        ink: "#111827",
        mist: "#f7f6f2",
        ocean: "#2249d6",
        aqua: "#0f766e",
        sunrise: "#f59e0b",
        ember: "#ea580c",
      },
      fontFamily: {
        display: ['"Manrope"', "sans-serif"],
        body: ['"IBM Plex Sans"', "sans-serif"],
        ui: ['"IBM Plex Sans"', "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
