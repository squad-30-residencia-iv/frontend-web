import { useState } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { CampaignScopeForm } from './CampaignScopeForm'
import { newCampaignScope, type CampaignStore } from '../../../data/campaignScope'
import type { CampaignDraft } from '../../../types/campaign'

const stores: CampaignStore[] = [
  { id: 'loja-centro', code: '001', name: 'Loja Centro', channels: ['physical'], regionName: 'Região Centro' },
  { id: 'loja-online', code: '003', name: 'Loja Online', channels: ['virtual'] },
]

function Harness({ initial }: { initial: CampaignDraft['scope'] }) {
  const [value, setValue] = useState(initial)
  return <CampaignScopeForm value={value} errors={{}} stores={stores} onChange={setValue} />
}

describe('Onde a campanha vale (US-033)', () => {
  it('explica os dois modos exclusivos e os canais sem jargão', () => {
    render(<Harness initial={newCampaignScope()} />)

    expect(screen.getByRole('heading', { name: 'Onde a campanha vale' })).toBeVisible()
    expect(screen.getByText(/Elas não se somam/)).toBeVisible()
    expect(screen.getByText(/é o caixa \(PDV\) da loja/)).toBeVisible()
    expect(screen.getByText(/a campanha vale em todas elas/)).toBeVisible()
    expect(screen.getByRole('radio', { name: 'Toda a rede' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'Lojas específicas' })).toBeChecked()
    expect(screen.getByText('Escolha os locais e os canais para ver onde a campanha vale.')).toBeVisible()
    expect(document.body).not.toHaveTextContent(/escopo/i)
  })

  it('toda a rede, só físico: a prévia mostra todas as lojas no físico', async () => {
    render(<Harness initial={newCampaignScope()} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('radio', { name: 'Toda a rede' }))
    await user.click(within(screen.getByRole('group', { name: 'Canais de toda a rede' })).getByRole('checkbox', { name: 'Físico' }))

    expect(screen.getByRole('radio', { name: 'Lojas específicas' })).not.toBeChecked()
    const tree = screen.getByRole('list', { name: 'Locais e canais da campanha' })
    expect(tree).toHaveTextContent('Rede')
    expect(tree).toHaveTextContent('Todas as lojas — Físico')
    expect(tree).not.toHaveTextContent('Virtual')
  })

  it('Loja Centro física e Loja Online virtual: cada loja com o seu canal, região quando houver', () => {
    render(<Harness initial={{ ...newCampaignScope(), storeIds: ['loja-centro', 'loja-online'], storeChannels: ['physical', 'virtual'] }} />)

    const tree = screen.getByRole('list', { name: 'Locais e canais da campanha' })
    const centro = within(tree).getByText('001 — Loja Centro').closest('li')
    const online = within(tree).getByText('003 — Loja Online').closest('li')
    expect(centro).toHaveTextContent('001 — Loja Centro — Físico(não opera Virtual)')
    expect(online).toHaveTextContent('003 — Loja Online — Virtual(não opera Físico)')
    expect(within(tree).getByText('Região Centro').closest('li')).toContainElement(centro)
    expect(within(tree).getByText('Região Centro').closest('li')).not.toContainElement(online)
  })
})
