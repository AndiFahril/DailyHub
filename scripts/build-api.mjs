import { build } from 'esbuild'
await build({
  entryPoints: [
    'apps/api/src/main.ts',
    'apps/api/src/vercel.ts',
    'apps/api/src/db/migrate.ts',
    'apps/api/src/demo.ts',
  ],
  bundle: true,
  packages: 'external',
  alias: { '@dailyhub/shared': process.cwd() + '/packages/shared/src' },
  platform: 'node',
  target: 'node20',
  format: 'esm',
  outdir: 'apps/api/dist',
  outbase: 'apps/api/src',
  banner: {
    js: "import { createRequire as createNodeRequire } from 'node:module'; const require = createNodeRequire(import.meta.url);",
  },
})
