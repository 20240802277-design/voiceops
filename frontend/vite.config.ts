import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/transcribe': {
        target: 'http://localhost:9000',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://localhost:9000',
        changeOrigin: true,
      },
      '/calls': {
        target: 'http://localhost:9000',
        changeOrigin: true,
      },
      '/stats': {
        target: 'http://localhost:9000',
        changeOrigin: true,
      },
    },
  },
})
