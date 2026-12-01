import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../contexts/AuthContext'
import { mockUsers } from '../mocks/handlers/auth'
import { networkCampaigns } from '../mocks/handlers/campaigns'
import { generateMockJwt } from '../mocks/jwtUtils'
import { server } from '../mocks/server'
import { TOKEN_KEY, USER_KEY } from '../services/tokenStorage'
import { api } from '../services/api'
import { CampaignManagementPage } from './CampaignManagementPage'

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class { observe = vi.fn(); unobserve = vi.fn(); disconnect = vi.fn() })
  vi.stubGlobal('matchMedia', (media: string) => ({ matches: false, media, onchange: null, addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn() }))
})
afterAll(() => vi.unstubAllGlobals())

const campaigns = Array.from({ length: 18 }, (_, index) => ({
  ...networkCampaigns[0], id: `campaign-${index}`, name: index === 17 ? 'Campanha especial' : `Campanha ${index + 1}`,
  status: index % 2 ? 'Paused' : 'Active',
}))

function mockList(options: { noTotal?: boolean; failPage?: boolean; wait?: number; empty?: boolean } = {}) {
  const requests: URLSearchParams[] = []
  let fail = options.failPage
  server.use(http.get('*/api/v1/campaigns', async ({ request }) => {
    const query = new URL(request.url).searchParams
    requests.push(query)
    if (options.wait) await delay(options.wait)
    if (query.has('page') && fail) {
      fail = false
      return HttpResponse.json({ detail: 'Falha temporária.' }, { status: 500 })
    }
    const filtered = (options.empty ? [] : campaigns).filter(row => !query.has('status') || row.status === query.get('status'))
    const page = Number(query.get('page'))
    const size = Number(query.get('pageSize'))
    return HttpResponse.json(page ? filtered.slice((page - 1) * size, page * size) : filtered,
      { headers: options.noTotal ? {} : { 'X-Total-Count': String(filtered.length) } })
  }))
  return requests
}

function setup(role = 'analista@portal.dev') {
  const profile = mockUsers[role].user
  localStorage.setItem(TOKEN_KEY, generateMockJwt(profile, 3600))
  localStorage.setItem(USER_KEY, JSON.stringify(profile))
  render(<AuthProvider><CampaignManagementPage /></AuthProvider>)
  return { user: userEvent.setup(), networkId: profile.networkId }
}

async function ready() { await waitFor(() => expect(screen.getByRole('button', { name: 'Aplicar filtros' })).toBeEnabled()) }
async function selectStatus(user: ReturnType<typeof userEvent.setup>, label: string) {
  const fields = within(screen.getByRole('region', { name: 'Filtros de campanhas' }))
  await user.click(fields.getAllByRole('button', { name: /Status:/ }).find(button => button.getAttribute('aria-haspopup') === 'listbox')!)
  await user.click(await screen.findByRole('option', { name: label }))
}
const paged = (requests: URLSearchParams[]) => requests.filter(query => query.has('page'))

describe('Filtros de campanhas com API (issue #58)', () => {
  it('separa edição/aplicação, preserva rede, pagina, aplica status e limpa para a página 1 sem parâmetros extras', async () => {
    const requests = mockList()
    const { user, networkId } = setup()
    await ready()
    expect(screen.getByText('Nenhum filtro aplicado')).toBeVisible()
    expect(screen.queryByRole('button', { name: /Período:/ })).not.toBeInTheDocument()
    expect(screen.getByText(/campanhas cadastradas/)).toHaveTextContent('Exibindo 7 de 18')
    await user.click(screen.getByRole('button', { name: 'Página 2' }))
    await ready()
    expect(paged(requests).at(-1)?.get('page')).toBe('2')
    await selectStatus(user, 'Ativa')
    expect(paged(requests)).toHaveLength(2)
    expect(screen.queryByRole('button', { name: 'Remover filtro Status: Ativa' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros' }))
    await ready()
    expect(paged(requests).at(-1)?.get('status')).toBe('Active')
    expect(paged(requests).at(-1)?.get('page')).toBe('1')
    expect(screen.getByRole('button', { name: 'Remover filtro Status: Ativa' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Página 1' })).toHaveAttribute('aria-current', 'page')
    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    await ready()
    expect(paged(requests).at(-1)?.has('status')).toBe(false)
    expect(screen.getByText('Campanha 2')).toBeVisible()
    expect(requests).toHaveLength(5) // uma leitura completa e quatro consultas paginadas distintas
    for (const query of requests) {
      expect(query.get('networkId')).toBe(networkId)
      expect([...query.keys()].every(key => ['networkId', 'status', 'page', 'pageSize'].includes(key))).toBe(true)
      expect([...query.values()].some(value => !value || value === 'undefined' || value === 'all')).toBe(false)
      if (query.has('page')) expect(query.get('pageSize')).toBe('7')
    }
  })

  it('busca em toda a rede e remove somente o chip escolhido sem aplicar outra edição pendente', async () => {
    const requests = mockList()
    const { user } = setup()
    await ready()
    await selectStatus(user, 'Pausada')
    await user.type(screen.getByRole('textbox', { name: 'Buscar campanha' }), 'especial')
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros' }))
    await ready()
    expect(screen.getByText('Campanha especial')).toBeVisible()
    expect(screen.queryByText('Campanha 2')).not.toBeInTheDocument()
    await user.clear(screen.getByRole('textbox', { name: 'Buscar campanha' }))
    await user.type(screen.getByRole('textbox', { name: 'Buscar campanha' }), 'edição pendente')
    await user.click(screen.getByRole('button', { name: 'Remover filtro Busca: especial' }))
    await ready()
    expect(screen.getByRole('button', { name: 'Remover filtro Status: Pausada' })).toBeVisible()
    expect(paged(requests).at(-1)?.get('status')).toBe('Paused')
    expect(screen.getByText('Campanha 2')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Remover filtro Status: Pausada' }))
    await ready()
    expect(paged(requests).at(-1)?.has('status')).toBe(false)
    expect(screen.getByText('Nenhum filtro aplicado')).toBeVisible()
  })

  it('mantém filtros e recuperação após erro da consulta paginada', async () => {
    mockList({ failPage: true })
    const { user } = setup()
    expect(await screen.findByRole('heading', { name: 'Não foi possível carregar as campanhas' })).toBeVisible()
    expect(screen.getByRole('region', { name: 'Filtros de campanhas' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    await ready()
    expect(screen.getByRole('table', { name: 'Listagem de campanhas' })).toBeVisible()
  })

  it('desabilita filtros durante carregamento e apresenta vazio sem desmontar a estrutura', async () => {
    mockList({ wait: 100, empty: true })
    setup()
    expect(screen.getByRole('button', { name: 'Aplicar filtros' })).toBeDisabled()
    expect(screen.getByRole('textbox', { name: 'Buscar campanha' })).toBeDisabled()
    await ready()
    expect(screen.getByRole('heading', { name: 'Nenhuma campanha nesta rede' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Limpar filtros' })).toBeEnabled()
  })

  it('usa a coleção completa no backend antigo sem cabeçalho de total', async () => {
    mockList({ noTotal: true })
    const { user } = setup()
    await ready()
    expect(screen.getByText(/campanhas cadastradas/)).toHaveTextContent('Exibindo 7 de 18')
    await user.click(screen.getByRole('button', { name: 'Página 3' }))
    await ready()
    expect(screen.getByText('Campanha especial')).toBeVisible()
    expect(screen.getByText(/campanhas cadastradas/)).toHaveTextContent('Exibindo 4 de 18')
  })

  it('não consulta outra rede para o administrador sem escopo', async () => {
    const requests = mockList()
    setup('admin@portal.dev')
    await ready()
    expect(screen.getByRole('heading', { name: 'Nenhuma campanha nesta rede' })).toBeVisible()
    expect(requests).toHaveLength(0)
  })

  it('mostra vazio filtrado e retorna à listagem depois de limpar', async () => {
    mockList()
    const { user } = setup()
    await ready()
    await user.type(screen.getByRole('textbox', { name: 'Buscar campanha' }), 'inexistente')
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros' }))
    expect(screen.getByRole('heading', { name: 'Nenhuma campanha encontrada' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Remover filtro Busca: inexistente' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    await ready()
    expect(screen.getByRole('table', { name: 'Listagem de campanhas' })).toBeVisible()
  })

  it('não refaz consultas ao renderizar novamente e cancela a leitura ao desmontar', async () => {
    const requests = mockList()
    const profile = mockUsers['analista@portal.dev'].user
    localStorage.setItem(TOKEN_KEY, generateMockJwt(profile, 3600))
    localStorage.setItem(USER_KEY, JSON.stringify(profile))
    const view = render(<AuthProvider><CampaignManagementPage /></AuthProvider>)
    await ready()
    expect(requests).toHaveLength(2)
    view.rerender(<AuthProvider><CampaignManagementPage /></AuthProvider>)
    await act(async () => { await Promise.resolve() })
    expect(requests).toHaveLength(2)
    view.unmount()

    const get = vi.spyOn(api, 'get')
    try {
      mockList({ wait: 100 })
      const pending = render(<AuthProvider><CampaignManagementPage /></AuthProvider>)
      await waitFor(() => expect(get).toHaveBeenCalled())
      const signal = get.mock.calls[0][1]?.signal
      pending.unmount()
      expect(signal?.aborted).toBe(true)
    } finally { get.mockRestore() }
  })
})
