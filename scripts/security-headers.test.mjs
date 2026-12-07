import { describe, expect, it, vi } from 'vitest'
import { createVercelConfig } from './security-headers.mjs'

const api = 'https://api.example.test:8443/base'
const configuration = () => createVercelConfig({ VITE_API_BASE_URL: api })
const headers = config => Object.fromEntries(config.headers[0].headers.map(({ key, value }) => [key, value]))

describe('Segurança na Vercel', () => {
  it('restringe scripts e conexões à origem do portal e da API configurada', () => {
    const csp = headers(configuration())['Content-Security-Policy']
    expect(csp).toContain("script-src 'self';")
    expect(csp).toContain("connect-src 'self' https://api.example.test:8443;")
    expect(csp).not.toContain('/base')
    expect(csp).not.toContain('unsafe-eval')
    expect(csp).not.toContain('*')
    expect(csp).toContain("style-src 'self' 'unsafe-inline'")
  })

  it('bloqueia incorporação e objetos, preservando download e imagens locais', () => {
    const result = headers(configuration())
    expect(result['Content-Security-Policy']).toContain("frame-ancestors 'none'")
    expect(result['Content-Security-Policy']).toContain("object-src 'none'")
    expect(result['Content-Security-Policy']).toContain("base-uri 'none'")
    expect(result['Content-Security-Policy']).toContain("img-src 'self' data: blob:")
    expect(result['X-Frame-Options']).toBe('DENY')
    expect(result['X-Content-Type-Options']).toBe('nosniff')
    expect(result['Referrer-Policy']).toBe('strict-origin-when-cross-origin')
    expect(result['Permissions-Policy']).toBe('camera=(), microphone=(), geolocation=()')
    expect(result['Strict-Transport-Security']).toBe('max-age=31536000')
  })

  it.each(['', 'http://localhost:5026', '//api.example.test', 'https://user:pass@api.example.test',
    'https://api.example.test?q=x', 'https://api.example.test#x', "https://api.example.test; script-src *", 'https://*.example.test'])(
    'recusa URL de API insegura ou ambígua: %s', value => {
    expect(() => createVercelConfig({ VITE_API_BASE_URL: value })).toThrow('VITE_API_BASE_URL')
    },
  )

  it('autoriza imagens externas sem liberar conexões ou scripts ao provedor', () => {
    const result = createVercelConfig({ VITE_API_BASE_URL: api, CSP_IMAGE_ORIGINS: 'https://images.example.test, https://images.example.test' })
    const csp = headers(result)['Content-Security-Policy']
    expect(csp.match(/https:\/\/images.example.test/gu)).toHaveLength(1)
    expect(csp).toContain("connect-src 'self' https://api.example.test:8443;")
    expect(() => createVercelConfig({ VITE_API_BASE_URL: api, CSP_IMAGE_ORIGINS: 'data:text/html,x' })).toThrow('CSP_IMAGE_ORIGINS')
  })

  it('configura fallback SPA e aplica cabeçalhos a todas as rotas', () => {
    const result = configuration()
    expect(result.framework).toBe('vite')
    expect(result.outputDirectory).toBe('dist')
    expect(result.rewrites).toEqual([{ source: '/(.*)', destination: '/index.html' }])
    expect(result.headers[0].source).toBe('/(.*)')
  })

  it('a entrada real da Vercel utiliza as variáveis do deploy', async () => {
    vi.stubEnv('VITE_API_BASE_URL', api)
    try {
      const { config } = await import('../vercel.mjs')
      expect(headers(config)['Content-Security-Policy']).toContain('https://api.example.test:8443')
    } finally {
      vi.unstubAllEnvs()
    }
  })
})
