import { test, expect } from '@playwright/test'

const baseUrl = process.env.SMOKE_BASE_URL
const setupToken = process.env.SMOKE_SETUP_TOKEN

test.describe('production smoke', () => {
  test.skip(!baseUrl || !setupToken, 'SMOKE_BASE_URL and SMOKE_SETUP_TOKEN are required')

  test('health route responds', async ({ request }) => {
    const response = await request.get(`${baseUrl}/`)
    expect(response.ok()).toBeTruthy()
  })

  test('agent hostname is not publicly routed', async () => {
    const agentHost = process.env.SMOKE_AGENT_HOST
    test.skip(!agentHost, 'SMOKE_AGENT_HOST is optional for hostname privacy check')

    const response = await fetch(`https://${agentHost}/`, { redirect: 'manual' })
    expect([404, 403, 401, 530, 522]).toContain(response.status)
  })
})
