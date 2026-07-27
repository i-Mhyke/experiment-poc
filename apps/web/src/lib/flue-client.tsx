'use client'

import { createFlueClient } from '@flue/sdk'
import { FlueProvider } from '@flue/react'
import type { ReactNode } from 'react'

const flueClient = createFlueClient({ baseUrl: '/api/flue' })

export function AppFlueProvider({ children }: { children: ReactNode }) {
  return <FlueProvider client={flueClient}>{children}</FlueProvider>
}

export { flueClient }
