import { spawn } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..')

export function createDevCommands(cwd = rootDir) {
  return [
    {
      name: 'agent',
      command: 'pnpm',
      args: [
        '--filter',
        '@experiment-memory/agent',
        'exec',
        'wrangler',
        'dev',
        '--port',
        '8788',
      ],
      cwd,
    },
    {
      name: 'web',
      command: 'pnpm',
      args: ['--filter', '@experiment-memory/web', 'dev', '--', '--port', '8787', '--strictPort'],
      cwd,
    },
  ]
}

export function startDev(options = {}) {
  const cwd = options.cwd ?? rootDir
  const spawnImpl = options.spawnImpl ?? spawn
  const commands = createDevCommands(cwd)
  const children = []
  let exiting = false

  function shutdown(code = 0) {
    if (exiting) {
      return
    }
    exiting = true
    for (const child of children) {
      if (!child.killed) {
        child.kill('SIGTERM')
      }
    }
    setTimeout(() => {
      if (options.onShutdown) {
        options.onShutdown(code)
      } else {
        process.exit(code)
      }
    }, 250)
  }

  function attachSignalHandlers() {
    const onSignal = (signal) => {
      for (const child of children) {
        child.kill(signal)
      }
      shutdown(signal === 'SIGINT' ? 130 : 143)
    }

    process.on('SIGINT', onSignal)
    process.on('SIGTERM', onSignal)
  }

  for (const command of commands) {
    const child = spawnImpl(command.command, command.args, {
      cwd: command.cwd,
      stdio: 'inherit',
      env: process.env,
    })
    children.push(child)

    child.on('exit', (code, signal) => {
      if (exiting) {
        return
      }
      if (code !== 0) {
        console.error(
          `${command.name} exited with code ${code ?? 'null'}${signal ? ` (${signal})` : ''}`,
        )
        shutdown(code ?? 1)
      }
    })
  }

  if (!options.skipSignalHandlers) {
    attachSignalHandlers()
  }

  return { children, shutdown }
}

const isMain =
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href

if (isMain) {
  startDev()
}
