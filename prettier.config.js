import { readFileSync } from 'node:fs'
export default JSON.parse(
  readFileSync(new URL('./packages/config/prettier.json', import.meta.url), 'utf8'),
)
