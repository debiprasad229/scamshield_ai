import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "var(--bg-canvas)",
        surface: {
          DEFAULT: "var(--bg-surface)",
          elevated: "var(--bg-surface-elevated)",
        },
        border: {
          DEFAULT: "var(--border-subtle)",
          accent: "var(--border-accent)",
        },
        foreground: {
          DEFAULT: "var(--text-primary)",
          secondary: "var(--text-secondary)",
          muted: "var(--text-muted)",
        },
        cyber: {
          cyan: "var(--accent-cyan)",
          blue: "var(--accent-blue)",
          emerald: "var(--status-emerald)",
          amber: "var(--status-amber)",
          red: "var(--status-red)",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: {
        lg: "0.75rem",
        md: "0.5rem",
        sm: "0.375rem",
      },
      boxShadow: {
        "cyber-sm": "0 0 0 1px rgba(0, 229, 255, 0.16), 0 8px 24px -12px rgba(0, 229, 255, 0.2)",
        glass: "0 12px 32px -16px rgba(2, 6, 23, 0.85)",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
