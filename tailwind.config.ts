import type { Config } from "tailwindcss";

// O sistema visual vem do `aioson-design-system` (CSS vars + classes .ao-*/.marketing-*/.cmd-*).
// Tailwind cobre só utilitários incidentais de layout — sem paleta paralela.
// Cores/fontes referenciam as CSS vars do skill (shared-decisions.md).
const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        accent: "var(--accent)",
        "accent-2": "var(--accent-2)",
        "accent-3": "var(--accent-3)",
        "accent-4": "var(--accent-4)",
        ink: "var(--text)",
        "ink-soft": "var(--text-soft)",
        muted: "var(--muted)",
        panel: "var(--panel-strong)",
        border: "var(--border)",
      },
      fontFamily: {
        body: "var(--font-body)",
        mono: "var(--font-mono)",
      },
    },
  },
  // O reset/base vem do aioson-design-system (tokens/index.css). Desliga o preflight
  // do Tailwind para não sobrepor o base do skill.
  corePlugins: { preflight: false },
  plugins: [],
};

export default config;
