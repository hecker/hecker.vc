import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

const paragraph = {
  marginTop: "var(--spacing-para)",
  marginBottom: "var(--spacing-para)",
};

const heading = {
  marginTop: "var(--spacing-section)",
  marginBottom: "var(--spacing-heading)",
};

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    cursor: {
      black: "url('/icons/cursor-black.svg'), default",
      white: "url('/icons/cursor-white.svg'), default",
      notion: "url('/icons/cursor-notion.svg'), default",
    },
    extend: {
      fontFamily: {
        sans: [
          "Geist Not Equal",
          "var(--font-geist)",
          "system-ui",
          "sans-serif",
        ],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
      // Prose follows the spacing scale in app/global.css.
      typography: {
        DEFAULT: {
          css: {
            lineHeight: "var(--leading-body)",
            p: paragraph,
            ul: paragraph,
            ol: paragraph,
            li: {
              marginTop: "var(--spacing-row)",
              marginBottom: "var(--spacing-row)",
            },
            // Same size as h3: at the plugin's 1.5em it matches the page title.
            h2: { ...heading, fontSize: "1.25em", lineHeight: "1.6" },
            h3: heading,
            h4: heading,
            figure: {
              marginTop: "var(--spacing-section)",
              marginBottom: "var(--spacing-section)",
            },
          },
        },
      },
      animation: {
        "spin-slow": "spin-slow 3s linear infinite",
      },
    },
  },
  future: {
    hoverOnlyWhenSupported: true,
  },
  plugins: [typography],
} satisfies Config;
