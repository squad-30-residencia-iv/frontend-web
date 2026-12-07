import { afterEach, describe, expect, it, vi } from 'vitest'
import { http, HttpResponse, delay } from 'msw'
import { server } from '../mocks/server'
import { clearNetworkStoresCache, fetchNetworkStores } from './catalog'
import { saveSession } from './tokenStorage'

afterEach(() => { clearNetworkStoresCache(); vi.restoreAllMocks() })

function catalogHandlers(count = 1) {
  let calls = 0
  let active = 0
  let peak = 0
  server.use(
    http.get('*/api/v1/regions', () => HttpResponse.json(Array.from({ length: count }, (_, id) => ({ id: String(id), name: `Região ${id}` })))),
    http.get('*/api/v1/establishments', async ({ request }) => {
      calls++
      active++
      peak = Math.max(peak, active)
      const params = new URL(request.url).searchParams
      expect(params.get('activeOnly')).toBe('true')
      const id = params.get('regionId')
      await delay(10)
      active--
      return HttpResponse.json([{ id, name: `Loja ${id}`, channels: ['Physical'] }])
    }),
  )
  return { calls: () => calls, peak: () => peak }
}

describe('Catálogo de lojas', () => {
  it('limita a concorrência e preserva a ordem, região e canais', async () => {
    const requests = catalogHandlers(10)
    const stores = await fetchNetworkStores('rede')
    expect(requests.peak()).toBeLessThanOrEqual(4)
    expect(requests.calls()).toBe(10)
    expect(stores).toHaveLength(10)
    expect(stores[0]).toMatchObject({ id: '0', regionName: 'Região 0', channels: ['physical'] })
    expect(stores[9].id).toBe('9')
  })

  it('compartilha chamadas em andamento e expira resultados após 30 segundos', async () => {
    const requests = catalogHandlers()
    const now = Date.now()
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now)
    const first = fetchNetworkStores('rede')
    expect(fetchNetworkStores('rede')).toBe(first)
    await first
    await fetchNetworkStores('rede')
    expect(requests.calls()).toBe(1)
    clock.mockReturnValue(now + 30_001)
    await fetchNetworkStores('rede')
    expect(requests.calls()).toBe(2)
  })

  it('isola redes e sessões e permite invalidação explícita', async () => {
    const requests = catalogHandlers()
    await fetchNetworkStores('rede-a')
    await fetchNetworkStores('rede-b')
    saveSession({ id: 'outra-sessao', name: 'Outro', email: 'outro@portal.dev', role: 'analista', networkId: 'rede-a' }, 3600)
    await fetchNetworkStores('rede-a')
    clearNetworkStoresCache()
    await fetchNetworkStores('rede-a')
    expect(requests.calls()).toBe(4)
  })

  it('não guarda falhas nem apresenta resposta inválida como lista vazia', async () => {
    catalogHandlers()
    server.use(http.get('*/api/v1/establishments', () => HttpResponse.json({ unexpected: true })))
    await expect(fetchNetworkStores('rede')).rejects.toThrow('Resposta inesperada')
    const requests = catalogHandlers()
    expect(await fetchNetworkStores('rede')).toHaveLength(1)
    expect(requests.calls()).toBe(1)
  })

  it('aceita rede sem regiões sem consultar lojas', async () => {
    const requests = catalogHandlers(0)
    expect(await fetchNetworkStores('vazia')).toEqual([])
    expect(requests.calls()).toBe(0)
  })
})
