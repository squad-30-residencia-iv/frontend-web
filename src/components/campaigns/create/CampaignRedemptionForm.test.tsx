import { useState } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { CampaignRedemptionForm } from './CampaignRedemptionForm'
import { newCampaignRedemption } from '../../../data/campaignRedemption'
import type { CampaignDraft } from '../../../types/campaign'

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
})
afterAll(() => vi.unstubAllGlobals())

function Harness({ initial = newCampaignRedemption() }: { initial?: CampaignDraft['redemption'] }) {
  const [value, setValue] = useState(initial)
  return <CampaignRedemptionForm value={value} errors={{}} categories={[{ value: 'c1', label: 'Mochilas' }]} products={[]} onChange={setValue} />
}

describe('Uso do voucher (US-034)', () => {
  it('explica ganhar vs usar e o padrão das listas vazias', () => {
    render(<Harness />)

    expect(screen.getByRole('heading', { name: 'Uso do voucher' })).toBeVisible()
    expect(screen.getByText(/Nada aqui é obrigatório/)).toBeVisible()
    expect(screen.getByText(/vale nos mesmos produtos ou categorias da/)).toBeVisible()
    expect(screen.getByText(/no fuso horário da rede/)).toBeVisible()
    expect(screen.getByText('Nenhuma janela: vale em qualquer dia e horário.')).toBeVisible()
  })

  it('avisa a janela que passa da meia-noite e mostra o resumo', () => {
    render(<Harness initial={{ ...newCampaignRedemption(), windows: [{ id: 'w1', days: ['Friday'], start: '22:00', end: '01:59' }] }} />)

    const window = screen.getByRole('group', { name: 'Janela 1' })
    expect(within(window).getByRole('checkbox', { name: 'Sexta' })).toBeChecked()
    expect(within(window).getByText('Esta janela passa da meia-noite e termina no dia seguinte.')).toBeVisible()
    expect(within(window).getByText('Vale: Sexta, 22:00–01:59 (vira a noite)')).toBeVisible()
  })

  it('marca dias, exclui janela e para de oferecer o botão no limite de 14', async () => {
    render(<Harness />)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Adicionar janela +' }))
    const days = screen.getByRole('group', { name: 'Dias da janela 1' })
    await user.click(within(days).getByRole('checkbox', { name: 'Domingo' }))
    await user.click(within(days).getByRole('checkbox', { name: 'Sábado' }))
    expect(within(days).getByRole('checkbox', { name: 'Sábado' })).toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Excluir janela 1' }))
    expect(screen.queryByRole('group', { name: 'Janela 1' })).not.toBeInTheDocument()

    for (let count = 0; count < 14; count += 1) await user.click(screen.getByRole('button', { name: 'Adicionar janela +' }))
    expect(screen.getAllByRole('group', { name: /^Janela \d+$/ })).toHaveLength(14)
    expect(screen.queryByRole('button', { name: 'Adicionar janela +' })).not.toBeInTheDocument()
    expect(screen.getByText('Limite de 14 janelas atingido.')).toBeVisible()
  })
})
