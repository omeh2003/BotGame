/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/client/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Node type colors
        'node-start': '#22c55e',
        'node-ending': '#ef4444',
        'node-danger': '#f97316',
        'node-combat': '#dc2626',
        'node-social': '#3b82f6',
        'node-exploration': '#8b5cf6',
        'node-tech': '#06b6d4',
        'node-default': '#6b7280',
      },
    },
  },
  plugins: [],
};
