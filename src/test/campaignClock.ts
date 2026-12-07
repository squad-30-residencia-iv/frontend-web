import { afterEach, beforeEach, vi } from 'vitest'

/** As fixtures de campanha começam em dezembro/2026; somente Date é congelado, os timers continuam reais. */
export function installCampaignTestClock() {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 30, 10, 0, 0))
  })
  afterEach(() => vi.useRealTimers())
}
