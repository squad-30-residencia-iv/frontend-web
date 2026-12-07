import { beforeEach, describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { server } from '../mocks/server'
import { mockSatelliteApps } from '../data/satellite'
import { resetSatelliteMockState } from '../mocks/handlers/satellite'
import {
  createSatelliteApp,
  deactivateSatelliteApp,
  fetchSatelliteApps,
  parseSatelliteApp,
  rotateSatelliteSecret,
} from './satellite'

describe('satellite service', () => {
  const app = mockSatelliteApps[0]
  const payload = { name: 'PDV Teste', clientId: 'pdv-novo', networkId: 'net-001', scopes: ['campaigns:read' as const] }

  it('aceita lista vazia sem inventar aplicações', async () => {
    server.use(http.get('*/api/v1/satellite/apps', () => HttpResponse.json([])))
    await expect(fetchSatelliteApps('net-001')).resolves.toEqual([])
  })

  it.each([null, {}, [null], [{ ...app, active: 'true' }], [{ ...app, createdAt: 'inválida' }],
    [{ ...app, scopes: ['admin:all'] }], [{ ...app, name: '' }], [{ ...app, networkId: 'outra-rede' }],
    [app, { ...app, id: null }], [{ ...app, isActive: null }]].map(value => ({ value })))(
    'recusa listagem inválida: %#', async ({ value }) => {
    server.use(http.get('*/api/v1/satellite/apps', () => HttpResponse.json(value)))
    await expect(fetchSatelliteApps('net-001')).rejects.toThrow('dados inválidos')
    },
  )

  it('adapta isActive do backend e não repassa campos extras ou segredos na lista', async () => {
    const { active: _active, ...fields } = app
    server.use(http.get('*/api/v1/satellite/apps', () => HttpResponse.json([{ ...fields, isActive: false, clientSecret: 'segredo-descartado' }])))
    const result = await fetchSatelliteApps('net-001')
    expect(result[0].active).toBe(false)
    expect(result[0]).not.toHaveProperty('clientSecret')
    expect(result[0]).not.toHaveProperty('isActive')
    expect(_active).toBe(true)
  })

  it('recusa status conflitantes recebidos do backend', async () => {
    server.use(http.get('*/api/v1/satellite/apps', () => HttpResponse.json([{ ...app, isActive: false }])))
    await expect(fetchSatelliteApps('net-001')).rejects.toThrow('dados inválidos')
  })

  it.each([{ app }, { app, clientSecret: ' ' }, { app: { ...app, scopes: null }, clientSecret: 'secret' },
    { app: { ...app, networkId: 'outra' }, clientSecret: 'secret' }])('recusa criação incompleta: %#', async value => {
    server.use(http.post('*/api/v1/satellite/apps', () => HttpResponse.json(value)))
    await expect(createSatelliteApp(payload)).rejects.toThrow('dados inválidos')
  })

  it.each([{ ...app, active: true }, { ...app, id: 'outro-id', active: false }, null])(
    'recusa confirmação inválida de inativação: %#', async value => {
      server.use(http.patch('*/api/v1/satellite/apps/:id/deactivate', () => HttpResponse.json(value)))
      await expect(deactivateSatelliteApp(app.id)).rejects.toThrow('dados inválidos')
    },
  )

  it.each([{}, { clientSecret: '' }, { clientSecret: 123 }, null])('recusa rotação sem segredo válido: %#', async value => {
    server.use(http.post('*/api/v1/satellite/apps/:id/rotate-secret', () => HttpResponse.json(value)))
    await expect(rotateSatelliteSecret(app.id)).rejects.toThrow('dados inválidos')
  })

  beforeEach(() => {
    resetSatelliteMockState()
  })

  it('fetchSatelliteApps retorna lista filtrada por networkId', async () => {
    const apps = await fetchSatelliteApps('net-001')
    expect(apps.length).toBeGreaterThan(0)
    expect(apps.every(a => a.networkId === 'net-001')).toBe(true)
  })

  it('createSatelliteApp cadastra aplicação e retorna segredo uma única vez', async () => {
    const payload = {
      name: 'Novo PDV Teste',
      clientId: 'pdv-teste-999',
      networkId: 'net-001',
      scopes: ['vouchers:redeem' as const, 'vouchers:issue' as const],
    }

    const response = await createSatelliteApp(payload)

    expect(response.app.id).toBeDefined()
    expect(response.app.name).toBe(payload.name)
    expect(response.app.clientId).toBe(payload.clientId)
    expect(response.app.active).toBe(true)
    expect(response.clientSecret).toBeDefined()
    expect(response.clientSecret.startsWith('sec_')).toBe(true)
  })

  it('deactivateSatelliteApp inativa aplicação com sucesso', async () => {
    const deactivated = await deactivateSatelliteApp('sat-001')
    expect(deactivated.id).toBe('sat-001')
    expect(deactivated.active).toBe(false)

    // Consulta novamente e confirma que active é false
    const apps = await fetchSatelliteApps('net-001')
    const updated = apps.find(a => a.id === 'sat-001')
    expect(updated?.active).toBe(false)
  })

  it('parseSatelliteApp lê isActive e aceita o alias active quando não conflita', () => {
    const parsed = parseSatelliteApp({
      id: 'sat-x',
      name: 'PDV',
      clientId: 'pdv-x',
      networkId: 'net-001',
      scopes: ['campaigns:read'],
      isActive: true,
      createdAt: '2026-09-15T10:30:00Z',
    })
    expect(parsed?.active).toBe(true)
    expect(parseSatelliteApp({
      id: 'sat-x',
      name: 'PDV',
      clientId: 'pdv-x',
      networkId: 'net-001',
      scopes: ['campaigns:read'],
      active: true,
      createdAt: '2026-09-15T10:30:00Z',
    })?.active).toBe(true)
  })

  it('rotateSatelliteSecret gera novo segredo para a aplicação', async () => {
    const response = await rotateSatelliteSecret('sat-001')
    expect(response.clientSecret).toBeDefined()
    expect(response.clientSecret.startsWith('sec_')).toBe(true)
  })
})
