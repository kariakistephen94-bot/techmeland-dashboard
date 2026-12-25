import type { Config } from "tailwindcss";

const v = (name: string) => `hsl(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    // Compact enterprise type scale: [size, { lineHeight, letterSpacing }]
    fontSize: {
      "2xs": ["11px", { lineHeight: "14px", letterSpacing: "0.01em" }],
      xs: ["12px", { lineHeight: "16px" }],
      sm: ["13px", { lineHeight: "18px" }],
      base: ["14px", { lineHeight: "20px" }],
      md: ["15px", { lineHeight: "22px" }],
      lg: ["17px", { lineHeight: "24px", letterSpacing: "-0.01em" }],
      xl: ["20px", { lineHeight: "28px", letterSpacing: "-0.015em" }],
      "2xl": ["24px", { lineHeight: "30px", letterSpacing: "-0.02em" }],
      "3xl": ["30px", { lineHeight: "36px", letterSpacing: "-0.025em" }],
      "4xl": ["38px", { lineHeight: "44px", letterSpacing: "-0.03em" }],
    },
    extend: {
      colors: {
        canvas: v("canvas"),
        surface: v("surface"),
        subtle: v("subtle"),
        sunken: v("sunken"),
        border: { DEFAULT: v("border"), strong: v("border-strong") },
        ink: { DEFAULT: v("ink"), 2: v("ink-2") },
        muted: v("muted"),
        faint: v("faint"),
        primary: { DEFAULT: v("primary"), hover: v("primary-hover"), fg: v("primary-fg"), soft: v("primary-soft"), ink: v("primary-ink") },
        plum: { DEFAULT: v("plum"), soft: v("plum-soft"), ink: v("plum-ink") },
        success: { DEFAULT: v("success"), soft: v("success-soft"), ink: v("success-ink") },
        warning: { DEFAULT: v("warning"), soft: v("warning-soft"), ink: v("warning-ink") },
        danger: { DEFAULT: v("danger"), soft: v("danger-soft"), ink: v("danger-ink") },
        ring: v("ring"),
        series: { 1: v("series-1"), 2: v("series-2"), 3: v("series-3"), 4: v("series-4"), 5: v("series-5"), 6: v("series-6") },
        grid: v("grid"),
        axis: v("axis"),
      },
      borderRadius: { xs: "4px", sm: "6px", md: "8px", lg: "10px", xl: "14px" },
      boxShadow: {
        xs: "0 1px 2px 0 rgb(19 32 27 / 0.05)",
        sm: "0 1px 3px 0 rgb(19 32 27 / 0.06), 0 1px 2px -1px rgb(19 32 27 / 0.05)",
        md: "0 6px 16px -4px rgb(19 32 27 / 0.10), 0 2px 4px -2px rgb(19 32 27 / 0.06)",
        lg: "0 18px 40px -12px rgb(19 32 27 / 0.22), 0 4px 10px -4px rgb(19 32 27 / 0.08)",
        focus: "0 0 0 3px hsl(var(--ring) / 0.28)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      transitionTimingFunction: { out: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
      transitionDuration: { fast: "120ms", base: "180ms", slow: "260ms" },
      keyframes: {
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "pop-in": { from: { opacity: "0", transform: "translateY(4px) scale(0.98)" }, to: { opacity: "1", transform: "none" } },
        "slide-in-right": { from: { transform: "translateX(100%)" }, to: { transform: "none" } },
        "slide-in-up": { from: { transform: "translateY(100%)" }, to: { transform: "none" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
        wave: { "0%,100%": { transform: "scaleY(0.35)" }, "50%": { transform: "scaleY(1)" } },
      },
      animation: {
        "fade-in": "fade-in 180ms cubic-bezier(0.2,0.8,0.2,1)",
        "pop-in": "pop-in 180ms cubic-bezier(0.2,0.8,0.2,1)",
        "slide-in-right": "slide-in-right 260ms cubic-bezier(0.2,0.8,0.2,1)",
        "slide-in-up": "slide-in-up 260ms cubic-bezier(0.2,0.8,0.2,1)",
        shimmer: "shimmer 1.4s infinite",
        wave: "wave 1.1s ease-in-out infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
