const fallbackPath = '/home'
function hasUnsafeCharacters(value: string, rejectSpace = false): boolean {
  for (const character of value) {
    const code = character.charCodeAt(0)
    if (character === '\\' || code <= (rejectSpace ? 32 : 31) || code === 127) return true
  }
  return false
}

/** Destino pós-login: apenas caminhos locais, sem normalização para outra origem. */
export function safeInternalPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || hasUnsafeCharacters(raw, true)) return fallbackPath

  try {
    const url = new URL(raw, window.location.origin)
    const decodedPath = decodeURIComponent(url.pathname)
    if (url.origin !== window.location.origin || decodedPath.startsWith('//') || hasUnsafeCharacters(decodedPath) || decodedPath.includes(':')) return fallbackPath
    // Essas são as entradas de login; usá-las como destino mantém o usuário no formulário.
    if (decodedPath === '/' || /^\/login\/*$/i.test(decodedPath)) return fallbackPath
    return url.pathname + url.search + url.hash
  } catch {
    return fallbackPath
  }
}
