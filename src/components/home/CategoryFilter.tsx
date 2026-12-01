import { useEffect, useState } from 'react'
import type { HomeCategory } from '../../types/home'
import { FilterBar } from '../shared/FilterBar'
import { Select } from '../ui/Select'

export const allCategoriesId = 'all'

export interface CategoryFilterProps {
  categories: readonly HomeCategory[]
  selectedId: string
  onChange: (categoryId: string) => void
  isBusy?: boolean
}

export function CategoryFilter({ categories, selectedId, onChange, isBusy }: CategoryFilterProps) {
  const [draft, setDraft] = useState(selectedId)
  useEffect(() => { setDraft(selectedId) }, [selectedId])
  const options: readonly HomeCategory[] = [{ id: allCategoriesId, label: 'Todas' }, ...categories]
  function clear() { setDraft(allCategoriesId); onChange(allCategoriesId) }
  const selected = options.find(option => option.id === selectedId)
  return <FilterBar
    label="Filtrar campanhas por categoria"
    isBusy={isBusy}
    chips={selectedId === allCategoriesId ? [] : [{ id: 'category', label: `Categoria: ${selected?.label ?? selectedId}`, onRemove: clear }]}
    onApply={() => onChange(options.some(option => option.id === draft) ? draft : allCategoriesId)}
    onClear={clear}
  >
    <Select
      className="filter-bar-field"
      label="Categoria:"
      options={options.map(option => ({ value: option.id, label: option.label }))}
      value={draft}
      isDisabled={isBusy || categories.length === 0}
      onChange={value => setDraft(String(value))}
    />
  </FilterBar>
}
