import { defineConfig } from 'vite'
import { resolve } from 'path'

// Separate build for background script
export default defineConfig({
    build: {
        outDir: 'dist',
        emptyOutDir: false,
        rollupOptions: {
            input: resolve(__dirname, 'src/background/index.ts'),
            output: {
                entryFileNames: 'background.js',
                format: 'es', // Service workers should be ES modules
                inlineDynamicImports: true,
            },
        },
    },
})
