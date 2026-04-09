import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Use default build input so Vite can process `index.html` and inject
  // the correct production script tags. Removing a custom `input` avoids
  // generating a `dist/index.html` without the app bundle reference.
})