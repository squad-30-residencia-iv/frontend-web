import { Trash2 } from 'lucide-react'
import { Button } from '../../ui/Button'
import { Input } from '../../ui/Input'
import { Select, type SelectOption } from '../../ui/Select'
import type { CampaignDraft, CampaignRedemptionWindow, CampaignWeekday } from '../../../types/campaign'
import {
  campaignWeekdays,
  formatRedemptionWindow,
  isOvernightWindow,
  maxRedemptionWindows,
  newRedemptionWindow,
  overnightWarning,
  redemptionWindowFieldName,
  sortWeekdays,
  type CampaignRedemptionErrors,
} from '../../../data/campaignRedemption'
import './CampaignRedemptionForm.css'

type Redemption = CampaignDraft['redemption']

interface CampaignRedemptionFormProps {
  value: Redemption
  errors: CampaignRedemptionErrors
  categories: readonly SelectOption[]
  products: readonly SelectOption[]
  onChange: (value: Redemption) => void
}

interface WindowFieldsProps {
  window: CampaignRedemptionWindow
  index: number
  errors: CampaignRedemptionErrors
  onChange: (changes: Partial<Omit<CampaignRedemptionWindow, 'id'>>) => void
  onRemove: () => void
}

function WindowFields({ window, index, errors, onChange, onRemove }: WindowFieldsProps) {
  const daysName = redemptionWindowFieldName(window.id, 'days')
  const daysError = errors[daysName]
  const daysErrorId = `${daysName}-error`
  const overnight = isOvernightWindow(window)

  function toggleDay(day: CampaignWeekday) {
    const days = window.days.includes(day) ? window.days.filter(item => item !== day) : [...window.days, day]
    onChange({ days: sortWeekdays(days) })
  }

  return (
    <fieldset className="campaign-redemption-window">
      <legend>Janela {index + 1}</legend>
      <fieldset
        className="campaign-redemption-days"
        aria-label={`Dias da janela ${index + 1}`}
        aria-invalid={Boolean(daysError)}
        aria-describedby={daysError ? daysErrorId : undefined}
      >
        <legend>Dias em que a janela começa</legend>
        <div className="campaign-redemption-day-options">
          {campaignWeekdays.map(day => (
            <label className="campaign-redemption-day" key={day.value}>
              <input
                type="checkbox"
                name={daysName}
                value={day.value}
                checked={window.days.includes(day.value)}
                onChange={() => toggleDay(day.value)}
              />
              {day.label}
            </label>
          ))}
        </div>
        {daysError && <p id={daysErrorId} className="campaign-redemption-error" role="alert">{daysError}</p>}
      </fieldset>
      <div className="campaign-redemption-hours">
        <Input
          type="time"
          label="Início"
          name={redemptionWindowFieldName(window.id, 'start')}
          value={window.start}
          onChange={start => onChange({ start })}
          validationBehavior="aria"
          errorMessage={errors[redemptionWindowFieldName(window.id, 'start')]}
        />
        <Input
          type="time"
          label="Fim"
          name={redemptionWindowFieldName(window.id, 'end')}
          value={window.end}
          onChange={end => onChange({ end })}
          validationBehavior="aria"
          errorMessage={errors[redemptionWindowFieldName(window.id, 'end')]}
        />
      </div>
      {overnight && <p className="campaign-redemption-overnight" role="status">{overnightWarning}</p>}
      {window.days.length > 0 && window.start && window.end && (
        <p className="campaign-redemption-window-summary">Vale: {formatRedemptionWindow(window)}</p>
      )}
      <Button
        className="campaign-redemption-remove"
        type="button"
        variant="ghost"
        startIcon={Trash2}
        aria-label={`Excluir janela ${index + 1}`}
        onPress={onRemove}
      >Excluir janela</Button>
    </fieldset>
  )
}

export function CampaignRedemptionForm({ value, errors, categories, products, onChange }: CampaignRedemptionFormProps) {
  function updateWindow(id: string, changes: Partial<Omit<CampaignRedemptionWindow, 'id'>>) {
    onChange({ ...value, windows: value.windows.map(item => item.id === id ? { ...item, ...changes } : item) })
  }

  return (
    <section className="create-campaign-information campaign-redemption" aria-labelledby="campaign-redemption-title">
      <h2 id="campaign-redemption-title" tabIndex={-1}>Uso do voucher</h2>
      <p className="campaign-redemption-description">
        As etapas anteriores definem como o cliente <strong>ganha</strong> o voucher. Aqui você define como ele <strong>usa</strong> o
        voucher depois. Nada aqui é obrigatório: deixar em branco mantém o uso como hoje.
      </p>

      <section className="campaign-redemption-panel" aria-labelledby="campaign-redemption-targets-title">
        <h3 id="campaign-redemption-targets-title">Onde o voucher pode ser usado</h3>
        <p>
          Categorias ou produtos em que o cliente pode usar o voucher. Em branco, vale nos mesmos produtos ou categorias da
          concessão (etapa Alvos e benefícios).
        </p>
        <div className="campaign-redemption-targets">
          <Select
            selectionMode="multiple"
            label="Categorias de uso"
            name="redemptionCategoryIds"
            options={categories}
            value={value.categoryIds}
            onChange={next => onChange({ ...value, categoryIds: next.map(String) })}
            placeholder="Mesmas da concessão"
            validationBehavior="aria"
            errorMessage={errors.redemptionTargets}
          />
          <Select
            selectionMode="multiple"
            label="Produtos de uso"
            name="redemptionProductIds"
            options={products}
            value={value.productIds}
            onChange={next => onChange({ ...value, productIds: next.map(String) })}
            placeholder="Mesmos da concessão"
            validationBehavior="aria"
          />
        </div>
      </section>

      <section className="campaign-redemption-panel" aria-labelledby="campaign-redemption-windows-title">
        <h3 id="campaign-redemption-windows-title">Quando o voucher pode ser usado</h3>
        <p>
          Dias e horários em que o voucher pode ser usado, no fuso horário da rede (não no relógio do seu computador). Sem
          janelas, vale em qualquer dia e horário. O fim pode ser antes do início para uma janela que passa da meia-noite.
        </p>
        {value.windows.length === 0 && <p className="campaign-redemption-empty">Nenhuma janela: vale em qualquer dia e horário.</p>}
        {value.windows.map((window, index) => (
          <WindowFields
            key={window.id}
            window={window}
            index={index}
            errors={errors}
            onChange={changes => updateWindow(window.id, changes)}
            onRemove={() => onChange({ ...value, windows: value.windows.filter(item => item.id !== window.id) })}
          />
        ))}
        {errors.redemptionWindows && <p className="campaign-redemption-error" role="alert">{errors.redemptionWindows}</p>}
        {value.windows.length < maxRedemptionWindows ? (
          <Button
            type="button"
            variant="secondary"
            onPress={() => onChange({ ...value, windows: [...value.windows, newRedemptionWindow()] })}
          >Adicionar janela +</Button>
        ) : (
          <p className="campaign-redemption-empty">Limite de {maxRedemptionWindows} janelas atingido.</p>
        )}
      </section>
    </section>
  )
}
