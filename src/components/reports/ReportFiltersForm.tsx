import { FilterBar } from '../shared/FilterBar'
import { Select } from '../ui/Select'
import {
  allValue, defaultReportFilters, establishmentOptions, normalizeReportFilters, regionOptions,
} from '../../data/reportFilters'
import type { ReportCatalog, ReportFilters, ReportOption } from '../../types/report'

export interface ReportFiltersFormProps {
  catalog: ReportCatalog
  /** Filtros em edição (campos). */
  draft: ReportFilters
  /** Filtros já aplicados (chips). */
  applied: ReportFilters
  isBusy?: boolean
  onDraftChange: (filters: ReportFilters) => void
  onApply: () => void
  onClear: () => void
  onRemoveFilter: (field: keyof ReportFilters) => void
}

interface FilterField {
  field: keyof ReportFilters
  label: string
  allLabel?: string
  options: readonly ReportOption[]
}

export function ReportFiltersForm({ catalog, draft, applied, isBusy, onDraftChange, onApply, onClear, onRemoveFilter }: ReportFiltersFormProps) {
  const fields: FilterField[] = [
    { field: 'period', label: 'Período', options: catalog.periods },
    { field: 'campaign', label: 'Campanha', allLabel: 'Todas', options: catalog.campaigns },
    { field: 'category', label: 'Categoria', allLabel: 'Todas', options: catalog.categories },
    { field: 'network', label: 'Rede', allLabel: 'Todas', options: catalog.networks },
    { field: 'region', label: 'Região', allLabel: 'Todas', options: regionOptions(catalog, draft.network) },
    { field: 'establishment', label: 'Estabelecimento', allLabel: 'Todos', options: establishmentOptions(catalog, draft.network, draft.region) },
    { field: 'customerType', label: 'Tipo de cliente', allLabel: 'Todos', options: catalog.customerTypes },
  ].filter(item => !catalog.supportedFilters || catalog.supportedFilters.includes(item.field as keyof ReportFilters)) as FilterField[]
  // Os chips usam as opções completas do catálogo, para sempre achar o rótulo do valor aplicado.
  const chipOptions: Record<keyof ReportFilters, readonly ReportOption[]> = {
    period: catalog.periods, campaign: catalog.campaigns, category: catalog.categories, network: catalog.networks,
    region: catalog.regions, establishment: catalog.establishments, customerType: catalog.customerTypes,
  }

  function handleChange(field: keyof ReportFilters, value: string) {
    // A normalização zera Região/Estabelecimento que deixaram de combinar com a Rede.
    onDraftChange(normalizeReportFilters(catalog, { ...draft, [field]: value }))
  }

  const chips = fields.map(({ field, label, allLabel }) => {
    const isDefault = applied[field] === defaultReportFilters[field]
    const valueLabel = applied[field] === allValue
      ? allLabel
      : chipOptions[field].find(option => option.value === applied[field])?.label ?? applied[field]
    return { id: field, label: `${label}: ${valueLabel}`, onRemove: isDefault ? undefined : () => onRemoveFilter(field) }
  })

  return <FilterBar label="Filtros do relatório" chips={chips} isBusy={isBusy} onApply={onApply} onClear={onClear}>
    {fields.map(({ field, label, allLabel, options }) => <Select
      key={field}
      className="filter-bar-field"
      label={`${label}:`}
      options={allLabel ? [{ value: allValue, label: allLabel }, ...options.filter(option => option.value !== allValue)] : options}
      value={draft[field]}
      isDisabled={isBusy}
      onChange={value => handleChange(field, String(value))}
    />)}
  </FilterBar>
}
