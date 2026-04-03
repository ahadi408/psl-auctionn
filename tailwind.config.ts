import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        gold: {
          DEFAULT: "#C79A3B",
          light: "#E8B84B",
          dark: "#9A7520",
        },
        emerald: {
          auction: "#10B981",
        },
        neon: {
          green: "#39FF14",
          blue: "#00FFFF",
          amber: "#FFB800",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic": "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
        "stadium-dark": "radial-gradient(ellipse at center top, #1a1a2e 0%, #0d0d0d 100%)",
        "gold-shimmer": "linear-gradient(135deg, #C79A3B 0%, #E8B84B 50%, #C79A3B 100%)",
      },
      animation: {
        "bid-pulse": "bidPulse 0.5s ease-out",
        "sold-flash": "soldFlash 1s ease-out",
        "timer-critical": "timerCritical 0.5s ease-in-out infinite",
        "glow-pulse": "glowPulse 2s ease-in-out infinite",
        "slide-in-up": "slideInUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)",
        "slide-in-right": "slideInRight 0.4s cubic-bezier(0.16, 1, 0.3, 1)",
        "counter-up": "counterUp 0.3s ease-out",
        "shimmer": "shimmer 2s linear infinite",
      },
      keyframes: {
        bidPulse: {
          "0%": { transform: "scale(1)", boxShadow: "0 0 0 0 rgba(199, 154, 59, 0.7)" },
          "50%": { transform: "scale(1.02)", boxShadow: "0 0 0 20px rgba(199, 154, 59, 0)" },
          "100%": { transform: "scale(1)", boxShadow: "0 0 0 0 rgba(199, 154, 59, 0)" },
        },
        soldFlash: {
          "0%": { opacity: "0", transform: "scale(0.8)" },
          "50%": { opacity: "1", transform: "scale(1.05)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        timerCritical: {
          "0%, 100%": { color: "#EF4444", textShadow: "0 0 10px #EF4444" },
          "50%": { color: "#FCA5A5", textShadow: "0 0 20px #EF4444" },
        },
        glowPulse: {
          "0%, 100%": { boxShadow: "0 0 20px rgba(199, 154, 59, 0.3)" },
          "50%": { boxShadow: "0 0 40px rgba(199, 154, 59, 0.6), 0 0 80px rgba(199, 154, 59, 0.2)" },
        },
        slideInUp: {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideInRight: {
          "0%": { opacity: "0", transform: "translateX(20px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        counterUp: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
