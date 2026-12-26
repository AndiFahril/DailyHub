import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { TestProject } from 'vitest/node'
declare module 'vitest' {
  interface ProvidedContext {
    ledgerTestDir: string
  }
}
export default async function setup(project: TestProject) {
  const dir = await mkdtemp(join(tmpdir(), 'dailyhub-test-'))
  project.provide('ledgerTestDir', dir)
  // Windows keeps native SQLite handles until the worker exits.
  return async () => rm(dir, { recursive: true, force: true, maxRetries: 5 })
}
