import { describe, expect, it, vi } from 'vitest'
import { EventEmitter } from 'node:events'

import { createDevCommands, startDev } from './dev.mjs'

describe('dev.mjs', () => {
  it('defines startup commands for agent and web workers', () => {
    const commands = createDevCommands('/repo')

    expect(commands).toHaveLength(2)
    expect(commands[0]).toMatchObject({
      name: 'agent',
      cwd: '/repo',
      args: expect.arrayContaining(['wrangler', 'dev', '--port', '8788']),
    })
    expect(commands[1]).toMatchObject({
      name: 'web',
      cwd: '/repo',
      args: expect.arrayContaining(['--port', '8787', '--strictPort']),
    })
  })

  it('forwards termination signals and propagates child failures', async () => {
    vi.useFakeTimers()
    const children = []
    const spawnImpl = vi.fn(() => {
      const child = new EventEmitter()
      child.kill = vi.fn()
      child.killed = false
      children.push(child)
      return child
    })

    let shutdownCode
    startDev({
      cwd: '/repo',
      spawnImpl,
      skipSignalHandlers: true,
      onShutdown: (code) => {
        shutdownCode = code
      },
    })

    expect(spawnImpl).toHaveBeenCalledTimes(2)
    expect(children[0].kill).not.toHaveBeenCalled()

    children[0].emit('exit', 1, null)
    await vi.runAllTimersAsync()

    expect(children[0].kill).toHaveBeenCalledWith('SIGTERM')
    expect(children[1].kill).toHaveBeenCalledWith('SIGTERM')
    expect(shutdownCode).toBe(1)
    vi.useRealTimers()
  })
})
