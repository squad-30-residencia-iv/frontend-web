/** Neutraliza fórmulas, inclusive após espaços/controles, e escapa o CSV pt-BR. */
export function csvCell(value: string, alwaysQuote = false): string {
  const safe = /^\s*[=+@-]/.test(value) || /^[\t\r\n]/.test(value) ? `'${value}` : value
  return alwaysQuote || /[";\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

export function serializeCsv(rows: readonly (readonly string[])[], alwaysQuote = false): string {
  return rows.map(row => row.map(value => csvCell(value, alwaysQuote)).join(';')).join('\r\n')
}

/** Um único BOM UTF-8 e liberação da URL mesmo se o clique falhar. */
export function downloadCsv(filename: string, content: string): void {
  const url = URL.createObjectURL(new Blob([`\uFEFF${content.replace(/^\uFEFF/, '')}`], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  try {
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
  } finally {
    link.remove()
    URL.revokeObjectURL(url)
  }
}
