import { build } from 'esbuild'

const shared = {
  bundle: true,
  alias: { '@dailyhub/shared': process.cwd() + '/packages/shared/src' },
  platform: 'node',
  target: 'node20',
  format: 'esm',
  outdir: 'apps/api/dist',
  outbase: 'apps/api/src',
  banner: {
    js: "import { createRequire as createNodeRequire } from 'node:module'; const require = createNodeRequire(import.meta.url);",
  },
}

await build({
  ...shared,
  entryPoints: ['apps/api/src/main.ts', 'apps/api/src/db/migrate.ts', 'apps/api/src/demo.ts'],
  packages: 'external',
})

// Bundle sanitize-html (and htmlparser2) into vercel.js to avoid CJS/ESM ERR_REQUIRE_ESM on Vercel Lambda
await build({
  ...shared,
  entryPoints: ['apps/api/src/vercel.ts'],
  external: [
    '@node-rs/argon2',
    'pg',
    'pg-native',
    '@libsql/client',
    '@prisma/adapter-libsql',
    '@prisma/adapter-pg',
    '@prisma/client',
    'fastify',
    '@fastify/*',
    'fastify-type-provider-zod',
    'nodemailer',
    'dotenv',
    'zod',
    'date-fns',
    'date-fns-tz',
    '@date-fns/tz',
    'papaparse',
    'ical.js',
  ],
})
