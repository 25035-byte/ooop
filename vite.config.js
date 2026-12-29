import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `vite build --mode apercu` produit une page HTML unique (aperçu partageable).
const proxy = { '/api': { target: 'http://localhost:3001', changeOrigin: false } }

export default defineConfig(({ mode }) => {
  const single = mode === 'apercu'
  return {
    base: single ? './' : '/',
    plugins: [react(), tailwindcss(), ...(single ? [viteSingleFile()] : [])],
    // En local, l'API tourne à part : npm run api
    server: { proxy }, preview: { proxy },
    build: { ...(single && { assetsInlineLimit: 1e8 }), outDir: single ? 'dist-apercu' : 'dist', chunkSizeWarningLimit: 700 },
  }
})
