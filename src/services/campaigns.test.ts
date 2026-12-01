import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { initialCampaignDraft, readSavedCampaignId } from '../data/campaignDraft'
import { server } from '../mocks/server'
import { api } from './api'
import { campaignDraftStorageKey } from '../data/campaignDraft'
import {
  apiScopeLines,
  redemptionTargetsBody,
  redemptionWindowsBody,
  campaignPersistBlocker,
  campaignPersistNotices,
  campaignToDraft,
  duplicateCampaign,
  fetchCampaignDetails,
  fetchNetworkCampaigns,
  formatBenefit,
  campaignItemBody,
  saveCampaignDraft,
  partialSaveNote,
  scopeBody,
  scopeSummary,
  toHomeOverview,
  toListCampaign,
  readApiCampaign,
  toCampaignDetails,
  limitShare,
  type ApiCampaign,
} from './campaigns'

const campaign: ApiCampaign = {
  id: '0199e3a0-0000-7000-8000-000000000111',
  networkId: '0199e3a0-0000-7000-8000-000000000001',
  name: 'Volta às Aulas',
  description: 'Campanha da rede',
  startsAt: '2026-10-01T08:00:00-03:00',
  endsAt: '2026-10-31T23:59:00-03:00',
  status: 'Active',
  totalVoucherLimit: 100,
  issuedVouchers: 0,
  reservedVouchers: 0,
  redeemedVouchers: 0,
  expiredVouchers: 0,
  items: [{ benefitType: 'Percentage', benefitValue: 10, categoryId: null }],
}

const networkScope = { mode: 'network' as const, networkChannels: ['physical' as const], storeIds: [], storeChannels: [] }

describe('campanhas da rede', () => {
  it.each(['UnknownStatus', 'constructor'])('recusa status fora do enum da API local: %s', status => {
    expect(() => readApiCampaign({ ...campaign, status })).toThrow('Resposta inesperada')
    expect(() => toListCampaign({ ...campaign, status })).toThrow('Status inesperado')
  })

  it('usa o relógio atual no detalhe remoto e mantém o status definido pelo servidor', () => {
    const now = Date.parse('2026-10-05T12:00:00Z')
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now)
    try {
      expect(toCampaignDetails(campaign)).toMatchObject({
        status: 'active',
        referenceAt: new Date(now).toISOString(),
        metrics: { issued: 0, reserved: 0 },
      })
      expect(toCampaignDetails({ ...campaign, status: 'Paused' }).status).toBe('paused')
    } finally { clock.mockRestore() }
  })
  it.each(['teto', 'lote', 'restrições'] as const)('impede envio parcial de configuração incompatível: %s', async kind => {
    const draft = structuredClone(initialCampaignDraft)
    if (kind === 'teto') draft.benefits.maximumDiscount = '150,00'
    if (kind === 'lote') draft.benefits.generationMode = 'batch'
    if (kind === 'restrições') draft.rules.restrictions.push({ ...draft.rules.restrictions[0], id: 'restriction-extra' })
    const original = JSON.stringify(draft)
    localStorage.setItem(campaignDraftStorageKey, original)
    const post = vi.spyOn(api, 'post')
    const put = vi.spyOn(api, 'put')
    try {
      expect(campaignPersistBlocker(draft)).toBeTruthy()
      await expect(saveCampaignDraft('rede', draft, null)).rejects.toThrow(/API/)
      expect(post).not.toHaveBeenCalled()
      expect(put).not.toHaveBeenCalled()
      expect(localStorage.getItem(campaignDraftStorageKey)).toBe(original)
      expect(readSavedCampaignId()).toBeNull()
    } finally { post.mockRestore(); put.mockRestore() }
  })

  it('avisa que o lote é gerado no início da vigência', () => {
    const draft = structuredClone(initialCampaignDraft)
    draft.benefits.generationMode = 'batch'
    expect(campaignPersistNotices(draft)[0]).toBe(
      'Os vouchers são gerados no início da vigência. A validade em dias é o prazo de uso, igual para todos; o fim da campanha não encerra o voucher.',
    )
  })

  it('aceita o lote quando a união cabe no teto e recusa quando passa', () => {
    const draft = structuredClone(initialCampaignDraft)
    draft.benefits.generationMode = 'batch'
    draft.benefits.quantityPerCustomer = '2'
    draft.benefits.maxVouchers = '6'
    expect(campaignPersistBlocker(draft, { groupIds: ['grupo'], uniqueCustomers: 3 })).toBeNull()
    expect(campaignPersistBlocker(draft, { groupIds: ['grupo'], uniqueCustomers: 4 })).toMatch(/API/)
    expect(campaignPersistBlocker(draft)).toMatch(/API/)
  })

  it('ignora teto antigo do percentual quando a escolha atual é valor fixo', () => {
    const draft = structuredClone(initialCampaignDraft)
    draft.benefits.discountType = 'fixed'
    draft.benefits.maximumDiscount = '150,00'
    expect(campaignPersistBlocker(draft)).toBeNull()
  })

  it('traduz status, limite, escopo e o benefício do primeiro item', () => {
    const overview = toHomeOverview([{ ...campaign, issuedVouchers: 40, reservedVouchers: 10 }])

    expect(overview.campaigns[0]).toMatchObject({
      name: 'Volta às Aulas',
      start: '2026-10-01',
      end: '2026-10-31',
      status: 'active',
      vouchers: 100,
      usage: 50,
      benefit: '10% OFF',
    })
    expect(overview.featured?.title).toBe('Volta às Aulas')
    expect(formatBenefit({ benefitType: 'FixedAmount', benefitValue: 20, categoryId: null })).toBe('R$ 20 OFF')
  })

  it('mostra confirmados e reservas no detalhe', () => {
    const details = toCampaignDetails({ ...campaign, issuedVouchers: 40, reservedVouchers: 10 })
    expect(details.metrics).toMatchObject({ issued: 40, reserved: 10, used: 0, issueLimit: 100 })
  })

  it('contador ausente ou inválido fica em zero', () => {
    const read = readApiCampaign({ ...campaign, issuedVouchers: undefined, reservedVouchers: 'x' })
    expect(read).toMatchObject({ issuedVouchers: 0, reservedVouchers: 0 })
    expect(toListCampaign(read).usage).toBe(0)
    expect(limitShare(4, 6, null)).toBe(0)
  })

  it('lista vazia não tem destaque', () => {
    expect(toHomeOverview([])).toEqual({ featured: null, categories: [], campaigns: [] })
  })

  it('administrador não chama a API', async () => {
    const get = vi.spyOn(api, 'get')
    await expect(fetchNetworkCampaigns(null)).resolves.toEqual([])
    expect(get).not.toHaveBeenCalled()
    get.mockRestore()
  })

  it('analista recebe as campanhas do GET', async () => {
    const items = await fetchNetworkCampaigns('0199e3a0-0000-7000-8000-000000000001')
    expect(items[0]?.name).toBe('Volta às Aulas')
    expect(items[0]?.items[0]?.benefitValue).toBe(10)
  })

  it('não envia benefício extra', () => {
    const extra = {
      ...initialCampaignDraft,
      benefits: { ...initialCampaignDraft.benefits, addedBenefits: [{ type: 'percentage' as const, value: '5' }] },
    }
    expect(campaignPersistBlocker(extra)).toMatch(/um benefício por alvo/)
    expect(campaignPersistBlocker(initialCampaignDraft)).toBeNull()
  })

  it('cria uma vez e reaproveita o id se um PUT falhar', async () => {
    const posts: string[] = []
    const onRequest = ({ request }: { request: Request }) => {
      if (request.method === 'POST' && request.url.includes('/api/v1/campaigns')) posts.push(request.url)
    }
    server.events.on('request:start', onRequest)
    let failItems = true
    server.use(http.put('*/api/v1/campaigns/:id/items', () => {
      if (failItems) {
        failItems = false
        return HttpResponse.json({ detail: 'Falha ao gravar os itens.' }, { status: 422 })
      }
      return HttpResponse.json({ id: 'ok' })
    }))
    const draft = {
      ...initialCampaignDraft,
      information: { ...initialCampaignDraft.information, name: 'Campanha da API' },
      scope: networkScope,
    }

    // A campanha já existe: a mensagem diz onde parou e que salvar de novo completa (US-041, F-07).
    await expect(saveCampaignDraft('0199e3a0-0000-7000-8000-000000000001', draft, null)).rejects.toThrow(
      `Falha ao gravar os itens. ${partialSaveNote('Alvos e benefícios')}`,
    )
    const id = readSavedCampaignId()
    expect(posts).toHaveLength(1)
    expect(id).toBeTruthy()
    await expect(saveCampaignDraft('0199e3a0-0000-7000-8000-000000000001', draft, id)).resolves.toMatchObject({ id })
    expect(posts).toHaveLength(1)
    server.events.removeListener('request:start', onRequest)
  })
})

describe('escopo e edição do rascunho (US-021)', () => {
  const stores = [
    { id: 'loja-centro', code: '001', name: 'Loja Centro', channels: ['physical' as const] },
    { id: 'loja-online', code: '003', name: 'Loja Online', channels: ['virtual' as const] },
    { id: 'loja-mista', code: '004', name: 'Loja Mista', channels: ['physical' as const, 'virtual' as const] },
  ]

  it('envia a rede com os canais dela', () => {
    expect(scopeBody({ mode: 'network', networkChannels: ['physical', 'virtual'], storeIds: ['loja-centro'], storeChannels: [] }))
      .toEqual([{ regionId: null, establishmentId: null, channels: ['Physical', 'Virtual'] }])
  })

  it('envia cada loja só com os canais escolhidos que ela opera', () => {
    const body = scopeBody(
      { mode: 'stores', networkChannels: [], storeIds: ['loja-centro', 'loja-online', 'loja-mista'], storeChannels: ['physical'] },
      stores,
    )

    expect(body).toEqual([
      { regionId: null, establishmentId: 'loja-centro', channels: ['Physical'] },
      { regionId: null, establishmentId: 'loja-mista', channels: ['Physical'] },
    ])
  })

  it('resume o escopo gravado na listagem', () => {
    const store = { regionId: null, establishmentId: 'loja-centro', name: 'Loja Centro', code: '001', channels: ['Physical'] }
    const region = { regionId: 'r1', establishmentId: null, name: 'Região Norte', code: null, channels: ['Virtual'] }

    expect(scopeSummary(undefined)).toBe('Não definido')
    expect(scopeSummary([{ ...store, establishmentId: null, name: null, code: null }])).toBe('Rede')
    expect(scopeSummary([store])).toBe('001 — Loja Centro')
    expect(scopeSummary([store, region])).toBe('2 locais')
    expect(toListCampaign({ ...campaign, scopes: [region] }).scope).toBe('Região Norte')
  })

  it('mostra no detalhe uma linha por local, cada uma com os seus canais (US-033)', () => {
    const centro = { regionId: null, establishmentId: 'loja-centro', name: 'Loja Centro', code: '001', channels: ['Physical'] }
    const online = { regionId: null, establishmentId: 'loja-online', name: 'Loja Online', code: '003', channels: ['Virtual'] }
    const region = { regionId: 'r1', establishmentId: null, name: 'Norte', code: null, channels: ['Virtual', 'Physical'] }
    const network = { regionId: null, establishmentId: null, name: null, code: null, channels: ['Physical'] }

    expect(apiScopeLines([centro, online])).toEqual([
      { location: '001 — Loja Centro', channels: 'Físico' },
      { location: '003 — Loja Online', channels: 'Virtual' },
    ])
    expect(apiScopeLines([network])).toEqual([{ location: 'Toda a rede', channels: 'Físico' }])
    expect(apiScopeLines([region])).toEqual([{ location: 'Região Norte', channels: 'Físico e Virtual' }])
    expect(apiScopeLines(undefined)).toEqual([{ location: 'Locais', channels: 'Não definidos' }])
  })

  it('monta PUT items com productCode exclusivo e une o seletor', () => {
    const draft = {
      ...initialCampaignDraft,
      benefits: {
        ...initialCampaignDraft.benefits,
        application: 'specific' as const,
        targetType: 'product' as const,
        targetIds: ['p1', 'p2'],
        productCodes: 'SKU-A\nsku-b',
      },
    }
    const items = campaignItemBody(draft, [
      { value: 'p1', code: 'SKU-A' },
      { value: 'p2', code: 'OTHER' },
    ])

    expect(items).toEqual([
      expect.objectContaining({ targetType: 'Product', productCode: 'SKU-A' }),
      expect.objectContaining({ targetType: 'Product', productCode: 'sku-b' }),
      expect.objectContaining({ targetType: 'Product', productId: 'p2' }),
    ])
    expect(items[0]).not.toHaveProperty('productId')
    expect(items[1]).not.toHaveProperty('productId')
    expect(items[2]).not.toHaveProperty('productCode')
  })

  it('grava nome e vigência e o escopo ao salvar uma campanha que já existe', async () => {
    const requests: string[] = []
    const onRequest = ({ request }: { request: Request }) => { requests.push(`${request.method} ${new URL(request.url).pathname}`) }
    server.events.on('request:start', onRequest)
    const id = '0199e3a0-0000-7000-8000-000000000111'
    const draft = { ...initialCampaignDraft, scope: networkScope }

    await saveCampaignDraft('0199e3a0-0000-7000-8000-000000000001', draft, id, { description: 'Campanha da rede' })

    server.events.removeListener('request:start', onRequest)
    expect(requests).toContain(`PUT /api/v1/campaigns/${id}`)
    expect(requests).toContain(`PUT /api/v1/campaigns/${id}/scopes`)
    expect(requests.some(request => request.startsWith('POST'))).toBe(false)
  })

  it('reabre a campanha no formato do assistente e avisa o que a tela não mostra', () => {
    const { draft, notices } = campaignToDraft({
      ...campaign,
      status: 'Draft',
      totalVoucherLimit: 500,
      perCustomerVoucherLimit: 2,
      audienceType: 'AllCustomers',
      voucherValidity: { type: 'FixedDate', amount: null, unit: null, validUntil: '2026-12-31T23:59:00-03:00', cap: null },
      minPurchaseAmount: 50,
      maxPurchaseAmount: 1500.5,
      conditions: [
        { type: 'PurchaseTotal', minAmount: 200, minQuantity: null, categoryId: null, productId: null },
        { type: 'Category', minAmount: null, minQuantity: null, categoryId: 'c1', productId: null },
      ],
      items: [
        { targetType: 'Category', categoryId: 'c1', productId: null, benefitType: 'FixedAmount', benefitValue: 20 },
        { targetType: 'Category', categoryId: 'c2', productId: null, benefitType: 'FixedAmount', benefitValue: 20 },
      ],
      scopes: [
        { regionId: null, establishmentId: 'loja-centro', name: 'Loja Centro', code: '001', channels: ['Physical'] },
        { regionId: null, establishmentId: 'loja-online', name: 'Loja Online', code: '003', channels: ['Virtual'] },
        { regionId: 'r1', establishmentId: null, name: 'Região Norte', code: null, channels: ['Physical'] },
      ],
    })

    expect(draft.information).toMatchObject({ name: 'Volta às Aulas', start: '2026-10-01T08:00', end: '2026-10-31T23:59', voucherDurationDays: '' })
    expect(draft.benefits).toMatchObject({
      discountType: 'fixed', fixedAmount: '20,00', application: 'specific', targetType: 'category',
      targetIds: ['c1', 'c2'], maxVouchers: '500', limitPerCustomer: '2',
    })
    expect(draft.rules.conditions).toEqual([{ id: 'condition-1', type: 'purchase-total', operator: 'gte', value: '200,00' }])
    expect(draft.rules.restrictions).toEqual([{ id: 'restriction-1', type: 'purchase-value', minimum: '50,00', maximum: '1500,50' }])
    expect(draft.scope).toEqual({ mode: 'stores', networkChannels: [], storeIds: ['loja-centro', 'loja-online'], storeChannels: ['physical', 'virtual'] })
    expect(notices.join(' ')).toMatch(/validade gravada/)
    expect(notices.join(' ')).toMatch(/Condições de categoria/)
    expect(notices.join(' ')).toMatch(/Regiões gravadas/)
  })

  it('reabre alvos de produto na lista de códigos e no seletor', () => {
    const { draft } = campaignToDraft({
      ...campaign,
      status: 'Draft',
      items: [
        { targetType: 'Product', categoryId: null, productId: 'p1', productCode: 'CAM-DEMO', benefitType: 'Percentage', benefitValue: 10 },
        { targetType: 'Product', categoryId: null, productId: null, productCode: 'TEN-DEMO', benefitType: 'Percentage', benefitValue: 10 },
      ],
    })

    expect(draft.benefits.application).toBe('specific')
    expect(draft.benefits.targetType).toBe('product')
    expect(draft.benefits.targetIds).toEqual(['p1'])
    expect(draft.benefits.productCodes).toBe('CAM-DEMO\nTEN-DEMO')
  })

  it('propaga codes do 422 no PUT items', async () => {
    const id = '0199e3a0-0000-7000-8000-000000000111'
    server.use(http.put('*/api/v1/campaigns/:id/items', () => HttpResponse.json({
      status: 422,
      detail: 'Um ou mais códigos de produto não existem no catálogo.',
      code: 'CAMPAIGN_ITEM_PRODUCT_CODE_NOT_FOUND',
      codes: ['ZZZ-NOPE'],
    }, { status: 422 })))
    const draft = {
      ...initialCampaignDraft,
      benefits: {
        ...initialCampaignDraft.benefits,
        application: 'specific' as const,
        targetType: 'product' as const,
        productCodes: 'ZZZ-NOPE',
      },
      scope: networkScope,
    }

    await expect(saveCampaignDraft('0199e3a0-0000-7000-8000-000000000001', draft, id)).rejects.toMatchObject({
      message: expect.stringMatching(/ZZZ-NOPE/),
      codes: ['ZZZ-NOPE'],
    })
  })

  it('duplica e devolve o id da cópia; o 422 mostra o detail', async () => {
    const id = await duplicateCampaign('0199e3a0-0000-7000-8000-000000000111', {
      name: 'Volta às Aulas 2', startsAt: '2026-12-01T08:00', endsAt: '2026-12-24T23:59',
    })
    expect(id).toMatch(/^0199e3a0-0000-7000-8000-0000000003/)

    server.use(http.post('*/api/v1/campaigns/:id/duplicate', () =>
      HttpResponse.json({ status: 422, detail: 'O início não pode ser anterior ao minuto atual.', code: 'CAMPAIGN_START_IN_PAST' }, { status: 422 })))
    await expect(duplicateCampaign(id, { name: '', startsAt: '2026-01-01T08:00', endsAt: '2026-01-02T08:00' }))
      .rejects.toThrow('O início não pode ser anterior ao minuto atual.')
  })
})

describe('uso do voucher na API (US-034)', () => {
  const redemption = {
    categoryIds: ['cat-mochilas'],
    productIds: ['prod-caneta'],
    windows: [
      { id: 'w1', days: ['Sunday' as const, 'Saturday' as const], start: '08:00', end: '12:00' },
      { id: 'w2', days: ['Friday' as const], start: '22:00', end: '01:59' },
    ],
  }

  it('monta os corpos dos dois PUT com os dias na ordem da semana', () => {
    expect(redemptionTargetsBody(redemption)).toEqual([
      { targetType: 'Category', categoryId: 'cat-mochilas', productId: null, productCode: null },
      { targetType: 'Product', categoryId: null, productId: 'prod-caneta', productCode: null },
    ])
    expect(redemptionWindowsBody(redemption)).toEqual([
      { daysOfWeek: ['Saturday', 'Sunday'], start: '08:00', end: '12:00' },
      { daysOfWeek: ['Friday'], start: '22:00', end: '01:59' },
    ])
    expect(redemptionTargetsBody({ categoryIds: [], productIds: [], windows: [] })).toEqual([])
  })

  it('grava os alvos e as janelas ao salvar o rascunho, inclusive vazios', async () => {
    const bodies: Record<string, unknown> = {}
    const onRequest = async ({ request }: { request: Request }) => {
      const path = new URL(request.url).pathname
      if (path.endsWith('/redemption-targets') || path.endsWith('/redemption-windows')) {
        bodies[path.split('/').pop() ?? ''] = await request.clone().json()
      }
    }
    server.events.on('request:start', onRequest)
    const id = '0199e3a0-0000-7000-8000-000000000111'

    await saveCampaignDraft('0199e3a0-0000-7000-8000-000000000001', { ...initialCampaignDraft, scope: networkScope, redemption }, id)
    await vi.waitFor(() => expect(Object.keys(bodies)).toHaveLength(2))
    expect(bodies['redemption-targets']).toEqual({ targets: redemptionTargetsBody(redemption) })
    expect(bodies['redemption-windows']).toEqual({ windows: redemptionWindowsBody(redemption) })

    await saveCampaignDraft('0199e3a0-0000-7000-8000-000000000001', { ...initialCampaignDraft, scope: networkScope }, id)
    await vi.waitFor(() => expect(bodies['redemption-windows']).toEqual({ windows: [] }))
    expect(bodies['redemption-targets']).toEqual({ targets: [] })
    server.events.removeListener('request:start', onRequest)
  })

  it('reabre alvos e janelas do GET e avisa o produto gravado só por código', () => {
    const { draft, notices } = campaignToDraft({
      ...campaign,
      status: 'Draft',
      redemptionTargets: [
        { id: 'rt1', targetType: 'Category', categoryId: 'cat-mochilas', productId: null, productCode: null },
        { id: 'rt2', targetType: 'Product', categoryId: null, productId: 'prod-caneta', productCode: '001' },
        { id: 'rt3', targetType: 'Product', categoryId: null, productId: null, productCode: 'SO-CODIGO' },
      ],
      redemptionWindows: [{ daysOfWeek: ['Sunday', 'Saturday'], start: '08:00', end: '12:00' }],
    })

    expect(draft.redemption).toEqual({
      categoryIds: ['cat-mochilas'],
      productIds: ['prod-caneta'],
      windows: [{ id: 'redemption-window-1', days: ['Saturday', 'Sunday'], start: '08:00', end: '12:00' }],
    })
    expect(notices.join(' ')).toMatch(/gravados só por código/)
    expect(campaignToDraft({ ...campaign, status: 'Draft' }).draft.redemption).toEqual({ categoryIds: [], productIds: [], windows: [] })
  })

  it('o detalhe de um Guid busca o nome da categoria de uso no catálogo ativo', async () => {
    const id = '0199e3a0-0000-7000-8000-000000000999'
    server.use(
      http.get(`*/api/v1/campaigns/${id}`, () => HttpResponse.json({
        ...campaign,
        id,
        networkId: null,
        redemptionTargets: [{ id: 'rt1', targetType: 'Category', categoryId: 'cat-mochilas', productId: null, productCode: null }],
        redemptionWindows: [{ daysOfWeek: ['Saturday', 'Sunday'], start: '08:00', end: '12:00' }],
      })),
      http.get('*/api/v1/categories', () => HttpResponse.json([{ id: 'cat-mochilas', name: 'Mochilas' }])),
    )

    const details = await fetchCampaignDetails(id)
    const usage = details?.info.find(section => section.title === 'Uso do voucher')

    expect(usage?.items).toEqual([
      { label: 'Onde usar', value: 'Categoria: Mochilas' },
      { label: 'Quando usar', value: 'Sábado e domingo, 08:00–12:00' },
    ])
  })

  it('mostra no detalhe onde e quando usar em texto humano', () => {
    const names = {
      categories: new Map([['cat-mochilas', 'Mochilas']]),
      products: new Map<string, string>(),
    }
    const details = toCampaignDetails({
      ...campaign,
      redemptionTargets: [
        { id: 'rt1', targetType: 'Category', categoryId: 'cat-mochilas', productId: null, productCode: null },
        { id: 'rt2', targetType: 'Product', categoryId: null, productId: 'prod-x', productCode: 'X-01' },
      ],
      redemptionWindows: [{ daysOfWeek: ['Friday'], start: '22:00', end: '01:59' }],
    }, [], names)
    const usage = details.info.find(section => section.title === 'Uso do voucher')

    expect(usage?.items).toEqual([
      { label: 'Onde usar', value: 'Categoria: Mochilas · Produto: código X-01' },
      { label: 'Quando usar', value: 'Sexta, 22:00–01:59 (vira a noite)' },
    ])
    expect(toCampaignDetails(campaign).info.find(section => section.title === 'Uso do voucher')?.items).toEqual([
      { label: 'Onde usar', value: 'Mesmos produtos da concessão' },
      { label: 'Quando usar', value: 'Qualquer dia e horário' },
    ])
  })
})

describe('ids nas URLs da API (US-039, F-03)', () => {
  it('codifica o id da campanha no caminho da chamada', async () => {
    const paths: string[] = []
    server.use(http.get('*/api/v1/campaigns/:id', ({ request }) => {
      paths.push(new URL(request.url).pathname)
      return HttpResponse.json({ status: 404 }, { status: 404 })
    }))

    await fetchCampaignDetails('../networks?x=1').catch(() => undefined)

    expect(paths).toEqual(['/api/v1/campaigns/..%2Fnetworks%3Fx%3D1'])
  })
})

describe('gravação do rascunho que para no meio (US-041, F-07)', () => {
  const networkId = '0199e3a0-0000-7000-8000-000000000001'
  const draft = {
    ...initialCampaignDraft,
    information: { ...initialCampaignDraft.information, name: 'Campanha da API' },
    scope: networkScope,
  }

  it('falha no POST inicial não fala em rascunho gravado', async () => {
    localStorage.clear()
    server.use(http.post('*/api/v1/campaigns', () => HttpResponse.json({ detail: 'Rede inativa.' }, { status: 422 })))

    await expect(saveCampaignDraft(networkId, draft, null)).rejects.toThrow(/^Rede inativa\.$/)
    expect(readSavedCampaignId()).toBeNull()
  })

  it('num rascunho que já existia, a recusa do escopo aponta "Onde vale"', async () => {
    server.use(http.put('*/api/v1/campaigns/:id/scopes', () => HttpResponse.json({ detail: 'Loja inativa.' }, { status: 422 })))

    await expect(saveCampaignDraft(networkId, draft, '0199e3a0-0000-7000-8000-000000000111')).rejects.toThrow(
      `Loja inativa. ${partialSaveNote('Onde vale')}`,
    )
  })
})

