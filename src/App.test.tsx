import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from './App'
import { AuthProvider } from './contexts/AuthContext'
import { generateMockJwt } from './mocks/jwtUtils'
import { mockUsers } from './mocks/handlers/auth'
import { TOKEN_KEY, USER_KEY } from './services/tokenStorage'
import { server } from './mocks/server'
import { signInForTest } from './test/session'

/** Caminhos das chamadas à API de campanhas feitas durante o teste. */
function recordCampaignRequests() {
  const paths: string[] = []
  const onRequest = ({ request }: { request: Request }) => {
    const { pathname } = new URL(request.url)
    if (pathname.startsWith('/api/v1/campaigns')) paths.push(pathname)
  }
  server.events.on('request:start', onRequest)
  return { paths, stop: () => server.events.removeListener('request:start', onRequest) }
}

const analystUser = mockUsers['analista@portal.dev'].user
const adminUser = mockUsers['admin@portal.dev'].user

function renderApp() {
  return render(
    <AuthProvider>
      <App />
    </AuthProvider>,
  )
}

describe('App - Rotas protegidas e Autenticação', () => {
  beforeEach(() => {
    localStorage.clear()
    window.history.pushState({}, '', '/')
  })

  it('CA2: sem token, /campanhas redireciona para /login', async () => {
    window.history.pushState({}, '', '/campanhas')
    renderApp()

    await waitFor(() => {
      expect(window.location.pathname).toBe('/login')
      expect(window.location.search).toContain('from=%2Fcampanhas')
      expect(screen.getByRole('heading', { name: 'Bem-vindo de volta!' })).toBeVisible()
    })
  })

  it('CA2: sem token, /home redireciona para /login', async () => {
    window.history.pushState({}, '', '/home')
    renderApp()

    await waitFor(() => {
      expect(window.location.pathname).toBe('/login')
      expect(window.location.search).toContain('from=%2Fhome')
    })
  })

  it('com token válido, renderiza a página protegida', async () => {
    const validToken = generateMockJwt(analystUser, 3600)
    localStorage.setItem(TOKEN_KEY, validToken)
    localStorage.setItem(USER_KEY, JSON.stringify(analystUser))

    window.history.pushState({}, '', '/home')
    renderApp()

    await waitFor(() => {
      expect(screen.getByText('Portal Campanhas')).toBeVisible()
      expect(screen.getByText('Beatriz Analista')).toBeVisible()
      expect(screen.getByRole('button', { name: 'Sair' })).toBeVisible()
    })
  })

  it('CA3: clicar em Sair remove o token, encerra a sessão e retorna ao login', async () => {
    const user = userEvent.setup()
    const validToken = generateMockJwt(analystUser, 3600)
    localStorage.setItem(TOKEN_KEY, validToken)
    localStorage.setItem(USER_KEY, JSON.stringify(analystUser))

    window.history.pushState({}, '', '/home')
    renderApp()

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Sair' })).toBeVisible()
    })

    await user.click(screen.getByRole('button', { name: 'Sair' }))

    await waitFor(() => {
      expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
      expect(localStorage.getItem(USER_KEY)).toBeNull()
      expect(window.location.pathname).toBe('/login')
      expect(screen.getByRole('heading', { name: 'Bem-vindo de volta!' })).toBeVisible()
    })
  })

  it('rota /aplicacoes bloqueia acesso para perfil analista exibindo "Acesso não autorizado"', async () => {
    const validToken = generateMockJwt(analystUser, 3600)
    localStorage.setItem(TOKEN_KEY, validToken)
    localStorage.setItem(USER_KEY, JSON.stringify(analystUser))

    window.history.pushState({}, '', '/aplicacoes')
    renderApp()

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Acesso não autorizado' })).toBeVisible()
      expect(screen.getByText('Seu perfil não possui permissão para acessar esta área.')).toBeVisible()
    })
  })

  it('rota /aplicacoes permite acesso para perfil administrador', async () => {
    const validToken = generateMockJwt(adminUser, 3600)
    localStorage.setItem(TOKEN_KEY, validToken)
    localStorage.setItem(USER_KEY, JSON.stringify(adminUser))

    window.history.pushState({}, '', '/aplicacoes')
    renderApp()

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Aplicações Satélite' })).toBeVisible()
    })
  })
})

describe('App - id da campanha na URL (US-039, F-03)', () => {
  beforeEach(() => {
    localStorage.clear()
    signInForTest('analista@portal.dev')
  })

  it.each([
    ['/campanhas/nao-e-guid', 'Detalhes da campanha'],
    ['/campanhas/1/editar', 'Editar rascunho'],
    ['/campanhas/..%2Fnetworks/editar', 'Editar rascunho'],
  ])('%s mostra "Campanha não encontrada" sem chamar a API', async (path, title) => {
    const requests = recordCampaignRequests()
    window.history.pushState({}, '', path)

    renderApp()

    expect(await screen.findByRole('heading', { name: 'Campanha não encontrada' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeVisible()
    requests.stop()
    expect(requests.paths).toEqual([])
  })

  it('um Guid em /campanhas/:id carrega a campanha da API', async () => {
    const requests = recordCampaignRequests()
    window.history.pushState({}, '', '/campanhas/0199e3a0-0000-7000-8000-000000000111')

    renderApp()

    expect(await screen.findByRole('heading', { level: 2, name: 'Volta às Aulas' })).toBeVisible()
    requests.stop()
    expect(requests.paths).toContain('/api/v1/campaigns/0199e3a0-0000-7000-8000-000000000111')
  })
})

describe('App - tabela declarativa e 404 (F-10/F-11)', () => {
  it.each(['/rota-inexistente', '/home/extra', '/campanhas/id/editar/extra'])('mostra 404 pública para %s sem redirecionar ao login', async path => {
    window.history.replaceState(null, '', path)
    renderApp()
    expect(screen.getByRole('heading', { level: 1, name: 'Página não encontrada' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Bem-vindo de volta!' })).not.toBeInTheDocument()
    expect(window.location.pathname).toBe(path)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Ir para o login' }))
    expect(await screen.findByRole('heading', { name: 'Bem-vindo de volta!' })).toBeVisible()
    expect(window.location.pathname).toBe('/login')
  })

  it('usuário autenticado vê 404 e pode retornar à Home', async () => {
    signInForTest()
    window.history.replaceState(null, '', '/nao-existe')
    renderApp()
    expect(screen.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Voltar para o início' }))
    expect(await screen.findByRole('heading', { name: 'Olá, Beatriz!' })).toBeVisible()
    expect(window.location.pathname).toBe('/home')
  })

  it.each(['/', '/login'])('preserva %s como entrada pública explícita', path => {
    window.history.replaceState(null, '', path)
    renderApp()
    expect(screen.getByRole('heading', { name: 'Bem-vindo de volta!' })).toBeVisible()
  })

  it('nova campanha tem prioridade sobre o parâmetro dinâmico e preserva a confirmação de descarte', async () => {
    signInForTest()
    window.history.replaceState(null, '', '/campanhas/nova')
    renderApp()
    expect(await screen.findByRole('heading', { level: 1, name: 'Criar nova campanha' })).toBeVisible()
    expect(screen.queryByText('Campanha não encontrada')).not.toBeInTheDocument()
    const user = userEvent.setup()
    await user.type(screen.getByRole('textbox', { name: /Nome da campanha/ }), 'Rascunho em edição')
    await user.click(within(screen.getByRole('navigation', { name: 'Principal' })).getByRole('link', { name: 'Campanhas' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Descartar alterações?' })
    expect(dialog).toBeVisible()
    expect(window.location.pathname).toBe('/campanhas/nova')
    await user.click(within(dialog).getByRole('button', { name: 'Continuar editando' }))
    expect(screen.getByRole('textbox', { name: /Nome da campanha/ })).toHaveValue('Rascunho em edição')
  })
})
