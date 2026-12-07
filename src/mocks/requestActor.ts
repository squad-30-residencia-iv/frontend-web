import { getStoredUser, isSessionActive, remainingSessionMs } from '../services/tokenStorage'
import { parseMockJwt } from './jwtUtils'

export function actorFromRequest(request: Request) {
  const token = request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? ''
  const fromBearer = token ? parseMockJwt(token) : null
  if (fromBearer && fromBearer.exp > Date.now() / 1000) return fromBearer

  if (request.headers.get('X-Requested-With') !== 'XMLHttpRequest' || !isSessionActive()) {
    return null
  }

  const user = getStoredUser()
  if (!user) return null

  const remaining = remainingSessionMs() ?? 0
  return {
    sub: user.id,
    exp: Math.floor((Date.now() + remaining) / 1000),
    name: user.name,
    email: user.email,
    role: user.role,
    networkId: user.networkId,
  }
}
