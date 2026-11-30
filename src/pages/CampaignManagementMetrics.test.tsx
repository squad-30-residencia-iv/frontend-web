import { render, screen, within } from '@testing-library/react'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { CampaignManagementPage } from './CampaignManagementPage'
import type { Campaign } from '../types/campaign'

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class { observe = vi.fn(); unobserve = vi.fn(); disconnect = vi.fn() })
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, onchange: null, addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn() }))
})
afterAll(() => vi.unstubAllGlobals())

const campaign = (id: string, status: Campaign['status']): Campaign => ({
  id, name: `Campanha ${id}`, start: '2026-11-01', end: '2026-12-31', scope: 'Toda a rede', vouchers: 100, usage: 10, status,
})

describe('Resumo da listagem (US-040, F-16)', () => {
  it('mostra só a contagem real de cada status, sem variação fictícia', () => {
    render(<CampaignManagementPage campaigns={[campaign('a', 'active'), campaign('b', 'active'), campaign('c', 'paused')]} />)

    const summary = screen.getByRole('region', { name: 'Resumo de campanhas' })
    expect(summary).not.toHaveTextContent('%')
    const card = (label: string) => within(summary).getByRole('heading', { name: label }).closest('article')!
    expect(card('Campanhas Ativas')).toHaveTextContent('2')
    expect(card('Pausadas')).toHaveTextContent('1')
    expect(card('Agendadas')).toHaveTextContent('0')
    expect(card('Encerradas')).toHaveTextContent('0')
  })
})
