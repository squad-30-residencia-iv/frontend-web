import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui/Button'
import { navigate } from '../navigation/navigate'
import './NotFoundPage.css'

export function NotFoundPage() {
  const { isAuthenticated } = useAuth()
  return <main className="not-found-page">
    <div className="not-found-card">
      <p className="not-found-code" aria-hidden="true">404</p>
      <h1>Página não encontrada</h1>
      <p>O endereço informado não existe. Verifique a URL ou retorne ao portal.</p>
      <Button onPress={() => navigate(isAuthenticated ? '/home' : '/login')}>
        {isAuthenticated ? 'Voltar para o início' : 'Ir para o login'}
      </Button>
    </div>
  </main>
}
