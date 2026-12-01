import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from '../ui/Button'
import './FilterBar.css'

export interface FilterChip {
  id: string
  label: string
  onRemove?: () => void
}

interface FilterBarProps {
  label: string
  children: ReactNode
  chips: readonly FilterChip[]
  isBusy?: boolean
  onApply: () => void
  onClear: () => void
}

/** Compartilha a apresentação; campos, contratos e filtros continuam nas respectivas telas. */
export function FilterBar({ label, children, chips, isBusy = false, onApply, onClear }: FilterBarProps) {
  return <section className="filter-bar" aria-label={label} aria-busy={isBusy}>
    <form className="filter-bar-form" onSubmit={event => { event.preventDefault(); if (!isBusy) onApply() }}>
      {children}
      <Button type="submit" className="filter-bar-apply" isDisabled={isBusy}>Aplicar filtros</Button>
      <Button type="button" variant="ghost" className="filter-bar-clear" isDisabled={isBusy} onPress={onClear}>Limpar filtros</Button>
    </form>
    {chips.length > 0
      ? <ul className="filter-bar-chips" aria-label="Filtros aplicados">
        {chips.map(chip => <li className="filter-bar-chip" key={chip.id}>
          <span>{chip.label}</span>
          {chip.onRemove && <button type="button" aria-label={`Remover filtro ${chip.label}`} disabled={isBusy} onClick={chip.onRemove}>
            <X size={12} aria-hidden="true" />
          </button>}
        </li>)}
      </ul>
      : <p className="filter-bar-empty">Nenhum filtro aplicado</p>}
  </section>
}
