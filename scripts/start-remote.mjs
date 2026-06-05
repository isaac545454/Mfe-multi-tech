import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const port = Number(process.argv[2])
const cwd = process.cwd()

if (!port) {
  console.error('Uso: node scripts/start-remote.mjs <porta>')
  process.exit(1)
}

const remoteEntry = join(cwd, 'dist/assets/remoteEntry.js')
const maxWaitMs = 120_000
const pollMs = 200

function run(command, args) {
  return spawn(command, args, { cwd, stdio: 'inherit', shell: true })
}

async function waitForStableRemoteEntry() {
  const start = Date.now()
  const stableMs = 400
  let stableSince = null

  while (Date.now() - start < maxWaitMs) {
    if (existsSync(remoteEntry)) {
      stableSince ??= Date.now()
      if (Date.now() - stableSince >= stableMs) return
    } else {
      stableSince = null
    }
    await new Promise((resolve) => setTimeout(resolve, pollMs))
  }

  console.error(`Timeout: ${remoteEntry} não ficou estável a tempo`)
  process.exit(1)
}

console.log(`[start-remote] build inicial (porta ${port})...`)
const initialBuild = run('npx', ['vite', 'build'])
const initialCode = await new Promise((resolve) => initialBuild.on('close', resolve))
if (initialCode !== 0) process.exit(initialCode ?? 1)

const watch = run('npx', ['vite', 'build', '--watch'])

await waitForStableRemoteEntry()
console.log(`[start-remote] remoteEntry pronto — iniciando preview na porta ${port}`)
const preview = run('npx', ['vite', 'preview', '--port', String(port)])

function shutdown(code = 0) {
  watch.kill('SIGTERM')
  preview.kill('SIGTERM')
  process.exit(code)
}

watch.on('close', (code) => shutdown(code ?? 1))
preview.on('close', (code) => shutdown(code ?? 1))
process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))
