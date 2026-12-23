import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2400,
    rolldownOptions: {
      output: {
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            {
              name: 'physics',
              test: /node_modules[\\/](@dimforge|@react-three[\\/]rapier)[\\/]/,
              priority: 30,
            },
            {
              name: 'three',
              test: /node_modules[\\/](three|three-stdlib|@react-three[\\/](fiber|drei))[\\/]/,
              priority: 20,
            },
            { name: 'motion', test: /node_modules[\\/]gsap[\\/]/, priority: 20 },
            { name: 'vendor', test: /node_modules[\\/]/, priority: 10 },
          ],
        },
      },
    },
  },
})
