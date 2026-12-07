import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { FeedbackProvider } from './components/ui/FeedbackProvider'
import { AuthProvider } from './contexts/AuthContext'
import './styles.css'

async function boot() {
  // F-25: o MSW nao entra no grafo do bundle de producao.
  if (import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true') {
    const { enableMocking } = await import('./mocks/enableMocking')
    await enableMocking()
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AuthProvider>
        <App />
        <FeedbackProvider />
      </AuthProvider>
    </StrictMode>,
  )
}

void boot()
