import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// Separate build for content script
export default defineConfig({
    plugins: [react()],
    build: {
        outDir: 'dist',
        emptyOutDir: false, // Don't clear main build
        rollupOptions: {
            input: resolve(__dirname, 'src/content/index.tsx'),
            output: {
                entryFileNames: 'content.js',
                format: 'iife',
                inlineDynamicImports: true,
            },
        },
    },
})
