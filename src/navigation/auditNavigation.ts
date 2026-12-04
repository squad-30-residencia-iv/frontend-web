import { z } from 'zod'
import { navigate } from './navigate'
import { replaceRoute } from './replaceRoute'
import { readNavigationState } from './routerNavigation'
import type { AuditFilters } from '../types/audit'

const filtersSchema = z.object({
  search: z.string(),
  operation: z.enum(['all', 'edit', 'approve', 'pause', 'block', 'priority-alert', 'technical-failure']),
  responsible: z.string().min(1),
  period: z.enum(['all', '30', '90']),
})
const listStateSchema = z.object({
  filters: filtersSchema,
  applied: filtersSchema,
  page: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
})
export interface AuditListState {
  filters: AuditFilters
  applied: AuditFilters
  page: number
}

// Guarda somente o estado da interface, nunca cópias dos registros do repositório.
export function readAuditListState(): AuditListState | null {
  const result = z.object({ auditList: listStateSchema }).safeParse(readNavigationState())
  return result.success ? result.data.auditList : null
}

export function openAuditOperation(operationId: string, listState: AuditListState) {
  const current = readNavigationState()
  const previous = current && typeof current === 'object' ? current : {}
  replaceRoute(window.location.pathname + window.location.search + window.location.hash, { ...previous, auditList: listState })
  navigate(`/auditoria/${encodeURIComponent(operationId)}`, { auditList: listState })
}

export function returnToAudit() {
  const listState = readAuditListState()
  navigate('/auditoria', listState ? { auditList: listState } : null)
}
