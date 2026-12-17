import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const env = resolve(root, '.env')

// Keep the same credentials when Compose reuses an existing database volume.
if (!existsSync(env)) {
  const password = () => randomBytes(32).toString('hex')
  writeFileSync(env, `POSTGRES_PASSWORD=${password()}\nDB_PASSWORD=${password()}\n`, {
    flag: 'wx',
    mode: 0o600,
  })
}

execFileSync('docker', ['compose', 'up', '-d', '--wait', 'postgres'], {
  cwd: root,
  stdio: 'inherit',
})
