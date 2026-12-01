
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const demo = process.env.VITE_STOCKLY_DEMO === "true";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: demo ? "./" : "/",
  build: demo
    ? { outDir: "../../stockly-demo", emptyOutDir: true }
    : undefined,
})