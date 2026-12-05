import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../App'
import { AuthProvider } from '../contexts/AuthContext'
import { CreateCampaignPage } from './CreateCampaignPage'
import { FeedbackProvider } from '../components/ui/FeedbackProvider'
import { campaignDraftStorageKey, initialCampaignDraft, localDateTimeValue } from '../data/campaignDraft'
import { generateMockJwt } from '../mocks/jwtUtils'
import { mockUsers } from '../mocks/handlers/auth'
import { api } from '../services/api'
import { TOKEN_KEY, USER_KEY } from '../services/tokenStorage'
import { clearToasts } from '../test/clearToasts'
import { http, HttpResponse } from 'msw'
import { server } from '../mocks/server'
import { AppWithoutSessionGuard } from '../test/routes'
import { installCampaignTestClock } from '../test/campaignClock'

installCampaignTestClock()

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class { observe = vi.fn(); unobserve = vi.fn(); disconnect = vi.fn() })
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, onchange: null, addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn() }))
})
beforeEach(() => { localStorage.clear(); window.history.replaceState(null, '', '/campanhas/nova') })
afterEach(async () => { await clearToasts(); vi.restoreAllMocks(); window.history.replaceState(null, '', '/') })
afterAll(() => vi.unstubAllGlobals())
function setup() {
  render(<><AppWithoutSessionGuard /><FeedbackProvider /></>)
  return userEvent.setup()
}

describe('Criação de campanha', () => {
  it('navega da listagem e mantém o login acessível', async () => {
    window.history.replaceState(null, '', '/campanhas')
    const user = setup()
    await user.click(await screen.findByRole('button', { name: 'Nova campanha' }))
    expect(window.location.pathname).toBe('/campanhas/nova')
    expect(await screen.findByRole('heading', { name: 'Criar nova campanha' })).toBeVisible()
    await user.click(within(screen.getByRole('navigation', { name: 'Caminho' })).getByRole('link', { name: 'Campanhas' }))
    expect(screen.getByRole('heading', { name: 'Gerenciamento de Campanhas' })).toBeVisible()
    act(() => { window.history.pushState(null, '', '/'); window.dispatchEvent(new PopStateEvent('popstate')) })
    expect(screen.getByRole('heading', { name: 'Bem-vindo de volta!' })).toBeVisible()
  })

  it('abre a URL diretamente e mostra campos, datas e etapa atual', async () => {
    setup()
    expect(await screen.findByRole('textbox', { name: 'Nome da campanha' })).toBeRequired()
    expect(screen.getByLabelText('Início da vigência')).toHaveValue(localDateTimeValue())
    expect(screen.getByLabelText('Fim da vigência')).toHaveValue('')
    expect(screen.getByRole('spinbutton', { name: 'Duração' })).toHaveValue(30)
    expect(screen.queryByRole('button', { name: /Modelo/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Teto máximo/ })).not.toBeInTheDocument()
    expect(screen.getByText('Informações').closest('li')).toHaveAttribute('aria-current', 'step')
    expect(within(screen.getByRole('complementary', { name: 'Resumo da configuração' })).getByText('Informações básicas').closest('li')).toHaveTextContent('Informações básicas: pendente')
  })

  it('valida obrigatórios e foca o primeiro campo inválido', async () => {
    const user = setup()
    fireEvent.change(screen.getByLabelText('Início da vigência'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('Fim da vigência'), { target: { value: '' } })
    await user.clear(screen.getByRole('spinbutton', { name: 'Duração' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Informe o nome da campanha.')).toBeVisible()
    expect(screen.getByText('Informe uma data e hora de início válidas.')).toBeVisible()
    expect(screen.getByText('Informe uma data e hora de fim válidas.')).toBeVisible()
    expect(screen.getByText('Informe uma quantidade inteira de dias maior que zero.')).toBeVisible()
    expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveFocus()
  })

  it('recusa início da vigência anterior ao momento atual', async () => {
    const user = setup()
    await user.type(screen.getByRole('textbox', { name: 'Nome da campanha' }), 'Campanha atrasada')
    fireEvent.change(screen.getByLabelText('Início da vigência'), { target: { value: '2020-01-01T08:00' } })
    fireEvent.change(screen.getByLabelText('Fim da vigência'), { target: { value: '2026-12-31T23:59' } })
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('O início da vigência não pode ser anterior ao momento atual.')).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Alvos e benefícios' })).not.toBeInTheDocument()
  })

  it('valida ordem de datas e duração e permite corrigir os campos', async () => {
    const user = setup()
    await user.type(screen.getByRole('textbox', { name: 'Nome da campanha' }), 'Volta às Aulas 2026')
    fireEvent.change(screen.getByLabelText('Fim da vigência'), { target: { value: '2026-09-30T23:59' } })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Duração' }), { target: { value: '0' } })
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('O fim da vigência deve ser posterior ao início.')).toBeVisible()
    expect(screen.getByRole('spinbutton', { name: 'Duração' })).toHaveAttribute('aria-invalid', 'true')
    fireEvent.change(screen.getByLabelText('Fim da vigência'), { target: { value: '2026-12-31T23:59' } })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Duração' }), { target: { value: '45' } })
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { name: 'Alvos e benefícios' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveValue('Volta às Aulas 2026')
    expect(screen.getByRole('spinbutton', { name: 'Duração' })).toHaveValue(45)
    expect(window.location.pathname).toBe('/campanhas/nova')
    expect(within(screen.getByRole('complementary', { name: 'Resumo da configuração' })).getByText('Informações básicas').closest('li')).toHaveTextContent('Informações básicas: completo')
  })

  it('retorna pela sidebar sem alterações', async () => {
    const user = setup()
    await user.click(within(screen.getByRole('navigation', { name: 'Principal' })).getByRole('link', { name: 'Campanhas' }))
    expect(screen.getByRole('heading', { name: 'Gerenciamento de Campanhas' })).toBeVisible()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('confirma o descarte ao sair para outra seção pela sidebar', async () => {
    const user = setup()
    await user.type(screen.getByRole('textbox', { name: 'Nome da campanha' }), 'Campanha em edição')
    await user.click(within(screen.getByRole('navigation', { name: 'Principal' })).getByRole('link', { name: 'Visão geral' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Descartar alterações?' })
    expect(dialog).toHaveTextContent('Deseja sair desta tela?')
    expect(window.location.pathname).toBe('/campanhas/nova')
    await user.click(within(dialog).getByRole('button', { name: 'Descartar alterações' }))
    expect(window.location.pathname).toBe('/home')
    expect(await screen.findByRole('heading', { level: 1, name: 'Olá, Lucas!' })).toBeVisible()
  })

  it('confirma descarte, permite cancelar e devolve foco', async () => {
    const user = setup()
    await user.type(screen.getByRole('textbox', { name: 'Nome da campanha' }), 'Campanha em edição')
    const link = within(screen.getByRole('navigation', { name: 'Caminho' })).getByRole('link', { name: 'Campanhas' })
    await user.click(link)
    const dialog = await screen.findByRole('alertdialog', { name: 'Descartar alterações?' })
    await user.click(within(dialog).getByRole('button', { name: 'Continuar editando' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveValue('Campanha em edição')
    await waitFor(() => expect(link).toHaveFocus())
    await user.click(link)
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Descartar alterações' }))
    expect(screen.getByRole('heading', { name: 'Gerenciamento de Campanhas' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Nova campanha' }))
    expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveValue('')
  })

  it('salva rascunho local e restaura ao voltar', async () => {
    const user = setup()
    await user.type(screen.getByRole('textbox', { name: 'Nome da campanha' }), 'Rascunho local')
    await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
    expect(await screen.findByText('Rascunho salvo neste navegador.')).toBeVisible()
    await user.click(within(screen.getByRole('navigation', { name: 'Caminho' })).getByRole('link', { name: 'Campanhas' }))
    expect(screen.getByRole('heading', { name: 'Gerenciamento de Campanhas' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Nova campanha' }))
    expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveValue('Rascunho local')
  })

  it('restaura rascunho antigo com validade padrão sem exigir seleções ocultas', async () => {
    localStorage.setItem(campaignDraftStorageKey, JSON.stringify({ information: { ...initialCampaignDraft.information, name: 'Campanha antiga', voucherModel: '', voucherCap: '' } }))
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { name: 'Alvos e benefícios' })).toBeVisible()
    expect(screen.queryByText('Selecione o modelo de validade.')).not.toBeInTheDocument()
    expect(screen.queryByText('Selecione o teto máximo.')).not.toBeInTheDocument()
  })

  it('ignora rascunhos inválidos e informa falha ao salvar sem perder dados', async () => {
    localStorage.setItem(campaignDraftStorageKey, '{inválido')
    const user = setup()
    expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveValue('')
    await user.type(screen.getByRole('textbox', { name: 'Nome da campanha' }), 'Manter dados')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage indisponível') })
    await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
    expect(await screen.findByText('Não foi possível salvar o rascunho.')).toBeVisible()
    expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveValue('Manter dados')
  })

  it('protege a recarga apenas enquanto existem alterações não salvas', async () => {
    const user = setup()
    const cleanEvent = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(cleanEvent)
    expect(cleanEvent.defaultPrevented).toBe(false)
    await user.type(screen.getByRole('textbox', { name: 'Nome da campanha' }), 'Alterações')
    const dirtyEvent = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(dirtyEvent)
    expect(dirtyEvent.defaultPrevented).toBe(true)
  })

  it('restaura um rascunho com datas impossíveis e rejeita a continuidade', async () => {
    localStorage.setItem(campaignDraftStorageKey, JSON.stringify({ information: { ...initialCampaignDraft.information, name: 'Teste', start: '2026-02-31T08:00' } }))
    render(<><CreateCampaignPage /><FeedbackProvider /></>)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Informe uma data e hora de início válidas.')).toBeVisible()
  })
})


async function openBenefits() {
  localStorage.setItem(campaignDraftStorageKey, JSON.stringify({ ...initialCampaignDraft, information: { ...initialCampaignDraft.information, name: 'Campanha completa' } }))
  const user = setup()
  await user.click(screen.getByRole('button', { name: 'Continuar' }))
  return user
}

async function selectBatchGroup(user: ReturnType<typeof userEvent.setup>, name = 'Grupo demonstrativo A') {
  await user.click(screen.getByRole('button', { name: /Grupos de clientes/ }))
  await user.click(await screen.findByRole('option', { name: new RegExp(name) }))
  await user.keyboard('{Escape}')
}

describe('Alvos e benefícios', () => {
  it('avança com a primeira etapa válida, indica conclusão e foca o título', async () => {
    await openBenefits()
    const heading = screen.getByRole('heading', { name: 'Alvos e benefícios' })
    expect(heading).toBeVisible()
    expect(heading).toHaveFocus()
    const progress = screen.getByRole('navigation', { name: 'Etapas da criação' })
    expect(within(progress).getByText('Alvos e benefícios').closest('li')).toHaveAttribute('aria-current', 'step')
    expect(within(progress).getByText('Informações').closest('li')).toHaveTextContent('concluída')
    expect(within(progress).getByRole('button', { name: 'Informações, etapa concluída. Abrir etapa.' })).toBeVisible()
    expect(within(progress).queryByRole('button', { name: 'Alvos e benefícios, etapa concluída. Abrir etapa.' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Tipo de benefício/ })).toHaveTextContent('Desconto percentual (%)')
    expect(screen.getByRole('radio', { name: 'Valor total da compra' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Automática' })).toBeChecked()
    expect(screen.queryByLabelText('Total previsto')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Produtos ou categoria/ })).toBeEnabled()
    await userEvent.setup().click(screen.getByRole('radio', { name: 'Em lote' }))
    expect(screen.getByRole('button', { name: /Grupos de clientes/ })).toBeVisible()
    expect(screen.getByLabelText('Total previsto')).toHaveTextContent('0 vouchers')
  })

  it('bloqueia avanço da primeira etapa sem nome', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.queryByRole('heading', { name: 'Alvos e benefícios' })).not.toBeInTheDocument()
    expect(screen.getByText('Informe o nome da campanha.')).toBeVisible()
  })

  it('valida desconto e quantidade máxima sem perder os valores', async () => {
    const user = await openBenefits()
    const percentage = screen.getByRole('textbox', { name: 'Valor do desconto (%)' })
    await user.clear(percentage)
    await user.type(percentage, '101')
    await user.clear(screen.getByRole('spinbutton', { name: /Quantidade máxima/ }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Informe um percentual entre 1% e 100%.')).toBeVisible()
    expect(screen.getByText('Informe uma quantidade máxima inteira maior que zero.')).toBeVisible()
    expect(percentage).toHaveValue('101')
    expect(percentage).toHaveFocus()
  })

  it('valida o teto percentual e o preserva no desconto único e rascunho', async () => {
    const user = await openBenefits()
    const maximum = screen.getByRole('textbox', { name: 'Valor máximo de desconto (R$)' })
    expect(screen.queryByRole('textbox', { name: 'Valor do desconto (R$)' })).not.toBeInTheDocument()
    await user.type(maximum, '-1')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText(/Informe um teto em reais/)).toBeVisible()
    await user.clear(maximum)
    await user.type(maximum, '150,50')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { name: 'Regras e público' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
    const saved = JSON.parse(localStorage.getItem(campaignDraftStorageKey) ?? '{}')
    expect(saved.benefits.maximumDiscount).toBe('150,50')
    expect(saved.benefits.addedBenefits).toEqual([])
  })

  it('configura um desconto fixo sem oferecer acumulação de benefícios', async () => {
    const user = await openBenefits()
    expect(screen.queryByRole('button', { name: 'Adicionar' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Tipo de benefício/ }))
    await user.click(screen.getByRole('option', { name: 'Desconto com valor fixo (R$)' }))
    const fixed = screen.getByRole('textbox', { name: 'Valor do desconto (R$)' })
    expect(screen.queryByRole('textbox', { name: 'Valor do desconto (%)' })).not.toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Valor máximo de desconto (R$)' })).not.toBeInTheDocument()
    await user.clear(fixed)
    await user.type(fixed, '-2')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Informe um valor em reais maior que zero, com até duas casas decimais.')).toBeVisible()
    await user.clear(fixed)
    await user.type(fixed, '35,50')
    await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
    const saved = JSON.parse(localStorage.getItem(campaignDraftStorageKey) ?? '{}')
    expect(saved.benefits.fixedAmount).toBe('35,50')
    expect(saved.benefits.addedBenefits).toEqual([])
  })

  it('seleciona múltiplas categorias e preserva ao voltar e avançar', async () => {
    const user = await openBenefits()
    await user.click(screen.getByRole('radio', { name: 'Produtos ou categorias específicas' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Selecione ao menos um produto ou categoria.')).toBeVisible()
    await user.click(screen.getByRole('button', { name: /Produtos ou categoria/ }))
    await user.click(await screen.findByRole('option', { name: 'Moda' }))
    await user.click(screen.getByRole('option', { name: 'Calçados' }))
    await user.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: /Produtos ou categoria/ })).toHaveTextContent('Moda + Calçados')
    expect(screen.getByRole('button', { name: /Produtos ou categoria/ })).not.toHaveTextContent('and')
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveValue('Campanha completa')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('button', { name: /Produtos ou categoria/ })).toHaveTextContent('Moda')
    expect(screen.getByRole('radio', { name: 'Produtos ou categorias específicas' })).toBeChecked()
  })

  it('muda para produtos e valida a nova seleção', async () => {
    const user = await openBenefits()
    await user.click(screen.getByRole('radio', { name: 'Produtos ou categorias específicas' }))
    await user.click(screen.getByRole('button', { name: /^Categoria Tipo$/ }))
    await user.click(await screen.findByRole('option', { name: 'Produto' }))
    await user.click(screen.getByRole('button', { name: /Produtos ou categoria/ }))
    await user.click(await screen.findByRole('option', { name: /Camiseta demonstrativa/ }))
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { name: 'Regras e público' })).toBeVisible()
  })

  it('avança só com códigos de produto colados', async () => {
    const user = await openBenefits()
    await user.click(screen.getByRole('radio', { name: 'Produtos ou categorias específicas' }))
    await user.click(screen.getByRole('button', { name: /^Categoria Tipo$/ }))
    await user.click(await screen.findByRole('option', { name: 'Produto' }))
    expect(screen.getByRole('textbox', { name: 'Códigos de produto' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Informe ao menos um código ou selecione produtos.')).toBeVisible()
    await user.type(screen.getByRole('textbox', { name: 'Códigos de produto' }), 'CAM-001 — Camiseta; cam-001\nSKU-2')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { name: 'Regras e público' })).toBeVisible()
  })

  it('adiciona códigos pelo seletor e mostra os nomes com +', async () => {
    const user = await openBenefits()
    await user.click(screen.getByRole('radio', { name: 'Produtos ou categorias específicas' }))
    await user.click(screen.getByRole('button', { name: /^Categoria Tipo$/ }))
    await user.click(await screen.findByRole('option', { name: 'Produto' }))
    await user.type(screen.getByRole('textbox', { name: 'Adicionar ao seletor por código' }), 'CAM-DEMO — Camiseta{Enter}')
    expect(screen.getByRole('button', { name: /Produtos ou categoria/ })).toHaveTextContent('CAM-DEMO — Camiseta demonstrativa')
    expect(screen.getByRole('textbox', { name: 'Códigos de produto' })).toHaveValue('CAM-DEMO')
  })

  it('valida a geração automática e avança para a terceira etapa', async () => {
    const user = await openBenefits()
    const grant = screen.getByRole('spinbutton', { name: 'Quantidade por concessão' })
    await user.clear(grant)
    await user.type(grant, '0')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Informe uma quantidade por concessão inteira maior que zero.')).toBeVisible()
    await user.clear(grant)
    await user.type(grant, '2')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { name: 'Regras e público' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Onde a campanha vale' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Revisão' })).not.toBeInTheDocument()
  })

  it('calcula lote pelos grupos, mantém entre etapas e salva somente configuração', async () => {
    const user = await openBenefits()
    await user.clear(screen.getByRole('spinbutton', { name: 'Quantidade por concessão' }))
    await user.click(screen.getByRole('radio', { name: 'Em lote' }))
    expect(screen.queryByRole('spinbutton', { name: 'Quantidade por concessão' })).not.toBeInTheDocument()
    await selectBatchGroup(user)
    const quantity = screen.getByRole('spinbutton', { name: 'Quantidade por cliente' })
    await user.clear(quantity)
    await user.type(quantity, '2')
    expect(screen.getByLabelText('Total previsto')).toHaveTextContent('4 vouchers')
    await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
    const stored = localStorage.getItem(campaignDraftStorageKey) ?? ''
    expect(stored).not.toContain('52998224725')
    expect(stored).not.toContain('01234567890')
    expect(stored).not.toContain('demo-group-a')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { name: 'Regras e público' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    await user.clear(screen.getByRole('spinbutton', { name: 'Quantidade por cliente' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Informe uma quantidade por cliente inteira válida maior que zero.')).toBeVisible()
  })

  it('salva as duas etapas e restaura o benefício preenchido', async () => {
    const user = await openBenefits()
    const percentage = screen.getByRole('textbox', { name: 'Valor do desconto (%)' })
    await user.clear(percentage)
    await user.type(percentage, '15')
    await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
    await user.click(within(screen.getByRole('navigation', { name: 'Caminho' })).getByRole('link', { name: 'Campanhas' }))
    await user.click(screen.getByRole('button', { name: 'Nova campanha' }))
    expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveValue('Campanha completa')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('textbox', { name: 'Valor do desconto (%)' })).toHaveValue('15')
  })

  it('migra o rascunho anterior sem perder a primeira etapa', async () => {
    localStorage.setItem(campaignDraftStorageKey, JSON.stringify({ information: { ...initialCampaignDraft.information, name: 'Rascunho antigo' } }))
    const user = setup()
    expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveValue('Rascunho antigo')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('textbox', { name: 'Valor do desconto (%)' })).toHaveValue('20')
  })
})


async function openRules(rules = initialCampaignDraft.rules) {
  localStorage.setItem(campaignDraftStorageKey, JSON.stringify({ ...initialCampaignDraft, information: { ...initialCampaignDraft.information, name: 'Campanha de regras' }, rules }))
  const user = setup()
  await user.click(screen.getByRole('button', { name: 'Continuar' }))
  await user.click(screen.getByRole('button', { name: 'Continuar' }))
  return user
}

describe('Regras e público', () => {
  it('abre a terceira etapa e indica as duas anteriores concluídas', async () => {
    await openRules()
    expect(screen.getByRole('heading', { name: 'Regras e público' })).toHaveFocus()
    const progress = screen.getByRole('navigation', { name: 'Etapas da criação' })
    expect(within(progress).getByText('Regras e público').closest('li')).toHaveAttribute('aria-current', 'step')
    expect(within(progress).getByText('Informações').closest('li')).toHaveTextContent('concluída')
    expect(within(progress).getByText('Alvos e benefícios').closest('li')).toHaveTextContent('concluída')
    expect(screen.getByRole('button', { name: /Público elegível/ })).toHaveTextContent('Todos os clientes')
    expect(screen.getByRole('textbox', { name: 'Valor' })).toHaveValue('200,00')
    expect(screen.getByRole('textbox', { name: 'Mínimo' })).toHaveValue('100,00')
    expect(screen.getByRole('textbox', { name: 'Máximo' })).toHaveAttribute('placeholder', 'Sem limite')
  })

  it('não avança da segunda etapa se o desconto for inválido', async () => {
    const user = await openBenefits()
    await user.clear(screen.getByRole('textbox', { name: 'Valor do desconto (%)' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { name: 'Alvos e benefícios' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Regras e público' })).not.toBeInTheDocument()
  })

  it('valida valor obrigatório e mantém o foco e o conteúdo na terceira etapa', async () => {
    const user = await openRules()
    const amount = screen.getByRole('textbox', { name: 'Valor' })
    await user.clear(amount)
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Informe um valor válido, não negativo e com até duas casas decimais.')).toBeVisible()
    expect(amount).toHaveFocus()
    expect(screen.getByRole('heading', { name: 'Regras e público' })).toBeVisible()
    await user.type(amount, '1,234')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Informe um valor válido, não negativo e com até duas casas decimais.')).toBeVisible()
    expect(amount).toHaveValue('1,234')
  })

  it('adiciona condições e restrições editáveis sem apagar as anteriores', async () => {
    const user = await openRules()
    await user.click(screen.getByRole('button', { name: 'Adicionar condição +' }))
    await user.click(screen.getByRole('button', { name: 'Adicionar restrição +' }))
    const first = screen.getByRole('group', { name: 'Condição 1:' })
    const second = screen.getByRole('group', { name: 'Condição 2:' })
    const restriction = screen.getByRole('group', { name: 'Restrição 2:' })
    expect(within(first).getByRole('textbox', { name: 'Valor' })).toHaveValue('200,00')
    await user.type(within(second).getByRole('textbox', { name: 'Valor' }), '350,50')
    await user.type(within(restriction).getByRole('textbox', { name: 'Mínimo' }), '50')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { name: 'Onde a campanha vale' })).toBeVisible()
  })

  it('valida mínimo e máximo e permite máximo sem limite', async () => {
    const user = await openRules()
    const maximum = screen.getByRole('textbox', { name: 'Máximo' })
    await user.type(maximum, '99')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('O máximo não pode ser menor que o mínimo.')).toBeVisible()
    await user.clear(maximum)
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { name: 'Onde a campanha vale' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    const minimum = screen.getByRole('textbox', { name: 'Mínimo' })
    await user.clear(minimum)
    await user.type(minimum, '-1')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Informe um mínimo válido, não negativo e com até duas casas decimais.')).toBeVisible()
  })

  it('valida seleções obrigatórias e permite preencher pelos seletores', async () => {
    const user = await openRules({ ...initialCampaignDraft.rules, audience: '', conditions: [{ id: 'empty-condition', type: '', operator: '', value: '0' }] })
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Selecione o público elegível.')).toBeVisible()
    expect(screen.getByText('Selecione o tipo de condição.')).toBeVisible()
    expect(screen.getByText('Selecione o operador.')).toBeVisible()
    expect(screen.getByRole('button', { name: /Público elegível/ })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: /Público elegível/ }))
    await user.click(await screen.findByRole('option', { name: 'Todos os clientes' }))
    await user.click(screen.getByRole('button', { name: /Tipo de condição/ }))
    await user.click(await screen.findByRole('option', { name: 'Valor total da compra' }))
    await user.click(screen.getByRole('button', { name: /Operador/ }))
    await user.click(await screen.findByRole('option', { name: 'Maior ou igual a' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { name: 'Onde a campanha vale' })).toBeVisible()
  })

  it('confirma exclusão de todas as restrições e preserva condições no rascunho', async () => {
    const user = await openRules()
    await user.click(screen.getByRole('button', { name: 'Adicionar restrição +' }))
    const removeAll = screen.getByRole('button', { name: 'Excluir todas as restrições' })
    await user.click(removeAll)
    let dialog = screen.getByRole('alertdialog', { name: 'Excluir todas as restrições?' })
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    expect(screen.getByRole('group', { name: 'Restrição 1:' })).toBeVisible()
    expect(screen.getByRole('group', { name: 'Restrição 2:' })).toBeVisible()
    await user.click(removeAll)
    dialog = screen.getByRole('alertdialog', { name: 'Excluir todas as restrições?' })
    await user.click(within(dialog).getByRole('button', { name: 'Excluir' }))
    expect(screen.queryByRole('group', { name: 'Restrição 1:' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Excluir todas as restrições' })).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Condição 1:' })).toBeVisible()
    expect(await screen.findByText('Todas as restrições foram excluídas do rascunho.')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
    const saved = JSON.parse(localStorage.getItem(campaignDraftStorageKey) ?? '{}')
    expect(saved.rules.restrictions).toEqual([])
    expect(saved.rules.conditions).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Adicionar restrição +' }))
    expect(screen.getByRole('group', { name: 'Restrição 1:' })).toBeVisible()
  })

  it('explica grupos vazios e une restrições com E', async () => {
    const user = await openRules({ ...initialCampaignDraft.rules, conditions: [], restrictions: [] })
    expect(screen.getByText('Nenhuma condição cadastrada neste grupo.')).toBeVisible()
    expect(screen.getByText('Nenhuma restrição cadastrada neste grupo.')).toBeVisible()
    expect(screen.queryByRole('radio', { name: /Basta uma/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: /Exigir todas/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Adicionar restrição +' }))
    expect(screen.queryByLabelText('Combinação entre restrições')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Adicionar restrição +' }))
    expect(screen.getByLabelText('Combinação entre restrições')).toHaveTextContent('E')
  })

  it('preserva as três etapas e as coleções ao voltar e avançar', async () => {
    const user = await openRules()
    expect(screen.queryByLabelText('Combinação entre condições')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Adicionar condição +' }))
    expect(screen.getByLabelText('Combinação entre condições')).toHaveTextContent('E')
    await user.type(within(screen.getByRole('group', { name: 'Condição 2:' })).getByRole('textbox', { name: 'Valor' }), '500')
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.getByRole('textbox', { name: 'Valor do desconto (%)' })).toHaveValue('20')
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveValue('Campanha de regras')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(within(screen.getByRole('group', { name: 'Condição 2:' })).getByRole('textbox', { name: 'Valor' })).toHaveValue('500')
    expect(screen.getByLabelText('Combinação entre condições')).toHaveTextContent('E')
    expect(screen.queryByRole('radio', { name: /Basta uma/ })).not.toBeInTheDocument()
  })

  it('salva e restaura regras e avança para a quarta etapa', async () => {
    const user = await openRules()
    const amount = screen.getByRole('textbox', { name: 'Valor' })
    await user.clear(amount)
    await user.type(amount, '450,00')
    await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
    await user.click(within(screen.getByRole('navigation', { name: 'Caminho' })).getByRole('link', { name: 'Campanhas' }))
    await user.click(screen.getByRole('button', { name: 'Nova campanha' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('textbox', { name: 'Valor' })).toHaveValue('450,00')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { name: 'Onde a campanha vale' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Onde a campanha vale' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Revisão' })).not.toBeInTheDocument()
  })

  it('migra rascunhos sem regras preservando as duas primeiras etapas', async () => {
    localStorage.setItem(campaignDraftStorageKey, JSON.stringify({ information: { ...initialCampaignDraft.information, name: 'Migrar duas etapas' }, benefits: { ...initialCampaignDraft.benefits, percentage: '17' } }))
    const user = setup()
    expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveValue('Migrar duas etapas')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('textbox', { name: 'Valor do desconto (%)' })).toHaveValue('17')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('textbox', { name: 'Valor' })).toHaveValue('200,00')
  })
})

describe('Exclusão de condições', () => {
  it('remove condição vazia diretamente e preserva as outras', async () => {
    const user = await openRules()
    await user.click(screen.getByRole('button', { name: 'Adicionar condição +' }))
    await user.click(screen.getByRole('button', { name: 'Excluir condição 2' }))
    expect(screen.queryByRole('group', { name: 'Condição 2:' })).not.toBeInTheDocument()
    expect(within(screen.getByRole('group', { name: 'Condição 1:' })).getByRole('textbox', { name: 'Valor' })).toHaveValue('200,00')
    expect(screen.queryByRole('alertdialog', { name: /^Excluir condição/ })).not.toBeInTheDocument()
    expect(await screen.findByText('Condição excluída do rascunho.')).toBeVisible()
  })

  it('permite cancelar e confirma somente a exclusão selecionada', async () => {
    const user = await openRules()
    await user.click(screen.getByRole('button', { name: 'Adicionar condição +' }))
    await user.type(within(screen.getByRole('group', { name: 'Condição 2:' })).getByRole('textbox', { name: 'Valor' }), '350')
    const trigger = screen.getByRole('button', { name: 'Excluir condição 1' })
    await user.click(trigger)
    let dialog = await screen.findByRole('alertdialog', { name: /^Excluir condição/ })
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog', { name: /^Excluir condição/ })).not.toBeInTheDocument())
    expect(screen.getAllByRole('textbox', { name: 'Valor' })).toHaveLength(2)
    await user.click(trigger)
    dialog = await screen.findByRole('alertdialog', { name: /^Excluir condição/ })
    await user.click(within(dialog).getByRole('button', { name: 'Excluir' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog', { name: /^Excluir condição/ })).not.toBeInTheDocument())
    expect(screen.getByRole('textbox', { name: 'Valor' })).toHaveValue('350')
    expect(screen.getByRole('textbox', { name: 'Mínimo' })).toHaveValue('100,00')
  })

  it('permite excluir a última condição e adicionar outra', async () => {
    const user = await openRules()
    await user.clear(screen.getByRole('textbox', { name: 'Valor' }))
    await user.click(screen.getByRole('button', { name: 'Excluir condição 1' }))
    expect(screen.queryByRole('group', { name: 'Condição 1:' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Adicionar condição +' })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Adicionar condição +' }))
    expect(screen.getByRole('textbox', { name: 'Valor' })).toHaveValue('')
  })
})

async function openScope(scope = initialCampaignDraft.scope) {
  localStorage.setItem(campaignDraftStorageKey, JSON.stringify({
    ...initialCampaignDraft,
    information: { ...initialCampaignDraft.information, name: 'Campanha de escopo' },
    scope,
  }))
  const user = setup()

  for (let step = 1; step <= 3; step += 1) {
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
  }

  return user
}

describe('Onde a campanha vale', () => {
  it('avança da terceira etapa, marca progresso e mostra os campos editáveis', async () => {
    await openScope()
    expect(screen.getByRole('heading', { name: 'Onde a campanha vale' })).toHaveFocus()
    const summary = screen.getByRole('complementary', { name: 'Resumo da configuração' })
    expect(within(summary).getByText('Onde a campanha vale').closest('li')).toHaveTextContent('Onde a campanha vale: completo')
    const progress = screen.getByRole('navigation', { name: 'Etapas da criação' })
    expect(within(progress).getByText('Onde vale').closest('li')).toHaveAttribute('aria-current', 'step')
    expect(within(progress).getByText('Regras e público').closest('li')).toHaveTextContent('concluída')
    expect(screen.getByRole('radio', { name: 'Toda a rede' })).not.toBeChecked()
    expect(screen.getByRole('textbox', { name: 'Buscar lojas' })).toBeEnabled()
    for (const checkbox of screen.getAllByRole('checkbox')) expect(checkbox).toBeEnabled()
  })

  it('não marca Informações básicas como pendente só porque o relógio passou do início', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 30, 10, 0, 0))
    localStorage.setItem(campaignDraftStorageKey, JSON.stringify({
      ...initialCampaignDraft,
      information: {
        ...initialCampaignDraft.information,
        name: 'Campanha de escopo',
        start: '2026-11-30T10:00',
        end: '2026-12-31T23:59',
      },
    }))
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<><AppWithoutSessionGuard /><FeedbackProvider /></>)
    try {
      await user.click(screen.getByRole('button', { name: 'Continuar' }))
      act(() => { vi.setSystemTime(new Date(2026, 10, 30, 10, 2, 0)) })
      await user.click(screen.getByRole('button', { name: 'Continuar' }))
      await user.click(screen.getByRole('button', { name: 'Continuar' }))
      expect(screen.getByRole('heading', { name: 'Onde a campanha vale' })).toBeVisible()
      expect(within(screen.getByRole('complementary', { name: 'Resumo da configuração' })).getByText('Informações básicas').closest('li'))
        .toHaveTextContent('Informações básicas: completo')
    } finally {
      vi.useRealTimers()
    }
  })

  it('não avança da terceira etapa com regras inválidas', async () => {
    const user = await openRules()
    await user.clear(screen.getByRole('textbox', { name: 'Valor' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { name: 'Regras e público' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Onde a campanha vale' })).not.toBeInTheDocument()
  })

  it('valida lojas e canais e foca a busca sem apagar os dados anteriores', async () => {
    const user = await openScope()
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Adicione ao menos uma loja específica.')).toBeVisible()
    expect(screen.getByText('Selecione ao menos um canal para as lojas específicas.')).toBeVisible()
    expect(screen.getByRole('textbox', { name: 'Buscar lojas' })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.getByRole('textbox', { name: 'Valor' })).toHaveValue('200,00')
  })

  it('valida toda a rede e avança para a revisão', async () => {
    const user = await openScope()
    await user.click(screen.getByRole('radio', { name: 'Toda a rede' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Selecione ao menos um canal para toda a rede.')).toBeVisible()
    const channels = screen.getByRole('group', { name: 'Canais de toda a rede' })
    expect(within(channels).getByRole('checkbox', { name: 'Físico' })).toHaveFocus()
    await user.click(within(channels).getByRole('checkbox', { name: 'Físico' }))
    await user.click(within(channels).getByRole('checkbox', { name: 'Virtual' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { name: 'Uso do voucher' })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { name: 'Revisão' })).toBeVisible()
    expect(screen.queryByText('Campanha salva como rascunho.')).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Onde a campanha vale' })).toHaveTextContent('Físico e Virtual')
    expect(localStorage.getItem(campaignDraftStorageKey)).not.toBeNull()
  })

  it('busca por código e nome, adiciona lojas e valida os canais específicos', async () => {
    const user = await openScope()
    const search = screen.getByRole('textbox', { name: 'Buscar lojas' })
    await user.type(search, '002')
    await user.click(screen.getByRole('button', { name: 'Adicionar loja 002 — Loja Shopping' }))
    expect(search).toHaveValue('')
    expect(screen.getByRole('list', { name: 'Lojas selecionadas' })).toHaveTextContent('002 — Loja Shopping')
    await user.type(search, 'centro')
    await user.click(screen.getByRole('button', { name: 'Adicionar loja 001 — Loja Centro' }))
    const channels = screen.getByRole('group', { name: 'Canais das lojas específicas' })
    await user.click(within(channels).getByRole('checkbox', { name: 'Virtual' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { name: 'Revisão' })).toBeVisible()
    expect(screen.getByRole('region', { name: 'Onde a campanha vale' })).toHaveTextContent('Loja Shopping')
    expect(screen.getByRole('region', { name: 'Onde a campanha vale' })).toHaveTextContent('Loja Centro')
  })

  it('mostra busca vazia, remove loja selecionada e permite desmarcar os canais', async () => {
    const user = await openScope({ ...initialCampaignDraft.scope, storeIds: ['store-center'], storeChannels: ['physical'] })
    const search = screen.getByRole('textbox', { name: 'Buscar lojas' })
    await user.type(search, 'inexistente')
    expect(screen.getByRole('heading', { name: 'Nenhuma loja encontrada' })).toBeVisible()
    await user.clear(search)
    await user.click(screen.getByRole('button', { name: 'Remover loja 001 — Loja Centro' }))
    const channels = screen.getByRole('group', { name: 'Canais das lojas específicas' })
    await user.click(within(channels).getByRole('checkbox', { name: 'Físico' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Adicione ao menos uma loja específica.')).toBeVisible()
    expect(screen.getByText('Selecione ao menos um canal para as lojas específicas.')).toBeVisible()
  })

  it('preserva as quatro etapas ao voltar e mantém escolhas alternativas do escopo', async () => {
    const user = await openScope({
      ...initialCampaignDraft.scope,
      storeIds: ['store-shopping'],
      storeChannels: ['virtual'],
      networkChannels: ['physical'],
    })
    await user.click(screen.getByRole('radio', { name: 'Toda a rede' }))
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.getByRole('textbox', { name: 'Valor' })).toHaveValue('200,00')
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.getByRole('textbox', { name: 'Valor do desconto (%)' })).toHaveValue('20')
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveValue('Campanha de escopo')
    for (let step = 1; step <= 3; step += 1) await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('radio', { name: 'Toda a rede' })).toBeChecked()
    expect(screen.getByRole('list', { name: 'Lojas selecionadas' })).toHaveTextContent('Loja Shopping')
    expect(within(screen.getByRole('group', { name: 'Canais das lojas específicas' })).getByRole('checkbox', { name: 'Virtual' })).toBeChecked()
    expect(within(screen.getByRole('group', { name: 'Canais de toda a rede' })).getByRole('checkbox', { name: 'Físico' })).toBeChecked()
  })

  it('salva e restaura o escopo junto com o rascunho', async () => {
    const user = await openScope()
    await user.click(screen.getByRole('radio', { name: 'Toda a rede' }))
    await user.click(within(screen.getByRole('group', { name: 'Canais de toda a rede' })).getByRole('checkbox', { name: 'Físico' }))
    await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
    await user.click(within(screen.getByRole('navigation', { name: 'Caminho' })).getByRole('link', { name: 'Campanhas' }))
    await user.click(screen.getByRole('button', { name: 'Nova campanha' }))
    for (let step = 1; step <= 3; step += 1) await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('radio', { name: 'Toda a rede' })).toBeChecked()
    expect(within(screen.getByRole('group', { name: 'Canais de toda a rede' })).getByRole('checkbox', { name: 'Físico' })).toBeChecked()
  })

  it('migra rascunho de três etapas sem perder as informações salvas', async () => {
    localStorage.setItem(campaignDraftStorageKey, JSON.stringify({
      information: { ...initialCampaignDraft.information, name: 'Rascunho de três etapas' },
      benefits: initialCampaignDraft.benefits,
      rules: initialCampaignDraft.rules,
    }))
    const user = setup()
    expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveValue('Rascunho de três etapas')
    for (let step = 1; step <= 3; step += 1) await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('radio', { name: 'Toda a rede' })).not.toBeChecked()
    expect(screen.getByRole('textbox', { name: 'Buscar lojas' })).toHaveValue('')
  })
})

async function openReview() {
  const user = await openScope({
    ...initialCampaignDraft.scope,
    mode: 'network',
    networkChannels: ['physical', 'virtual'],
  })
  await user.click(screen.getByRole('button', { name: 'Continuar' }))
  await user.click(screen.getByRole('button', { name: 'Continuar' }))
  return user
}

describe('Lote por grupos cadastrados', () => {
  it('exige grupos, agrega sem duplicar clientes, valida o teto e grava o rascunho local', async () => {
    localStorage.setItem(campaignDraftStorageKey, JSON.stringify({
      ...initialCampaignDraft,
      information: { ...initialCampaignDraft.information, name: 'Campanha em lote' },
      scope: { ...initialCampaignDraft.scope, mode: 'network', networkChannels: ['physical'] },
    }))
    const post = vi.spyOn(api, 'post')
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await user.click(screen.getByRole('radio', { name: 'Em lote' }))
    expect(screen.queryByText(/Prévia local do lote/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Selecione ao menos um grupo com clientes para continuar.')).toBeVisible()
    await selectBatchGroup(user)
    await selectBatchGroup(user, 'Grupo demonstrativo B')
    expect(screen.getByRole('list', { name: 'Grupos selecionados' })).toHaveTextContent('Grupo demonstrativo A')
    expect(screen.getByRole('list', { name: 'Grupos selecionados' })).toHaveTextContent('Grupo demonstrativo B')
    expect(screen.getByLabelText('Total previsto')).toHaveTextContent('4 vouchers')
    const maximum = screen.getByRole('spinbutton', { name: /Quantidade máxima/ })
    await user.clear(maximum)
    await user.type(maximum, '1')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('O total do lote excede a quantidade máxima da campanha.')).toBeVisible()
    await user.clear(maximum)
    await user.type(maximum, '4')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    const review = screen.getByRole('region', { name: 'Alvo e benefícios' })
    expect(review).toHaveTextContent('Grupo demonstrativo A, Grupo demonstrativo B')
    expect(review).toHaveTextContent('Clientes únicos:4')
    await user.click(screen.getByRole('button', { name: 'Salvar campanha' }))
    expect(await screen.findByText('Campanha salva como rascunho.')).toBeVisible()
    expect(post).not.toHaveBeenCalled()
  })

  it('exige seleção ao reabrir rascunho e limpa grupos ao trocar para automática', async () => {
    localStorage.setItem(campaignDraftStorageKey, JSON.stringify({
      ...initialCampaignDraft,
      information: { ...initialCampaignDraft.information, name: 'Lote salvo' },
      benefits: { ...initialCampaignDraft.benefits, generationMode: 'batch' },
    }))
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.queryByRole('list', { name: 'Grupos selecionados' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Total previsto')).toHaveTextContent('0 vouchers')
    await selectBatchGroup(user)
    expect(screen.getByRole('list', { name: 'Grupos selecionados' })).toBeVisible()
    await user.click(screen.getByRole('radio', { name: 'Automática' }))
    await user.click(screen.getByRole('radio', { name: 'Em lote' }))
    expect(screen.queryByRole('list', { name: 'Grupos selecionados' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Total previsto')).toHaveTextContent('0 vouchers')
  })
})

describe('Revisão geral', () => {
  it('mostra a quinta etapa com dados reais formatados e resumo completo', async () => {
    await openReview()
    expect(screen.getByRole('heading', { name: 'Revisão' })).toHaveFocus()
    const progress = screen.getByRole('navigation', { name: 'Etapas da criação' })
    expect(within(progress).getByText('Revisão').closest('li')).toHaveAttribute('aria-current', 'step')
    expect(within(progress).getByText('Onde vale').closest('li')).toHaveTextContent('concluída')
    const information = screen.getByRole('region', { name: 'Informações' })
    expect(information).toHaveTextContent('Campanha de escopo')
    expect(information).toHaveTextContent('01/12/2026 08:00 a 31/12/2026 23:59')
    expect(information).toHaveTextContent('30 dias após a emissão')
    expect(information).not.toHaveTextContent('Toda a rede')
    const scope = screen.getByRole('region', { name: 'Onde a campanha vale' })
    expect(scope).toHaveTextContent('Toda a rede')
    expect(scope).toHaveTextContent('Físico e Virtual')
    expect(screen.getByRole('region', { name: 'Alvo e benefícios' })).toHaveTextContent('20%')
    expect(screen.getByRole('region', { name: 'Regras e público' })).toHaveTextContent(/R\$\s*200,00/)
    expect(screen.getByRole('region', { name: 'Regras e público' })).toHaveTextContent('Sem limite')
    const summary = screen.getByRole('complementary', { name: 'Resumo da configuração' })
    expect(within(summary).getByText('Condições de geração').closest('li')).toHaveTextContent('completo')
    expect(screen.getByRole('button', { name: 'Salvar campanha' })).toBeEnabled()
    expect(within(progress).getByRole('button', { name: 'Informações, etapa concluída. Abrir etapa.' })).toBeVisible()
    expect(within(progress).getByRole('button', { name: 'Alvos e benefícios, etapa concluída. Abrir etapa.' })).toBeVisible()
    expect(within(progress).getByRole('button', { name: 'Regras e público, etapa concluída. Abrir etapa.' })).toBeVisible()
    expect(within(progress).getByRole('button', { name: 'Onde vale, etapa concluída. Abrir etapa.' })).toBeVisible()
    expect(within(progress).getByRole('button', { name: 'Uso do voucher, etapa concluída. Abrir etapa.' })).toBeVisible()
    const usage = screen.getByRole('region', { name: 'Uso do voucher' })
    expect(usage).toHaveTextContent('Mesmos produtos da concessão')
    expect(usage).toHaveTextContent('Qualquer dia e horário')
    expect(within(progress).queryByRole('button', { name: 'Revisão, etapa concluída. Abrir etapa.' })).not.toBeInTheDocument()
  })

  it('abre a etapa pelo item completo do resumo', async () => {
    const user = await openReview()
    const summary = screen.getByRole('complementary', { name: 'Resumo da configuração' })
    await user.click(within(summary).getByRole('button', { name: 'Informações básicas, completo. Abrir etapa.' }))
    expect(screen.getByRole('heading', { name: 'Informações básicas' })).toHaveFocus()
    expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveValue('Campanha de escopo')
  })

  it('abre a etapa pelo stepper verde e foca o título', async () => {
    const user = await openReview()
    const progress = screen.getByRole('navigation', { name: 'Etapas da criação' })
    await user.click(within(progress).getByRole('button', { name: 'Informações, etapa concluída. Abrir etapa.' }))
    expect(screen.getByRole('heading', { name: 'Informações básicas' })).toHaveFocus()
    expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveValue('Campanha de escopo')
  })

  it('abre o escopo pelo Editar da revisão', async () => {
    const user = await openReview()
    await user.click(screen.getByRole('button', { name: 'Editar Onde a campanha vale' }))
    expect(screen.getByRole('radio', { name: 'Toda a rede' })).toBeChecked()
    expect(screen.getByRole('heading', { name: 'Onde a campanha vale' })).toHaveFocus()
  })

  it('volta ao escopo, permite corrigir dados e atualiza a revisão', async () => {
    const user = await openReview()
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.getByRole('heading', { name: 'Uso do voucher' })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.getByRole('radio', { name: 'Toda a rede' })).toBeChecked()
    const channels = screen.getByRole('group', { name: 'Canais de toda a rede' })
    await user.click(within(channels).getByRole('checkbox', { name: 'Virtual' }))
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    const name = screen.getByRole('textbox', { name: 'Nome da campanha' })
    await user.clear(name)
    await user.type(name, 'Campanha revisada')
    for (let step = 1; step <= 5; step += 1) await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('region', { name: 'Informações' })).toHaveTextContent('Campanha revisada')
    expect(screen.getByRole('region', { name: 'Onde a campanha vale' })).not.toHaveTextContent('Virtual')
  })

  it('salva de forma simulada, retorna ao gerenciamento e inicia outro formulário limpo', async () => {
    const user = await openReview()
    await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
    expect(localStorage.getItem(campaignDraftStorageKey)).not.toBeNull()
    await user.click(screen.getByRole('button', { name: 'Salvar campanha' }))
    expect(await screen.findByText('Campanha salva como rascunho.')).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Gerenciamento de Campanhas' })).toBeVisible()
    expect(window.location.pathname).toBe('/campanhas')
    expect(localStorage.getItem(campaignDraftStorageKey)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Nova campanha' }))
    expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveValue('')
    expect(screen.getByText('Informações').closest('li')).toHaveAttribute('aria-current', 'step')
  })

  it('preserva revisão e dados quando não consegue limpar o rascunho local', async () => {
    const user = await openReview()
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('Storage indisponível') })
    await user.click(screen.getByRole('button', { name: 'Salvar campanha' }))
    expect(await screen.findByText('Não foi possível concluir o salvamento.')).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Revisão' })).toBeVisible()
    expect(screen.getByRole('region', { name: 'Informações' })).toHaveTextContent('Campanha de escopo')
    expect(screen.queryByText('Campanha salva como rascunho.')).not.toBeInTheDocument()
  })
})

it('revalida ao salvar e retorna à etapa apontada sem descartar o rascunho', async () => {
  const user = await openReview()
  const validationModule = await import('../data/campaignDraft')
  const invalidValidation = validationModule.validateCampaignDraft({
    ...initialCampaignDraft,
    information: { ...initialCampaignDraft.information, name: '' },
    scope: { ...initialCampaignDraft.scope, mode: 'network', networkChannels: ['physical'] },
  })
  // Exercita a defesa do salvamento caso a validação geral passe a rejeitar a campanha.
  vi.spyOn(validationModule, 'validateCampaignDraft').mockReturnValue(invalidValidation)

  await user.click(screen.getByRole('button', { name: 'Salvar campanha' }))
  expect(screen.getByRole('heading', { name: 'Informações básicas' })).toBeVisible()
  expect(screen.getByText('Informe o nome da campanha.')).toBeVisible()
  expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveFocus()
  expect(screen.getByRole('textbox', { name: 'Nome da campanha' })).toHaveValue('Campanha de escopo')
  expect(localStorage.getItem(campaignDraftStorageKey)).not.toBeNull()
  expect(screen.queryByText('Campanha salva como rascunho.')).not.toBeInTheDocument()
})

function rememberDraft(name: string) {
  const draft = {
    ...initialCampaignDraft,
    information: { ...initialCampaignDraft.information, name },
    scope: { mode: 'network' as const, networkChannels: ['physical' as const], storeIds: [], storeChannels: [] },
  }
  localStorage.setItem(campaignDraftStorageKey, JSON.stringify(draft))
}

async function continueToReview(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Continuar' }))
  await user.click(screen.getByRole('button', { name: 'Continuar' }))
  await user.click(screen.getByRole('button', { name: 'Continuar' }))
  await screen.findByRole('heading', { name: 'Onde a campanha vale' })
  await user.type(screen.getByRole('textbox', { name: 'Buscar lojas' }), 'Centro')
  await screen.findByRole('button', { name: /Loja Centro/ })
  await user.click(screen.getByRole('button', { name: 'Continuar' }))
  await screen.findByRole('heading', { name: 'Uso do voucher' })
  await user.click(screen.getByRole('button', { name: 'Continuar' }))
  expect(await screen.findByRole('heading', { name: 'Revisão' })).toBeVisible()
}

describe('Rascunho na API', () => {
  it('avisa sobre teto sem suporte e mantém o rascunho sem iniciar gravação', async () => {
    const analyst = mockUsers['analista@portal.dev'].user
    localStorage.setItem(TOKEN_KEY, generateMockJwt(analyst, 3600))
    localStorage.setItem(USER_KEY, JSON.stringify(analyst))
    rememberDraft('Campanha com teto')
    const stored = JSON.parse(localStorage.getItem(campaignDraftStorageKey) ?? '{}')
    stored.benefits.maximumDiscount = '100,00'
    localStorage.setItem(campaignDraftStorageKey, JSON.stringify(stored))
    const post = vi.spyOn(api, 'post')
    const user = userEvent.setup()
    render(<AuthProvider><App /><FeedbackProvider /></AuthProvider>)
    await continueToReview(user)
    expect(screen.getByText('Ajuste a configuração antes de enviar')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Salvar campanha' }))
    expect(await screen.findByText('Esta campanha não pode ser gravada assim.')).toBeVisible()
    expect(post).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: 'Revisão' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
    expect(JSON.parse(localStorage.getItem(campaignDraftStorageKey) ?? '{}').benefits.maximumDiscount).toBe('100,00')
    post.mockRestore()
  })

  it('analista grava a campanha e a vê na listagem', async () => {
    const analyst = mockUsers['analista@portal.dev'].user
    localStorage.setItem(TOKEN_KEY, generateMockJwt(analyst, 3600))
    localStorage.setItem(USER_KEY, JSON.stringify(analyst))
    rememberDraft('Campanha da API')
    const user = userEvent.setup()
    render(<AuthProvider><App /><FeedbackProvider /></AuthProvider>)
    await continueToReview(user)
    expect(screen.getByText(/ficam só neste navegador/)).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Salvar campanha' }))
    expect(await screen.findByRole('link', { name: 'Campanha da API' })).toBeVisible()
  })

  it('mostra os códigos recusados no 422 do PUT items', async () => {
    const analyst = mockUsers['analista@portal.dev'].user
    localStorage.setItem(TOKEN_KEY, generateMockJwt(analyst, 3600))
    localStorage.setItem(USER_KEY, JSON.stringify(analyst))
    rememberDraft('Campanha com código inválido')
    const stored = JSON.parse(localStorage.getItem(campaignDraftStorageKey) ?? '{}')
    stored.benefits.application = 'specific'
    stored.benefits.targetType = 'product'
    stored.benefits.productCodes = 'ZZZ-NOPE'
    localStorage.setItem(campaignDraftStorageKey, JSON.stringify(stored))
    server.use(http.put('*/api/v1/campaigns/:id/items', () => HttpResponse.json({
      status: 422,
      detail: 'Um ou mais códigos de produto não existem no catálogo.',
      code: 'CAMPAIGN_ITEM_PRODUCT_CODE_NOT_FOUND',
      codes: ['ZZZ-NOPE'],
    }, { status: 422 })))
    const user = userEvent.setup()
    render(<AuthProvider><App /><FeedbackProvider /></AuthProvider>)
    await continueToReview(user)
    await user.click(screen.getByRole('button', { name: 'Salvar campanha' }))
    expect(await screen.findByText('Códigos recusados: ZZZ-NOPE.')).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Alvos e benefícios' })).toBeVisible()
    expect(screen.getByRole('textbox', { name: 'Códigos de produto' })).toHaveValue('ZZZ-NOPE')
  })

  it('administrador não chama a API', async () => {
    const admin = mockUsers['admin@portal.dev'].user
    localStorage.setItem(TOKEN_KEY, generateMockJwt(admin, 3600))
    localStorage.setItem(USER_KEY, JSON.stringify(admin))
    rememberDraft('Campanha do administrador')
    const post = vi.spyOn(api, 'post')
    const user = userEvent.setup()
    render(<AuthProvider><App /><FeedbackProvider /></AuthProvider>)
    await continueToReview(user)
    await user.click(screen.getByRole('button', { name: 'Salvar campanha' }))
    expect(await screen.findByText('Esta conta não cria campanha.')).toBeVisible()
    expect(post).not.toHaveBeenCalled()
    post.mockRestore()
  })
})

async function openUsage(redemption = initialCampaignDraft.redemption) {
  localStorage.setItem(campaignDraftStorageKey, JSON.stringify({
    ...initialCampaignDraft,
    information: { ...initialCampaignDraft.information, name: 'Campanha de uso' },
    scope: { ...initialCampaignDraft.scope, mode: 'network', networkChannels: ['physical'] },
    redemption,
  }))
  const user = setup()
  for (let step = 1; step <= 4; step += 1) await user.click(screen.getByRole('button', { name: 'Continuar' }))
  return user
}

describe('Uso do voucher (US-034)', () => {
  it('etapa 3 separa a condição para ganhar do valor para usar', async () => {
    await openRules()
    expect(screen.getByRole('heading', { name: 'Condições para ganhar o voucher' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Valor da compra para usar o voucher' })).toBeVisible()
    expect(screen.getByText(/Não muda quem ganha/)).toBeVisible()
  })

  it('a etapa vazia avança e a revisão mostra o uso igual ao de hoje', async () => {
    const user = await openUsage()
    expect(screen.getByRole('heading', { name: 'Uso do voucher' })).toHaveFocus()
    const progress = screen.getByRole('navigation', { name: 'Etapas da criação' })
    expect(within(progress).getByText('Uso do voucher').closest('li')).toHaveAttribute('aria-current', 'step')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))

    const usage = screen.getByRole('region', { name: 'Uso do voucher' })
    expect(usage).toHaveTextContent('Onde usar:Mesmos produtos da concessão')
    expect(usage).toHaveTextContent('Quando usar:Qualquer dia e horário')
    expect(screen.getByRole('region', { name: 'Regras e público' })).toHaveTextContent('Condição para ganhar:')
    expect(screen.getByRole('region', { name: 'Regras e público' })).toHaveTextContent('Valor da compra para usar:')
  })

  it('não avança com janela sem dia e foca o primeiro dia', async () => {
    const user = await openUsage()
    await user.click(screen.getByRole('button', { name: 'Adicionar janela +' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(screen.getByText('Marque ao menos um dia.')).toBeVisible()
    const days = screen.getByRole('group', { name: 'Dias da janela 1' })
    expect(within(days).getByRole('checkbox', { name: 'Segunda' })).toHaveFocus()
    expect(screen.getByRole('heading', { name: 'Uso do voucher' })).toBeVisible()
  })

  it('janela que vira a noite avisa, avança e aparece na revisão', async () => {
    const user = await openUsage()
    await user.click(screen.getByRole('button', { name: 'Adicionar janela +' }))
    await user.click(within(screen.getByRole('group', { name: 'Dias da janela 1' })).getByRole('checkbox', { name: 'Sexta' }))
    const window = screen.getByRole('group', { name: 'Janela 1' })
    fireEvent.change(within(window).getByLabelText('Início'), { target: { value: '22:00' } })
    fireEvent.change(within(window).getByLabelText('Fim'), { target: { value: '01:59' } })
    expect(within(window).getByText('Esta janela passa da meia-noite e termina no dia seguinte.')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('region', { name: 'Uso do voucher' })).toHaveTextContent('Sexta, 22:00–01:59 (vira a noite)')
  })

  it('mostra categorias e janelas salvas no rascunho e abre a etapa pelo Editar', async () => {
    const user = await openUsage({
      categoryIds: ['category-fashion'],
      productIds: [],
      windows: [{ id: 'w1', days: ['Saturday', 'Sunday'], start: '08:00', end: '12:00' }],
    })
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    const usage = screen.getByRole('region', { name: 'Uso do voucher' })
    expect(usage).toHaveTextContent('Categoria: Moda')
    expect(usage).toHaveTextContent('Sábado e domingo, 08:00–12:00')

    await user.click(screen.getByRole('button', { name: 'Editar Uso do voucher' }))
    expect(screen.getByRole('heading', { name: 'Uso do voucher' })).toHaveFocus()
    expect(within(screen.getByRole('group', { name: 'Dias da janela 1' })).getByRole('checkbox', { name: 'Sábado' })).toBeChecked()
  })
})
