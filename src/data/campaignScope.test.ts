import { describe, expect, it } from 'vitest'
import { campaignScopeLines, campaignScopeTree, regionLabel, storeScopeChannels, validateCampaignScope, type CampaignStore } from './campaignScope'

const stores: CampaignStore[] = [
  { id: 'loja-centro', code: '001', name: 'Loja Centro', channels: ['physical'] },
  { id: 'loja-online', code: '003', name: 'Loja Online', channels: ['virtual'] },
  { id: 'loja-demo', code: '009', name: 'Loja demonstrativa' },
]

describe('escopo por loja e canal (US-021)', () => {
  it('cada loja recebe os canais escolhidos que ela opera', () => {
    expect(storeScopeChannels(stores[0], ['physical', 'virtual'])).toEqual(['physical'])
    expect(storeScopeChannels(stores[1], ['physical'])).toEqual([])
    expect(storeScopeChannels(stores[2], ['virtual'])).toEqual(['virtual'])
  })

  it('acusa a loja que não opera nenhum dos canais escolhidos', () => {
    const errors = validateCampaignScope(
      { mode: 'stores', networkChannels: [], storeIds: ['loja-centro', 'loja-online'], storeChannels: ['physical'] },
      stores,
    )

    expect(errors.stores).toBe('A loja 003 — Loja Online não opera nenhum dos canais escolhidos.')
  })

  it('aceita lojas com canais diferentes quando cada uma opera algum escolhido', () => {
    const errors = validateCampaignScope(
      { mode: 'stores', networkChannels: [], storeIds: ['loja-centro', 'loja-online', 'loja-demo'], storeChannels: ['physical', 'virtual'] },
      stores,
    )

    expect(errors).toEqual({})
  })
})

describe('onde a campanha vale (US-033)', () => {
  const both = ['physical', 'virtual'] as const

  it('toda a rede vira uma linha com os canais marcados', () => {
    expect(campaignScopeLines({ mode: 'network', networkChannels: ['physical'], storeIds: ['loja-centro'], storeChannels: ['virtual'] }, stores))
      .toEqual([{ location: 'Toda a rede', channels: 'Físico' }])
    expect(campaignScopeLines({ mode: 'network', networkChannels: ['virtual', 'physical'], storeIds: [], storeChannels: [] }, stores))
      .toEqual([{ location: 'Toda a rede', channels: 'Físico e Virtual' }])
  })

  it('lista cada loja com o canal que ela recebe, não a união dos canais', () => {
    const lines = campaignScopeLines({ mode: 'stores', networkChannels: [], storeIds: ['loja-centro', 'loja-online'], storeChannels: [...both] }, stores)

    expect(lines).toEqual([
      { location: '001 — Loja Centro', channels: 'Físico' },
      { location: '003 — Loja Online', channels: 'Virtual' },
    ])
  })

  it('agrupa as lojas pela região na árvore e aponta o canal que a loja não opera', () => {
    const withRegions: CampaignStore[] = [
      { ...stores[0], regionName: 'Região Norte' },
      { ...stores[1], regionName: 'Sul' },
      { id: 'loja-norte-2', code: '004', name: 'Loja Norte 2', channels: ['physical', 'virtual'], regionName: 'Região Norte' },
    ]
    const tree = campaignScopeTree({ mode: 'stores', networkChannels: [], storeIds: ['loja-centro', 'loja-online', 'loja-norte-2'], storeChannels: [...both] }, withRegions)

    expect(tree).toEqual({
      mode: 'stores',
      regions: [
        {
          name: 'Região Norte',
          stores: [
            { id: 'loja-centro', label: '001 — Loja Centro', channels: ['physical'], missingChannels: ['virtual'] },
            { id: 'loja-norte-2', label: '004 — Loja Norte 2', channels: ['physical', 'virtual'], missingChannels: [] },
          ],
        },
        { name: 'Sul', stores: [{ id: 'loja-online', label: '003 — Loja Online', channels: ['virtual'], missingChannels: ['physical'] }] },
      ],
    })
    expect(regionLabel('Sul')).toBe('Região Sul')
    expect(regionLabel('Região Norte')).toBe('Região Norte')
  })

  it('sem região conhecida, as lojas ficam direto sob a rede', () => {
    const tree = campaignScopeTree({ mode: 'stores', networkChannels: [], storeIds: ['loja-demo'], storeChannels: ['virtual'] }, stores)
    expect(tree).toEqual({ mode: 'stores', regions: [{ name: null, stores: [{ id: 'loja-demo', label: '009 — Loja demonstrativa', channels: ['virtual'], missingChannels: [] }] }] })
  })
})
