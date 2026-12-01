import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { networkCampaigns } from '../mocks/handlers/campaigns'
import { server } from '../mocks/server'
import { fetchCampaignPage, type CampaignListQuery } from './campaigns'

const networkId = networkCampaigns[0].networkId!

describe('Contrato da paginação de campanhas', () => {
  it('mapeia status e envia somente os parâmetros suportados', async () => {
    server.use(http.get('*/api/v1/campaigns', ({ request }) => {
      expect(Object.fromEntries(new URL(request.url).searchParams)).toEqual({ networkId, status: 'PendingApproval', page: '2', pageSize: '7' })
      return HttpResponse.json([networkCampaigns[0]], { headers: { 'X-Total-Count': '18' } })
    }))
    expect(await fetchCampaignPage(networkId, { status: 'pending', page: 2, pageSize: 7 })).toMatchObject({ total: 18, items: [{ id: networkCampaigns[0].id }] })
  })
  it.each([
    { page: 0, pageSize: 7 }, { page: 1.5, pageSize: 7 }, { page: 1, pageSize: 0 }, { page: 1, pageSize: 101 },
    { page: 1, pageSize: 7, status: 'Unknown' },
  ])('recusa parâmetros inválidos antes da requisição: %j', async query => {
    let requests = 0
    server.use(http.get('*/api/v1/campaigns', () => { requests++; return HttpResponse.json([]) }))
    await expect(fetchCampaignPage(networkId, query as CampaignListQuery)).rejects.toThrow(/inválid/)
    expect(requests).toBe(0)
  })
  it('recusa total inválido e sinaliza ausência de total no contrato antigo', async () => {
    server.use(http.get('*/api/v1/campaigns', () => HttpResponse.json([], { headers: { 'X-Total-Count': 'inválido' } })))
    await expect(fetchCampaignPage(networkId, { page: 1, pageSize: 7 })).rejects.toThrow('Total de campanhas inválido')
    server.use(http.get('*/api/v1/campaigns', () => HttpResponse.json([])))
    expect(await fetchCampaignPage(networkId, { status: 'all', page: 1, pageSize: 7 })).toEqual({ items: [], total: null })
  })
})
