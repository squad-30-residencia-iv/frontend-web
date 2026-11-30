import { createFormSchema, formErrors } from '../schemas/validation'
import type { CampaignChannel, CampaignDraft } from '../types/campaign'

export interface CampaignStore {
  id: string
  code: string
  name: string
  /** Canais que a loja opera (PR-11). Ausente no catálogo local de demonstração. */
  channels?: CampaignChannel[]
  /** Nome da região da loja, quando o catálogo veio da API. */
  regionName?: string
}

/** Canais que a loja recebe: os escolhidos que ela opera. Sem a lista da loja, todos os escolhidos. */
export function storeScopeChannels(store: CampaignStore | undefined, selected: readonly CampaignChannel[]): CampaignChannel[] {
  if (!store?.channels) return [...selected]
  return selected.filter(channel => store.channels?.includes(channel))
}

const channelOrder: readonly CampaignChannel[] = ['physical', 'virtual']
const channelLabels: Record<CampaignChannel, string> = { physical: 'Físico', virtual: 'Virtual' }

/** "Físico", "Virtual" ou "Físico e Virtual", sempre nessa ordem. */
export function formatScopeChannels(channels: readonly CampaignChannel[]): string {
  return channelOrder.filter(channel => channels.includes(channel)).map(channel => channelLabels[channel]).join(' e ')
}

export function storeLabel(store: Pick<CampaignStore, 'code' | 'name'>): string {
  return store.code ? `${store.code} — ${store.name}` : store.name
}

/** "Norte" vira "Região Norte"; não repete o prefixo se o nome já o tiver. */
export function regionLabel(name: string): string {
  const trimmed = name.trim()
  return /^regi[aã]o\s/i.test(trimmed) ? trimmed : `Região ${trimmed}`
}

/** Uma linha por local, com o canal ao lado (revisão e detalhe). */
export interface CampaignScopeLine {
  location: string
  channels: string
}

export interface CampaignScopeTreeStore {
  id: string
  label: string
  /** Canais que a loja recebe: os marcados que ela opera. */
  channels: CampaignChannel[]
  /** Canais marcados que a loja não opera. */
  missingChannels: CampaignChannel[]
}

export interface CampaignScopeTreeRegion {
  /** null quando o catálogo não informa a região. */
  name: string | null
  stores: CampaignScopeTreeStore[]
}

export type CampaignScopeTree =
  | { mode: 'network'; channels: CampaignChannel[] }
  | { mode: 'stores'; regions: CampaignScopeTreeRegion[] }

export const noStoreChannelText = 'nenhum canal marcado que a loja opera'

// Catálogo local demonstrativo; substituir pelo serviço de lojas na integração.
export const campaignStores: readonly CampaignStore[] = [
  { id: 'store-center', code: '001', name: 'Loja Centro' },
  { id: 'store-shopping', code: '002', name: 'Loja Shopping' },
  { id: 'store-online', code: '003', name: 'Loja Online' },
]

export function campaignScopeTree(
  scope: CampaignDraft['scope'],
  stores: readonly CampaignStore[] = campaignStores,
): CampaignScopeTree {
  if (scope.mode === 'network') {
    return { mode: 'network', channels: channelOrder.filter(channel => scope.networkChannels.includes(channel)) }
  }

  const regions: CampaignScopeTreeRegion[] = []
  for (const id of scope.storeIds) {
    const store = stores.find(item => item.id === id)
    const channels = channelOrder.filter(channel => storeScopeChannels(store, scope.storeChannels).includes(channel))
    const name = store?.regionName ?? null
    let region = regions.find(item => item.name === name)
    if (!region) {
      region = { name, stores: [] }
      regions.push(region)
    }
    region.stores.push({
      id,
      label: store ? storeLabel(store) : 'Loja indisponível',
      channels,
      missingChannels: channelOrder.filter(channel => scope.storeChannels.includes(channel) && !channels.includes(channel)),
    })
  }
  return { mode: 'stores', regions }
}

export function campaignScopeLines(
  scope: CampaignDraft['scope'],
  stores: readonly CampaignStore[] = campaignStores,
): CampaignScopeLine[] {
  const tree = campaignScopeTree(scope, stores)
  if (tree.mode === 'network') {
    return [{ location: 'Toda a rede', channels: formatScopeChannels(tree.channels) || 'Não informado' }]
  }

  const lines = tree.regions.flatMap(region => region.stores.map(store => ({
    location: store.label,
    channels: formatScopeChannels(store.channels) || (scope.storeChannels.length ? noStoreChannelText : 'Não informado'),
  })))
  return lines.length ? lines : [{ location: 'Lojas específicas', channels: 'Nenhuma loja adicionada' }]
}

export function newCampaignScope(): CampaignDraft['scope'] {
  return {
    mode: 'stores',
    networkChannels: [],
    storeIds: [],
    storeChannels: [],
  }
}

export type CampaignScopeErrors = Partial<Record<'stores' | 'networkChannels' | 'storeChannels', string>>

function collectCampaignScopeErrors(
  scope: CampaignDraft['scope'],
  stores: readonly CampaignStore[] = campaignStores,
): CampaignScopeErrors {
  const errors: CampaignScopeErrors = {}

  if (scope.mode === 'network') {
    if (!scope.networkChannels.length) {
      errors.networkChannels = 'Selecione ao menos um canal para toda a rede.'
    }
    return errors
  }

  const hasValidStores = scope.storeIds.length > 0
    && scope.storeIds.every(id => stores.some(store => store.id === id))

  if (!hasValidStores) {
    errors.stores = 'Adicione ao menos uma loja específica.'
  }
  if (!scope.storeChannels.length) {
    errors.storeChannels = 'Selecione ao menos um canal para as lojas específicas.'
  } else if (!errors.stores) {
    // A API recusa canal que a loja não opera; cada loja vai com os escolhidos que opera.
    const withoutChannel = scope.storeIds
      .map(id => stores.find(store => store.id === id))
      .find(store => store && storeScopeChannels(store, scope.storeChannels).length === 0)
    if (withoutChannel) {
      errors.stores = `A loja ${withoutChannel.code} — ${withoutChannel.name} não opera nenhum dos canais escolhidos.`
    }
  }

  return errors
}

function isChannel(value: unknown): value is CampaignChannel {
  return value === 'physical' || value === 'virtual'
}

export function isCampaignScope(value: unknown): value is CampaignDraft['scope'] {
  if (!value || typeof value !== 'object') return false

  const scope = value as Record<string, unknown>

  return (scope.mode === 'network' || scope.mode === 'stores')
    && Array.isArray(scope.networkChannels)
    && scope.networkChannels.every(isChannel)
    && Array.isArray(scope.storeChannels)
    && scope.storeChannels.every(isChannel)
    && Array.isArray(scope.storeIds)
    && scope.storeIds.every(id => typeof id === 'string')
}

export const campaignScopeSchema = createFormSchema(isCampaignScope, collectCampaignScopeErrors)

export function validateCampaignScope(value: CampaignDraft['scope'], stores?: readonly CampaignStore[]): CampaignScopeErrors {
  if (stores) return collectCampaignScopeErrors(value, stores)
  return formErrors(campaignScopeSchema, value)
}
