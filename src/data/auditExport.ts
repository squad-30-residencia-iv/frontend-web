import { downloadCsv, serializeCsv } from '../lib/csv'
import type { AuditRecord } from '../types/audit'
import { auditOperationLabels, auditStatusLabels, formatAuditDateTime, getAuditJustification } from './auditRepository'

export function createAuditCsv(records: readonly AuditRecord[]) {
  const rows = [
    ['Código', 'Campanha', 'Data e hora', 'Responsável', 'Operação', 'Perfil', 'Status', 'Crítica', 'Alterações', 'Motivo de bloqueio', 'Alertas prioritários', 'Falha técnica', 'Justificativa'],
    ...records.map(item => [
      item.code, item.campaignName, formatAuditDateTime(item.occurredAt, true), item.responsibleName,
      auditOperationLabels[item.operation], item.profile, auditStatusLabels[item.status], item.critical ? 'Sim' : 'Não',
      item.changes.map(change => `${change.field}: ${change.before} → ${change.after}`).join(' | '),
      item.blockingReason ?? '', item.priorityAlerts?.join(' | ') ?? '',
      item.technicalFailure ? `${item.technicalFailure.code}: ${item.technicalFailure.message}` : '',
      getAuditJustification(item),
    ]),
  ]
  return '\uFEFF' + serializeCsv(rows, true)
}

export function downloadAuditCsv(records: readonly AuditRecord[], filename = 'historico-auditoria.csv') {
  downloadCsv(filename, createAuditCsv(records))
}
