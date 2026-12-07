import { api } from './api'
import type {
  CreateSatelliteAppPayload,
  CreateSatelliteAppResponse,
  RotateSecretResponse,
  SatelliteApp,
  SatelliteScope,
} from '../types/satellite'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readScopes(value: unknown): SatelliteScope[] | null {
  if (!Array.isArray(value)) return null
  const scopes: SatelliteScope[] = []
  for (const item of value) {
    if (item !== 'campaigns:read' && item !== 'vouchers:issue' && item !== 'vouchers:redeem') return null
    scopes.push(item)
  }
  return scopes
}

/** JSON da API (QUA-07): `isActive` e `clientSecret`. Sem `active` nem `newSecret`. */
export function parseSatelliteApp(value: unknown): SatelliteApp | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string'
    || typeof value.clientId !== 'string' || typeof value.networkId !== 'string'
    || typeof value.createdAt !== 'string' || typeof value.isActive !== 'boolean') {
    return null
  }
  const scopes = readScopes(value.scopes)
  if (!scopes) return null
  return {
    id: value.id,
    name: value.name,
    clientId: value.clientId,
    networkId: value.networkId,
    scopes,
    active: value.isActive,
    createdAt: value.createdAt,
  }
}

function parseCreateResponse(value: unknown): CreateSatelliteAppResponse {
  if (!isRecord(value) || typeof value.clientSecret !== 'string') {
    throw new Error('Resposta inesperada do servidor.')
  }
  const app = parseSatelliteApp(value.app)
  if (!app) throw new Error('Resposta inesperada do servidor.')
  return { app, clientSecret: value.clientSecret }
}

function parseRotateResponse(value: unknown): RotateSecretResponse {
  if (!isRecord(value) || typeof value.clientSecret !== 'string') {
    throw new Error('Resposta inesperada do servidor.')
  }
  return { clientSecret: value.clientSecret }
}

/** Lista aplicações da rede informada. */
export async function fetchSatelliteApps(networkId: string): Promise<SatelliteApp[]> {
  const { data } = await api.get<unknown>('/api/v1/satellite/apps', {
    params: { networkId },
  })
  if (!Array.isArray(data)) throw new Error('Resposta inesperada do servidor.')
  const apps = data.map(parseSatelliteApp)
  if (apps.some(app => app === null)) throw new Error('Resposta inesperada do servidor.')
  return apps as SatelliteApp[]
}

/** Cria aplicação satélite — retorna app + segredo (exibido uma única vez). */
export async function createSatelliteApp(
  payload: CreateSatelliteAppPayload,
): Promise<CreateSatelliteAppResponse> {
  const { data } = await api.post<unknown>('/api/v1/satellite/apps', payload)
  return parseCreateResponse(data)
}

/** Inativa uma aplicação satélite. */
export async function deactivateSatelliteApp(appId: string): Promise<SatelliteApp> {
  const { data } = await api.patch<unknown>(`/api/v1/satellite/apps/${encodeURIComponent(appId)}/deactivate`)
  const app = parseSatelliteApp(data)
  if (!app) throw new Error('Resposta inesperada do servidor.')
  return app
}

/** Rotaciona o segredo — retorna o novo (exibido uma única vez). */
export async function rotateSatelliteSecret(appId: string): Promise<RotateSecretResponse> {
  const { data } = await api.post<unknown>(
    `/api/v1/satellite/apps/${encodeURIComponent(appId)}/rotate-secret`,
  )
  return parseRotateResponse(data)
}
