// Política do host; não é importada pelo bundle do portal.
function httpsOrigin(value, variable) {
  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error(`${variable} deve conter uma URL HTTPS absoluta.`)
  }
  if (url.protocol !== 'https:' || url.hostname.includes('*') || url.username || url.password || url.search || url.hash ||
    /[\s;'"\\]/u.test(value)) {
    throw new Error(`${variable} deve conter uma URL HTTPS sem credenciais, query ou fragmento.`)
  }
  return url.origin
}

export function createVercelConfig(env) {
  const apiOrigin = httpsOrigin(env.VITE_API_BASE_URL ?? '', 'VITE_API_BASE_URL')
  const imageOrigins = (env.CSP_IMAGE_ORIGINS ?? '').split(',').filter(value => value.trim())
    .map(value => httpsOrigin(value.trim(), 'CSP_IMAGE_ORIGINS'))
  const images = [...new Set([apiOrigin, ...imageOrigins])].join(' ')
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    // HeroUI/React Aria e gráficos posicionam elementos com estilos dinâmicos.
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${images}`,
    "font-src 'self'",
    `connect-src 'self' ${apiOrigin}`,
    "worker-src 'none'",
    "object-src 'none'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join('; ')

  return {
    framework: 'vite',
    buildCommand: 'npm run build',
    outputDirectory: 'dist',
    rewrites: [{ source: '/(.*)', destination: '/index.html' }],
    headers: [{
      source: '/(.*)',
      headers: [
        { key: 'Content-Security-Policy', value: policy },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
      ],
    }],
  }
}
