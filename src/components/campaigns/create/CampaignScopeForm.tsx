import { useState } from 'react'
import { Search, X } from 'lucide-react'
import { Button } from '../../ui/Button'
import { Input } from '../../ui/Input'
import { EmptyState } from '../../ui/EmptyState'
import type { CampaignChannel, CampaignDraft } from '../../../types/campaign'
import {
  campaignScopeTree,
  campaignStores,
  formatScopeChannels,
  noStoreChannelText,
  regionLabel,
  storeLabel,
  type CampaignScopeErrors,
  type CampaignStore,
} from '../../../data/campaignScope'
import './CampaignScopeForm.css'

type Scope = CampaignDraft['scope']

interface CampaignScopeFormProps {
  value: Scope
  errors: CampaignScopeErrors
  stores?: readonly CampaignStore[]
  onChange: (value: Scope) => void
}

interface ChannelOptionsProps {
  label: string
  name: 'networkChannels' | 'storeChannels'
  value: CampaignChannel[]
  errorMessage?: string
  onChange: (value: CampaignChannel[]) => void
}

const channelOptions: readonly { value: CampaignChannel; label: string }[] = [
  { value: 'physical', label: 'Físico' },
  { value: 'virtual', label: 'Virtual' },
]

function ChannelOptions({ label, name, value, errorMessage, onChange }: ChannelOptionsProps) {
  const errorId = `${name}-error`

  function toggleChannel(channel: CampaignChannel) {
    const next = value.includes(channel)
      ? value.filter(item => item !== channel)
      : [...value, channel]

    onChange(next)
  }

  return (
    <fieldset
      className="campaign-scope-channels"
      aria-label={label}
      aria-invalid={Boolean(errorMessage)}
      aria-describedby={errorMessage ? errorId : undefined}
    >
      <legend>Canais</legend>
      <div className="campaign-scope-channel-options">
        {channelOptions.map(channel => (
          <label className="campaign-scope-option" key={channel.value}>
            <input
              type="checkbox"
              name={name}
              value={channel.value}
              checked={value.includes(channel.value)}
              onChange={() => toggleChannel(channel.value)}
            />
            {channel.label}
          </label>
        ))}
      </div>
      {errorMessage && <p id={errorId} className="campaign-scope-error" role="alert">{errorMessage}</p>}
    </fieldset>
  )
}

function ScopePreview({ value, stores }: { value: Scope; stores: readonly CampaignStore[] }) {
  const tree = campaignScopeTree(value, stores)
  const isEmpty = tree.mode === 'network'
    ? tree.channels.length === 0
    : tree.regions.length === 0 || value.storeChannels.length === 0

  return (
    <section className="campaign-scope-preview" aria-labelledby="campaign-scope-preview-title">
      <h3 id="campaign-scope-preview-title">Como vai ficar</h3>
      {isEmpty ? (
        <p className="campaign-scope-preview-empty">Escolha os locais e os canais para ver onde a campanha vale.</p>
      ) : (
        <ul className="campaign-scope-tree" aria-label="Locais e canais da campanha">
          <li>
            <span className="campaign-scope-tree-node">Rede</span>
            {tree.mode === 'network' ? (
              <ul>
                <li>
                  <span className="campaign-scope-tree-node">Todas as lojas</span>
                  {' — '}
                  <span className="campaign-scope-tree-channels">{formatScopeChannels(tree.channels)}</span>
                </li>
              </ul>
            ) : (
              <ul>
                {tree.regions.map(region => {
                  const storeItems = region.stores.map(store => (
                    <li key={store.id}>
                      <span className="campaign-scope-tree-node">{store.label}</span>
                      {' — '}
                      <span className="campaign-scope-tree-channels">
                        {formatScopeChannels(store.channels) || noStoreChannelText}
                      </span>
                      {store.channels.length > 0 && store.missingChannels.length > 0 && (
                        <span className="campaign-scope-tree-note">(não opera {formatScopeChannels(store.missingChannels)})</span>
                      )}
                    </li>
                  ))

                  return region.name
                    ? (
                      <li key={region.name}>
                        <span className="campaign-scope-tree-node">{regionLabel(region.name)}</span>
                        <ul>{storeItems}</ul>
                      </li>
                    )
                    : storeItems
                })}
              </ul>
            )}
          </li>
        </ul>
      )}
    </section>
  )
}

function normalizeSearch(value: string) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

export function CampaignScopeForm({ value, errors, stores = campaignStores, onChange }: CampaignScopeFormProps) {
  const [search, setSearch] = useState('')
  const query = normalizeSearch(search)
  const isNetwork = value.mode === 'network'
  const matchingStores = stores.filter(store => {
    const matchesQuery = normalizeSearch(`${store.code} ${store.name}`).includes(query)
    return matchesQuery && !value.storeIds.includes(store.id)
  })

  function addStore(id: string) {
    if (value.storeIds.includes(id)) return

    onChange({ ...value, mode: 'stores', storeIds: [...value.storeIds, id] })
    setSearch('')
  }

  function removeStore(id: string) {
    onChange({ ...value, storeIds: value.storeIds.filter(storeId => storeId !== id) })
  }

  return (
    <section className="create-campaign-information campaign-scope" aria-labelledby="campaign-scope-title">
      <h2 id="campaign-scope-title" tabIndex={-1}>Onde a campanha vale</h2>
      <p className="campaign-scope-description">
        Escolha uma das duas opções. Elas não se somam: a campanha vale em toda a rede ou só nas lojas que você escolher.
      </p>
      <p className="campaign-scope-description">
        Canais: <strong>Físico</strong> é o caixa (PDV) da loja; <strong>Virtual</strong> é o site ou o app.
      </p>

      <div className="campaign-scope-modes">
        <section className={`campaign-scope-panel${isNetwork ? ' is-selected' : ''}`} aria-label="Toda a rede">
          <label className="campaign-scope-network">
            <input
              type="radio"
              name="scopeMode"
              value="network"
              checked={isNetwork}
              onChange={() => onChange({ ...value, mode: 'network' })}
            />
            Toda a rede
          </label>
          <p>Vale em qualquer loja da rede, nos canais marcados.</p>
          <ChannelOptions
            label="Canais de toda a rede"
            name="networkChannels"
            value={value.networkChannels}
            errorMessage={errors.networkChannels}
            onChange={networkChannels => onChange({ ...value, networkChannels })}
          />
        </section>

        <section className={`campaign-scope-panel${isNetwork ? '' : ' is-selected'}`} aria-label="Lojas específicas">
          <label className="campaign-scope-network">
            <input
              type="radio"
              name="scopeMode"
              value="stores"
              checked={!isNetwork}
              onChange={() => onChange({ ...value, mode: 'stores' })}
            />
            Lojas específicas
          </label>
          <p>
            Vale só nas lojas adicionadas. Com mais de uma loja, a campanha vale em todas elas.
            Cada loja usa só os canais marcados que ela opera.
          </p>
          <Input
            className="campaign-scope-search"
            label="Buscar lojas"
            name="stores"
            icon={Search}
            placeholder="Buscar por código ou nome da loja..."
            value={search}
            onChange={setSearch}
            validationBehavior="aria"
            errorMessage={errors.stores}
            inputProps={{ autoComplete: 'off' }}
          />

          {query && (
            matchingStores.length > 0 ? (
              <ul className="campaign-scope-results" aria-label="Lojas encontradas">
                {matchingStores.map(store => (
                  <li key={store.id}>
                    <Button type="button" variant="ghost" onPress={() => addStore(store.id)}>
                      Adicionar loja {storeLabel(store)}
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="Nenhuma loja encontrada" description="Tente outro código ou nome de loja." />
            )
          )}

          {value.storeIds.length > 0 && (
            <ul className="campaign-scope-selected" aria-label="Lojas selecionadas">
              {value.storeIds.map(id => {
                const store = stores.find(item => item.id === id)
                const label = store ? storeLabel(store) : 'Loja indisponível'

                return (
                  <li key={id}>
                    <span>{label}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      isIconOnly
                      startIcon={X}
                      aria-label={`Remover loja ${label}`}
                      onPress={() => removeStore(id)}
                    />
                  </li>
                )
              })}
            </ul>
          )}

          <ChannelOptions
            label="Canais das lojas específicas"
            name="storeChannels"
            value={value.storeChannels}
            errorMessage={errors.storeChannels}
            onChange={storeChannels => onChange({ ...value, storeChannels })}
          />
        </section>
      </div>

      <ScopePreview value={value} stores={stores} />
    </section>
  )
}
