const fallbackPath = '/home'
const unsafeCharacters = /[\\\u0000-\u0020\u007f]/

/** Destino pós-login: apenas caminhos locais, sem normalização para outra origem. */
export function safeInternalPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || unsafeCharacters.test(raw)) return fallbackPath

  try {
    const url = new URL(raw, window.location.origin)
    const decodedPath = decodeURIComponent(url.pathname)
    if (url.origin !== window.location.origin || decodedPath.startsWith('//') || /[\\\u0000-\u001f\u007f]/.test(decodedPath) || decodedPath.includes(':')) return fallbackPath
    // Essas são as entradas de login; usá-las como destino mantém o usuário no formulário.
    if (decodedPath === '/' || /^\/login\/*$/i.test(decodedPath)) return fallbackPath
    return url.pathname + url.search + url.hash
  } catch {
    return fallbackPath
  }
}
