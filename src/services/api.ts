import axios from 'axios'
import { clearSession } from './tokenStorage'

export const api = axios.create({
  // Vazio = mesma origem. Com VITE_USE_MOCK=false, use o endereço absoluto da API.
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '',
  withCredentials: true,
})

type UnauthorizedHandler = () => void
let onUnauthorized: UnauthorizedHandler | null = null

/** O AuthProvider registra aqui o que fazer quando uma rota privada devolver 401. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler
}

function isAuthSessionRequest(url?: string) {
  return Boolean(url?.includes('/auth/login') || url?.includes('/auth/logout'))
}

api.interceptors.request.use((config) => {
  config.headers.set('X-Requested-With', 'XMLHttpRequest')
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401 && !isAuthSessionRequest(error.config?.url)) {
      clearSession()
      onUnauthorized?.()
    }
    return Promise.reject(error)
  },
)
