import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-lato)", "Lato", "sans-serif"],
      },
      colors: {
        brand: {
          ink: "#111827",
          charcoal: "#1f2937",
          muted: "#6b7280",
          surface: "#f8f9fa",
          border: "#e5e7eb",
          accent: "#1d4ed8",
          sale: "#dc2626",
        },
      },
    },
  },
  plugins: [],
};

export default config;
