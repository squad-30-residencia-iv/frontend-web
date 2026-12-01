import { Search } from 'lucide-react'
import { FilterBar, type FilterChip } from '../shared/FilterBar'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { campaignStatuses, statusLabels, type CampaignStatus } from '../../types/campaign'

export interface CampaignFilters {
  search: string
  status: CampaignStatus | 'all'
  period: 'all' | '30' | '90'
}

export const defaultCampaignFilters: CampaignFilters = { search: '', status: 'all', period: 'all' }
const statuses = [{ value: 'all', label: 'Todos os status' }, ...campaignStatuses.map(value => ({ value, label: statusLabels[value] }))]
const periods = [{ value: 'all', label: 'Todos os períodos' }, { value: '30', label: 'Últimos 30 dias' }, { value: '90', label: 'Últimos 90 dias' }]

interface CampaignFiltersFormProps {
  draft: CampaignFilters
  applied: CampaignFilters
  isBusy: boolean
  showDemoPeriod: boolean
  onDraftChange: (filters: CampaignFilters) => void
  onApply: () => void
  onClear: () => void
  onRemove: (field: keyof CampaignFilters) => void
}

export function CampaignFiltersForm({ draft, applied, isBusy, showDemoPeriod, onDraftChange, onApply, onClear, onRemove }: CampaignFiltersFormProps) {
  const chips: FilterChip[] = []
  if (applied.search) chips.push({ id: 'search', label: `Busca: ${applied.search}`, onRemove: () => onRemove('search') })
  if (applied.status !== 'all') chips.push({ id: 'status', label: `Status: ${statusLabels[applied.status]}`, onRemove: () => onRemove('status') })
  if (showDemoPeriod && applied.period !== 'all') chips.push({ id: 'period', label: `Período: ${periods.find(option => option.value === applied.period)?.label}`, onRemove: () => onRemove('period') })

  return <FilterBar label="Filtros de campanhas" chips={chips} isBusy={isBusy} onApply={onApply} onClear={onClear}>
    <Input className="filter-bar-search" label="Buscar campanha" icon={Search} placeholder="Buscar campanha..."
      value={draft.search} isDisabled={isBusy} onChange={search => onDraftChange({ ...draft, search })} />
    <Select className="filter-bar-field" label="Status:" options={statuses} value={draft.status} isDisabled={isBusy}
      onChange={value => {
        if (value === 'all' || campaignStatuses.some(status => status === value)) onDraftChange({ ...draft, status: value as CampaignFilters['status'] })
      }} />
    {showDemoPeriod && <Select className="filter-bar-field" label="Período:" options={periods} value={draft.period} isDisabled={isBusy}
      onChange={value => { if (value === 'all' || value === '30' || value === '90') onDraftChange({ ...draft, period: value }) }} />}
  </FilterBar>
}
