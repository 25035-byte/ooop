import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `vite build --mode apercu` produit une page HTML unique (aperçu partageable).
export default defineConfig(({ mode }) => {
  const single = mode === 'apercu'
  return {
    base: single ? './' : '/',
    plugins: [react(), tailwindcss(), ...(single ? [viteSingleFile()] : [])],
    build: { ...(single && { assetsInlineLimit: 1e8 }), outDir: single ? 'dist-apercu' : 'dist', chunkSizeWarningLimit: 700 },
  }
})
