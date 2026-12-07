import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { resetAuthMockState } from '../mocks/handlers/auth'
import { resetCreatedCampaigns } from '../mocks/handlers/campaigns'
import { resetCustomerGroups } from '../mocks/handlers/customerGroups'
import { resetRegistryState } from '../mocks/handlers/registry'
import { resetSatelliteMockState } from '../mocks/handlers/satellite'
import { server } from '../mocks/server'
import { clearNetworkStoresCache } from '../services/catalog'

beforeAll(() => {
  // JSDOM não implementa a rolagem de uma janela real.
  window.scrollTo = vi.fn()
  server.listen({ onUnhandledRequest: 'bypass' })
})

afterEach(() => {
  cleanup()
  server.resetHandlers()
  clearNetworkStoresCache()
  resetAuthMockState()
  resetCreatedCampaigns()
  resetRegistryState()
  resetCustomerGroups()
  resetSatelliteMockState()
  localStorage.clear()
})

afterAll(() => {
  server.close()
})
