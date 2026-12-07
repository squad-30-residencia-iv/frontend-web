import { Component, Suspense, type ReactNode } from 'react'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Loading } from '../components/ui/Loading'

interface RouteContentProps {
  children: ReactNode
  onReload?: () => void
}

/** Uma falha ao baixar um chunk não deve deixar a rota em branco. */
class RouteLoadBoundary extends Component<RouteContentProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() { return { failed: true } }

  render() {
    if (this.state.failed) return <main>
      <EmptyState
        title="Não foi possível abrir esta página"
        description="Verifique sua conexão e recarregue a página para tentar novamente."
        action={<Button onPress={this.props.onReload ?? (() => window.location.reload())}>Recarregar página</Button>}
      />
    </main>
    return this.props.children
  }
}

export function RouteContent({ children, onReload }: RouteContentProps) {
  return <RouteLoadBoundary onReload={onReload}>
    <Suspense fallback={<Loading message="Carregando página…" />}>{children}</Suspense>
  </RouteLoadBoundary>
}
