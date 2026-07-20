/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "#F7F5EF",
        "paper-dim": "#EFEBE0",
        ink: "#1C2130",
        "ink-soft": "#4A5164",
        "ink-faint": "#8A8F9E",
        highlight: "#F5C242",
        "highlight-soft": "#FBE7AE",
        rule: "#DAD5C7",
        clay: "#C24A3E",
      },
      fontFamily: {
        display: ["Fraunces", "ui-serif", "Georgia", "serif"],
        body: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      keyframes: {
        sweep: {
          "0%": { width: "0%" },
          "100%": { width: "100%" },
        },
        blink: {
          "0%, 100%": { opacity: 1 },
          "50%": { opacity: 0 },
        },
      },
      animation: {
        sweep: "sweep 0.7s ease-out 0.2s both",
        blink: "blink 1s step-start infinite",
      },
    },
  },
  plugins: [],
};
