import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Browser calls /api/... -> Express backend. Same origin, so the login
      // cookie works without any CORS setup.
      '/api': {
        target: process.env.VITE_BACKEND_URL ?? 'http://localhost:5001',
        changeOrigin: true,
      },
    },
  },
})
