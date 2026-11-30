import { PageHeader } from '../components/shared/PageHeader'
import { useEffect, useState, type MouseEvent } from 'react'
import {
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Plus,
} from 'lucide-react'
import { PortalLayout } from '../components/layout/PortalLayout'
import { Button } from '../components/ui/Button'
import { CampaignFiltersForm, defaultCampaignFilters, type CampaignFilters } from '../components/campaigns/CampaignFiltersForm'
import { Loading } from '../components/ui/Loading'
import { EmptyState } from '../components/ui/EmptyState'
import { useAuth } from '../contexts/AuthContext'
import { fetchCampaignPage, fetchNetworkCampaigns, toListCampaign } from '../services/campaigns'
import { statusLabels, type Campaign } from '../types/campaign'
import { navigate } from '../navigation/navigate'
import './CampaignManagementPage.css'

const numberFormat = new Intl.NumberFormat('pt-BR')
const dateFormat = (date: string) => date.split('-').reverse().join('/')
const metrics = [
  { label: 'Campanhas Ativas', change: '+4.8%', icon: Play, tone: 'active' },
  { label: 'Agendadas', change: '+1.2%', icon: CalendarDays, tone: 'scheduled' },
  { label: 'Pausadas', change: '-2.4%', icon: Pause, tone: 'paused' },
  { label: 'Encerradas', change: '+12.5%', icon: CheckSquare, tone: 'ended' },
]
const pageSize = 7
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export interface CampaignManagementPageProps { campaigns?: readonly Campaign[]; isLoading?: boolean }

export function CampaignManagementPage({ campaigns: providedCampaigns, isLoading = false }: CampaignManagementPageProps) {
  const { user } = useAuth()
  const networkId = user?.networkId ?? null
  const [rows, setRows] = useState<readonly Campaign[]>(providedCampaigns ?? [])
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>(providedCampaigns === undefined ? 'loading' : 'ready')
  const [attempt, setAttempt] = useState(0)
  const [draft, setDraft] = useState<CampaignFilters>(defaultCampaignFilters)
  const [applied, setApplied] = useState<CampaignFilters>(defaultCampaignFilters)
  const [catalogPhase, setCatalogPhase] = useState<'loading' | 'ready' | 'error'>(providedCampaigns === undefined && networkId ? 'loading' : 'ready')
  const [remotePage, setRemotePage] = useState<{ items: readonly Campaign[]; total: number } | null>(null)
  const [page, setPage] = useState(1)

  // A leitura completa mantém os indicadores da rede e a busca por nome em todas as páginas.
  useEffect(() => {
    const controller = new AbortController()
    if (providedCampaigns !== undefined || !networkId) {
      setRows(providedCampaigns ?? [])
      setCatalogPhase('ready')
      return
    }
    setCatalogPhase('loading')
    fetchNetworkCampaigns(networkId, controller.signal).then(items => {
      if (!controller.signal.aborted) { setRows(items.map(toListCampaign)); setCatalogPhase('ready') }
    }).catch(() => { if (!controller.signal.aborted) setCatalogPhase('error') })
    return () => controller.abort()
  }, [providedCampaigns, networkId, attempt])

  useEffect(() => {
    const controller = new AbortController()
    setRemotePage(null)
    if (providedCampaigns !== undefined || !networkId || applied.search) { setPhase('ready'); return }
    if (catalogPhase !== 'ready') return
    setPhase('loading')
    fetchCampaignPage(networkId, { status: applied.status, page, pageSize }, controller.signal).then(result => {
      if (controller.signal.aborted) return
      // API antiga ou CORS sem X-Total-Count: usa a coleção completa já carregada.
      if (result.total !== null) {
        const lastPage = Math.max(1, Math.ceil(result.total / pageSize))
        if (page > lastPage) { setPage(lastPage); return }
        setRemotePage({ items: result.items.map(toListCampaign), total: result.total })
      }
      setPhase('ready')
    }).catch(() => { if (!controller.signal.aborted) setPhase('error') })
    return () => controller.abort()
  }, [providedCampaigns, networkId, catalogPhase, applied, page])

  const { search, status, period } = applied
  const busy = isLoading || catalogPhase === 'loading' || (catalogPhase === 'ready' && phase === 'loading')
  const failed = !busy && (phase === 'error' || catalogPhase === 'error')
  const campaigns = rows
  const filtered = campaigns.filter(campaign => {
    const matchesSearch = normalize(campaign.name).includes(normalize(search))
    const matchesStatus = status === 'all' || campaign.status === status
    const periodStart = period === '30' ? '2024-11-01' : '2024-09-02'
    const matchesPeriod = period === 'all'
      || (campaign.start <= '2024-11-30' && campaign.end >= periodStart)
    return matchesSearch && matchesStatus && matchesPeriod
  })
  const total = remotePage?.total ?? filtered.length
  const pageCount = Math.ceil(total / pageSize)
  const currentPage = Math.min(page, Math.max(1, pageCount))
  const visible = remotePage?.items ?? filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const pageNumbers = [...new Set([1, 2, 3, currentPage - 1, currentPage, currentPage + 1, pageCount])].filter(value => value > 0 && value <= pageCount).sort((a, b) => a - b)

  function commitFilters(filters: CampaignFilters) {
    setPage(1)
    setRemotePage(null)
    setApplied({ ...filters, search: filters.search.trim(), period: providedCampaigns === undefined ? 'all' : filters.period })
  }

  function handleClearFilters() {
    setDraft(defaultCampaignFilters)
    commitFilters(defaultCampaignFilters)
  }

  function handleRemoveFilter(field: keyof CampaignFilters) {
    setDraft(current => ({ ...current, [field]: defaultCampaignFilters[field] }))
    commitFilters({ ...applied, [field]: defaultCampaignFilters[field] })
  }

  function handleCreateCampaign() {
    navigate('/campanhas/nova')
  }
  function handleOpenDetails(event: MouseEvent<HTMLAnchorElement>, campaignId: string) {
    // Ctrl/Cmd/Shift/Alt e botão do meio mantêm o comportamento nativo (nova aba/janela).
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    navigate(`/campanhas/${campaignId}`)
  }
  return <PortalLayout activeSection="campaigns">
    <PageHeader
      title="Gerenciamento de Campanhas"
      breadcrumbs={[{ label: 'Portal' }, { label: 'Campanhas' }]}
      action={<Button
        className="campaign-create"
        startIcon={Plus}
        onPress={handleCreateCampaign}
      >Nova campanha</Button>}
    />
    <section className="campaign-metrics" aria-label="Resumo de campanhas">
      {metrics.map(({ label, change, icon: Icon, tone }) => <article className="campaign-metric" key={label}>
        <div>
          <h2>
            {label}
          </h2>
          <span className={`campaign-metric-icon campaign-tone-${tone}`}>
            <Icon size={19} />
          </span>
        </div>
        <div>
          <strong>
              {campaigns.filter(campaign => campaign.status === tone).length}
          </strong>
          <span className={`campaign-change ${tone === 'paused' ? 'campaign-change-negative' : ''}`}>
            {change}
          </span>
        </div>
      </article>)}
    </section>
    <CampaignFiltersForm
      draft={draft} applied={applied} isBusy={busy} showDemoPeriod={providedCampaigns !== undefined}
      onDraftChange={setDraft} onApply={() => commitFilters(draft)} onClear={handleClearFilters} onRemove={handleRemoveFilter}
    />
    {period !== 'all' && <p className="campaign-period-note">Período de vigência com referência em 30/11/2024 (dados demonstrativos).</p>}
    <section
      className="campaign-list"
      aria-label="Campanhas cadastradas"
      aria-busy={busy}
    >
      {failed ? <EmptyState
        title="Não foi possível carregar as campanhas"
        description="Verifique sua conexão e tente novamente."
        action={<Button variant="secondary" onPress={() => setAttempt(current => current + 1)}>Tentar novamente</Button>}
      /> : busy ? <Loading message="Carregando campanhas…" /> : total === 0 && !search && status === 'all' && period === 'all' ? <EmptyState
        title="Nenhuma campanha nesta rede"
        description="As campanhas cadastradas para a sua rede aparecem aqui."
      /> : visible.length === 0 ? <EmptyState
        title="Nenhuma campanha encontrada"
        description="Tente outro nome, status ou período."
      /> : <>
        <div className="campaign-table-scroll">
          <table className="campaign-table">
            <caption className="campaign-sr-only">Listagem de campanhas</caption>
            <thead>
              <tr>
                {['Nome da campanha', 'Vigência', 'Escopo organizacional', 'Limite de vouchers', 'Taxa de utilização', 'Status'].map(label => <th key={label} scope="col">
                  {label}
                </th>)}
              </tr>
            </thead>
            <tbody>
              {visible.map(campaign => <tr key={campaign.id}>
                <th scope="row">
                  <a
                    className="campaign-name-link"
                    href={`/campanhas/${campaign.id}`}
                    onClick={event => handleOpenDetails(event, campaign.id)}
                  >{campaign.name}</a>
                </th>
                <td className="campaign-date">
                  {dateFormat(campaign.start).slice(0, 5)} a {' '}
                  {dateFormat(campaign.end)}
                </td>
                <td>
                  {campaign.scope}
                </td>
                <td>
                  {numberFormat.format(campaign.vouchers)}
                </td>
                <td>
                  <div className={`campaign-usage ${campaign.status === 'paused' ? 'campaign-usage-paused' : ''}`}>
                    <progress
                      max={100}
                      value={campaign.usage}
                      aria-label={`Parcela do limite de ${campaign.name}`}
                    />
                    <span>
                      {campaign.usage}%
                    </span>
                  </div>
                </td>
                <td>
                  <span className={`campaign-status campaign-tone-${campaign.status}`}>
                    {statusLabels[campaign.status]}
                  </span>
                </td>
              </tr>)}
            </tbody>
          </table>
        </div>
        <footer className="campaign-list-footer">
          <p aria-live="polite">Exibindo {' '}
            <strong>
              {visible.length}
            </strong> de {' '}
            <strong>
              {total}
            </strong> campanhas cadastradas
          </p>
          <nav aria-label="Paginação de campanhas">
            <Button
              isIconOnly
              variant="secondary"
              aria-label="Página anterior"
              isDisabled={busy || currentPage === 1}
              onPress={() => setPage(currentPage - 1)}
              startIcon={ChevronLeft}
            />
            {pageNumbers.map((value, index) => <span key={value} className="campaign-page-item">
              {index > 0 && value - pageNumbers[index - 1] > 1 && <span aria-hidden="true">...</span>}
              <Button
                aria-label={`Página ${value}`}
                aria-current={value === currentPage ? 'page' : undefined}
                isDisabled={busy}
                variant={value === currentPage ? 'primary' : 'secondary'}
                onPress={() => setPage(value)}
              >
                {value}
              </Button>
            </span>)}
            <Button
              isIconOnly
              variant="secondary"
              aria-label="Próxima página"
              isDisabled={busy || currentPage >= pageCount}
              onPress={() => setPage(currentPage + 1)}
              startIcon={ChevronRight}
            />
          </nav>
        </footer>
      </>}
    </section>
  </PortalLayout>
}
