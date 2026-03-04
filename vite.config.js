import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    // Emit source maps for error tracking in production
    sourcemap: false,
    // Chunk splitting — keeps vendor bundle separate for better caching
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
        },
      },
    },
    // Warn if any single chunk exceeds 600 KB
    chunkSizeWarningLimit: 600,
  },
  // If deploying to a subdirectory, set base: '/your-path/'
  // base: '/',
})
