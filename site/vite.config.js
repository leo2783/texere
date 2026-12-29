import { references } from './src/cases.js'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  base: '/texere/',
  define: { __TEXERE_REFERENCES__: JSON.stringify(references) },
  build: { license: { fileName: 'licenses.md' } },
  server: {
    fs: {
      allow: ['.', '../examples/night-crossing', '../examples/hear-every-layer', '../examples/follow-the-moon', '../skills/texere/assets'].map(
        path => fileURLToPath(new URL(path, import.meta.url))
      ),
    },
  },
})
