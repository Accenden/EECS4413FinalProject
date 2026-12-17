import { globSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import concurrently from 'concurrently'

const windows = process.platform === 'win32'
const storeUrl = 'http://localhost:5173/'

async function storeIsRunning() {
  // Check the API through the storefront so an unrelated listener won't count as Canopy.
  const options = { signal: AbortSignal.timeout(2000), redirect: 'error' }
  try {
    const page = await fetch(storeUrl, options)
    if (!page.ok || !(await page.text()).includes('<title>Canopy')) return false
    const health = await fetch(new URL('api/health', storeUrl), options)
    return health.status === 204
  } catch {
    return false
  }
}

if (await storeIsRunning()) {
  console.log(`Canopy is already running at ${storeUrl}`)
  process.exit(0)
}

if (!process.env.SPRING_DATASOURCE_URL) {
  await import('./db.mjs')
  process.env.DEMO_ADMIN ??= 'true'
  process.env.SERVER_ADDRESS ??= '127.0.0.1'
}

// IntelliJ can install JDKs locally without setting JAVA_HOME.
if (windows && !process.env.JAVA_HOME) {
  const jdks = join(homedir(), '.jdks')
  const compiler = globSync('*-21.*/bin/javac.exe', { cwd: jdks })[0]
  if (compiler) process.env.JAVA_HOME = resolve(jdks, compiler, '../..')
}

const { result } = concurrently([
  {
    name: 'api',
    cwd: resolve('../backend'),
    command: windows ? '.\\mvnw.cmd spring-boot:run' : 'sh mvnw spring-boot:run',
  },
  {
    name: 'web',
    command: 'wait-on --timeout 120000 http-get://127.0.0.1:8080/api/health && vite',
  },
], { killOthersOn: ['failure', 'success'] })

result.catch(() => {
  process.exitCode = 1
})
