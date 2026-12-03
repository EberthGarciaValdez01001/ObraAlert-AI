import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#ECE9E1",
        "paper-raised": "#F7F5EF",
        ink: "#15171A",
        "ink-soft": "#3C4045",
        steel: "#5C5F58",
        line: "#C9C6BC",
        safety: "#C9400F",
        "safety-light": "#F07A45",
        blueprint: "#1D3B53",
        critical: "#A61B1B",
        high: "#C4551A",
        medium: "#9A6A12",
        low: "#2E6B4F",
      },
      fontFamily: {
        sans: ["Archivo", "system-ui", "sans-serif"],
        mono: ["IBM Plex Mono", "ui-monospace", "monospace"],
      },
      maxWidth: {
        shell: "1240px",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "stamp-in": {
          "0%": { opacity: "0", transform: "rotate(-6deg) scale(1.18)" },
          "60%": { opacity: "1", transform: "rotate(-6deg) scale(0.97)" },
          "100%": { opacity: "1", transform: "rotate(-6deg) scale(1)" },
        },
        scan: {
          from: { transform: "translateX(-100%)" },
          to: { transform: "translateX(300%)" },
        },
      },
      animation: {
        "fade-up": "fade-up 420ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "stamp-in": "stamp-in 380ms cubic-bezier(0.22, 1, 0.36, 1) both",
        scan: "scan 1.4s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
