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
  Search,
} from 'lucide-react'
import { PortalLayout } from '../components/layout/PortalLayout'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Loading } from '../components/ui/Loading'
import { EmptyState } from '../components/ui/EmptyState'
import { useAuth } from '../contexts/AuthContext'
import { fetchNetworkCampaigns, toListCampaign } from '../services/campaigns'
import { statusLabels, type Campaign } from '../types/campaign'
import { navigate } from '../navigation/navigate'
import './CampaignManagementPage.css'

const numberFormat = new Intl.NumberFormat('pt-BR')
const dateFormat = (date: string) => date.split('-').reverse().join('/')
// Só a contagem real da lista: nenhuma fonte calcula variação por período (US-040, F-16).
const metrics = [
  { label: 'Campanhas Ativas', icon: Play, tone: 'active' },
  { label: 'Agendadas', icon: CalendarDays, tone: 'scheduled' },
  { label: 'Pausadas', icon: Pause, tone: 'paused' },
  { label: 'Encerradas', icon: CheckSquare, tone: 'ended' },
]
const statusOptions = [{ value: 'all', label: 'Todos os status' }, ...Object.entries(statusLabels).map(([value, label]) => ({ value, label }))]
const periodOptions = [{ value: 'all', label: 'Todos os períodos' }, { value: '30', label: 'Últimos 30 dias' }, { value: '90', label: 'Últimos 90 dias' }]
const pageSize = 7

/** Data local em AAAA-MM-DD, o formato de Campaign.start e Campaign.end. */
function localIsoDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** Últimos N dias contando hoje (US-040, F-16): de hoje − (N − 1) até hoje, inclusive. */
function periodRange(days: number) {
  const start = new Date()
  start.setDate(start.getDate() - (days - 1))
  return { start: localIsoDate(start), end: localIsoDate(new Date()) }
}
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export interface CampaignManagementPageProps { campaigns?: readonly Campaign[]; isLoading?: boolean }

export function CampaignManagementPage({ campaigns: providedCampaigns, isLoading = false }: CampaignManagementPageProps) {
  const { user } = useAuth()
  const networkId = user?.networkId ?? null
  const [rows, setRows] = useState<readonly Campaign[]>(providedCampaigns ?? [])
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>(providedCampaigns === undefined ? 'loading' : 'ready')
  const [attempt, setAttempt] = useState(0)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [period, setPeriod] = useState('all')
  const [page, setPage] = useState(1)

  useEffect(() => {
    if (providedCampaigns !== undefined) {
      setRows(providedCampaigns)
      setPhase('ready')
      return
    }

    if (!networkId) {
      setRows([])
      setPhase('ready')
      return
    }

    let cancelled = false
    setPhase('loading')
    fetchNetworkCampaigns(networkId)
      .then(items => {
        if (!cancelled) {
          setRows(items.map(toListCampaign))
          setPhase('ready')
        }
      })
      .catch(() => {
        if (!cancelled) setPhase('error')
      })
    return () => { cancelled = true }
  }, [providedCampaigns, networkId, attempt])

  const campaigns = rows
  const range = period === 'all' ? null : periodRange(Number(period))
  const filtered = campaigns.filter(campaign => {
    const matchesSearch = normalize(campaign.name).includes(normalize(search))
    const matchesStatus = status === 'all' || campaign.status === status
    // A vigência cruza o período: começou até hoje e termina no início do período ou depois.
    const matchesPeriod = range === null || (campaign.start <= range.end && campaign.end >= range.start)
    return matchesSearch && matchesStatus && matchesPeriod
  })
  const pageCount = Math.ceil(filtered.length / pageSize)
  const currentPage = Math.min(page, Math.max(1, pageCount))
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const pageNumbers = [...new Set([1, 2, 3, currentPage - 1, currentPage, currentPage + 1, pageCount])].filter(value => value > 0 && value <= pageCount).sort((a, b) => a - b)

  function handleSearchChange(value: string) {
    setSearch(value)
    setPage(1)
  }

  function handleStatusChange(value: string | number | null) {
    setStatus(String(value))
    setPage(1)
  }

  function handlePeriodChange(value: string | number | null) {
    setPeriod(String(value))
    setPage(1)
  }

  function handleClearFilters() {
    setSearch('')
    setStatus('all')
    setPeriod('all')
    setPage(1)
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
      {metrics.map(({ label, icon: Icon, tone }) => <article className="campaign-metric" key={label}>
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
        </div>
      </article>)}
    </section>
    <section className="campaign-filters" aria-label="Filtros de campanhas">
      <Input
        className="campaign-search"
        label="Buscar campanha"
        icon={Search}
        placeholder="Buscar campanha..."
        value={search}
        onChange={handleSearchChange}
      />
      <Select
        className="campaign-filter"
        label="Status:"
        options={statusOptions}
        value={status}
        onChange={handleStatusChange}
      />
      <Select
        className="campaign-filter"
        label="Período:"
        options={periodOptions}
        value={period}
        onChange={handlePeriodChange}
      />
      {range && <p className="campaign-period-note">Vigência entre {dateFormat(range.start)} e hoje.</p>}
    </section>
    <section
      className="campaign-list"
      aria-label="Campanhas cadastradas"
      aria-busy={isLoading || phase === 'loading'}
    >
      {phase === 'error' ? <EmptyState
        title="Não foi possível carregar as campanhas"
        description="Verifique sua conexão e tente novamente."
        action={<Button variant="secondary" onPress={() => setAttempt(current => current + 1)}>Tentar novamente</Button>}
      /> : isLoading || phase === 'loading' ? <Loading message="Carregando campanhas…" /> : campaigns.length === 0 ? <EmptyState
        title="Nenhuma campanha nesta rede"
        description="As campanhas cadastradas para a sua rede aparecem aqui."
      /> : visible.length === 0 ? <EmptyState
        title="Nenhuma campanha encontrada"
        description="Tente outro nome, status ou período."
        action={<Button variant="secondary" onPress={handleClearFilters}>Limpar filtros</Button>}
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
              {filtered.length}
            </strong> campanhas cadastradas
          </p>
          <nav aria-label="Paginação de campanhas">
            <Button
              isIconOnly
              variant="secondary"
              aria-label="Página anterior"
              isDisabled={currentPage === 1}
              onPress={() => setPage(currentPage - 1)}
              startIcon={ChevronLeft}
            />
            {pageNumbers.map((value, index) => <span key={value} className="campaign-page-item">
              {index > 0 && value - pageNumbers[index - 1] > 1 && <span aria-hidden="true">...</span>}
              <Button
                aria-label={`Página ${value}`}
                aria-current={value === currentPage ? 'page' : undefined}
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
              isDisabled={currentPage === pageCount}
              onPress={() => setPage(currentPage + 1)}
              startIcon={ChevronRight}
            />
          </nav>
        </footer>
      </>}
    </section>
  </PortalLayout>
}
