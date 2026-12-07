import { api } from './api'
import { isRecord } from '../lib/guards'
import { satelliteScopes } from '../types/satellite'
import type {
  CreateSatelliteAppPayload,
  CreateSatelliteAppResponse,
  RotateSecretResponse,
  SatelliteApp,
} from '../types/satellite'

const invalidResponse = () => new Error('A API retornou dados inválidos da aplicação satélite. Tente novamente.')

function nonEmpty(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function parseApp(value: unknown): SatelliteApp {
  if (!isRecord(value)) throw invalidResponse()
  const active = value.isActive !== undefined ? value.isActive : value.active
  if (!nonEmpty(value.id) || !nonEmpty(value.name) || !nonEmpty(value.clientId) ||
    !nonEmpty(value.networkId) || typeof active !== 'boolean' ||
    (value.active !== undefined && value.active !== active) ||
    !nonEmpty(value.createdAt) || !/^\d{4}-\d{2}-\d{2}T/u.test(value.createdAt) ||
    !Number.isFinite(Date.parse(value.createdAt)) || !Array.isArray(value.scopes)) throw invalidResponse()
  const scopes = value.scopes.map((scope: unknown) => {
    const known = satelliteScopes.find(allowed => allowed === scope)
    if (!known) throw invalidResponse()
    return known
  })
  return {
    id: value.id, name: value.name, clientId: value.clientId,
    networkId: value.networkId, scopes, active, createdAt: value.createdAt,
  }
}

/** JSON da API (QUA-07 / US-054): `isActive` canônico; `active` só como alias se não conflitar. */
export function parseSatelliteApp(value: unknown): SatelliteApp | null {
  try {
    return parseApp(value)
  } catch {
    return null
  }
}

function parseSecret(value: unknown): RotateSecretResponse {
  if (!isRecord(value) || !nonEmpty(value.clientSecret)) throw invalidResponse()
  return { clientSecret: value.clientSecret }
}

/** Lista aplicações da rede informada. */
export async function fetchSatelliteApps(networkId: string): Promise<SatelliteApp[]> {
  const { data } = await api.get<unknown>('/api/v1/satellite/apps', {
    params: { networkId },
  })
  if (!Array.isArray(data)) throw invalidResponse()
  const apps = data.map(parseApp)
  if (apps.some(app => app.networkId !== networkId)) throw invalidResponse()
  return apps
}

/** Cria aplicação satélite — retorna app + segredo (exibido uma única vez). */
export async function createSatelliteApp(
  payload: CreateSatelliteAppPayload,
): Promise<CreateSatelliteAppResponse> {
  const { data } = await api.post<unknown>('/api/v1/satellite/apps', payload)
  if (!isRecord(data)) throw invalidResponse()
  const app = parseApp(data.app)
  if (app.networkId !== payload.networkId) throw invalidResponse()
  return { app, ...parseSecret(data) }
}

/** Inativa uma aplicação satélite. */
export async function deactivateSatelliteApp(appId: string): Promise<SatelliteApp> {
  const { data } = await api.patch<unknown>(`/api/v1/satellite/apps/${encodeURIComponent(appId)}/deactivate`)
  const app = parseApp(data)
  if (app.id !== appId || app.active) throw invalidResponse()
  return app
}

/** Rotaciona o segredo — retorna o novo (exibido uma única vez). */
export async function rotateSatelliteSecret(appId: string): Promise<RotateSecretResponse> {
  const { data } = await api.post<unknown>(
    `/api/v1/satellite/apps/${encodeURIComponent(appId)}/rotate-secret`,
  )
  return parseSecret(data)
}
