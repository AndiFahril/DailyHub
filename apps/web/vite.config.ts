import { defineConfig } from 'vite'
import { parse } from 'dotenv'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const path = fileURLToPath(new URL('../../.env', import.meta.url))
const env = { ...(existsSync(path) ? parse(readFileSync(path)) : {}), ...process.env }
export default defineConfig({
  server: {
    port: Number(env.WEB_PORT ?? 5173),
    strictPort: true,
    proxy: { '/api': 'http://127.0.0.1:' + (env.API_PORT ?? env.PORT ?? 3100) },
  },
  plugins: [
    react(),
    tailwind(),
    {
      name: 'zod-comment-compatibility',
      apply: 'build',
      transform(code, id) {
        // Zod documents the pure annotation inline. Only change prose inside backticks.
        if (id.includes('/zod/v4/core/') && code.includes('`@__PURE__`'))
          return code.replaceAll('`@__PURE__`', '`pure`')
      },
    },
    {
      name: 'ledger-cache',
      apply: 'build',
      closeBundle() {
        const files = readdirSync('dist', { recursive: true, encoding: 'utf8' })
          .filter(
            (x) =>
              x !== 'sw.js' &&
              x.includes('.') &&
              !/(pdf\.worker|utilities-|prose-)/.test(x.replaceAll('\\', '/')),
          )
          .map((x) => '/' + x.replaceAll('\\', '/'))
        const hash = createHash('sha256')
        for (const x of [...files, '/sw.js']) hash.update(readFileSync('dist' + x))
        writeFileSync(
          'dist/sw.js',
          readFileSync('public/sw.js', 'utf8')
            .replace('__VERSION__', hash.digest('hex').slice(0, 16))
            .replace('[] /*manifest*/', JSON.stringify(['/', ...files])),
        )
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/')) {
            if (/\/(react|react-dom|scheduler|react-router|react-router-dom)\//.test(id)) return 'react'
            if (/(@tiptap|prosemirror)/.test(id)) return 'prose'
            if (/(recharts|d3-|victory-vendor)/.test(id)) return 'charts'
            if (/(date-fns|ical\.js)/.test(id)) return 'dates'
            if (/(dexie|zod|dompurify)/.test(id)) return 'storage'
            if (/(@dnd-kit|lucide-react)/.test(id)) return 'controls'
          }
        },
      },
    },
  },
})
