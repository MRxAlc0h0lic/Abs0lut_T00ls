import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Dev server proxies API + static assets to the Express backend (port 3000)
const backend = process.env.VITE_BACKEND_URL || 'http://localhost:3000'

// GitHub Pages build: `GITHUB_PAGES=true npm run build` (set by .github/workflows/deploy-pages.yml).
// The site is served from https://<user>.github.io/Abs0lut_T00ls/, so assets need that base path,
// and with no backend there the app uses the static catalog (src/lib/staticApi.js).
const githubPages = process.env.GITHUB_PAGES === 'true'

export default defineConfig({
  base: process.env.VITE_BASE_PATH || (githubPages ? '/Abs0lut_T00ls/' : '/'),
  define: {
    'import.meta.env.VITE_STATIC_DEMO': JSON.stringify(String(githubPages)),
  },
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: backend, changeOrigin: true },
      '/uploads': { target: backend, changeOrigin: true },
      '/catalog': { target: backend, changeOrigin: true },
    },
  },
})
