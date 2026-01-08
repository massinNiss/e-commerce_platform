import { createSystem, defaultConfig } from "@chakra-ui/react"
import { buttonRecipe } from "./theme/button.recipe"

export const system = createSystem(defaultConfig, {
  globalCss: {
    html: {
      fontSize: "16px",
    },
    body: {
      fontSize: "0.875rem",
      margin: 0,
      padding: 0,
      fontFamily: "'Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', sans-serif",
      backgroundColor: "#f8f9fa",
    },
    ".main-link": {
      color: "ui.main",
      fontWeight: "600",
      textDecoration: "none",
      transition: "color 0.2s ease",
    },
    ".main-link:hover": {
      color: "ui.accent",
    },
    "a": {
      textDecoration: "none",
    },
  },
  theme: {
    tokens: {
      colors: {
        // Yellow and Blue color scheme
        ui: {
          main: { value: "#0066cc" },        // Primary blue
          accent: { value: "#FFD700" },      // Golden yellow
          success: { value: "#10b981" },     // Green
          warning: { value: "#f59e0b" },     // Amber
          error: { value: "#ef4444" },       // Red
          light: { value: "#f3f4f6" },       // Light gray
          lighter: { value: "#f9fafb" },     // Lighter gray
          dark: { value: "#1f2937" },        // Dark gray
          darker: { value: "#111827" },      // Darker gray
          border: { value: "#e5e7eb" },      // Border gray
        },
        brand: {
          50: { value: "#eff6ff" },
          100: { value: "#dbeafe" },
          200: { value: "#bfdbfe" },
          300: { value: "#93c5fd" },
          400: { value: "#60a5fa" },
          500: { value: "#3b82f6" },
          600: { value: "#2563eb" },
          700: { value: "#1d4ed8" },
          800: { value: "#1e40af" },
          900: { value: "#1e3a8a" },
        },
      },
    },
    recipes: {
      button: buttonRecipe,
    },
  },
})
