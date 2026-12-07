import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Brand } from '../components/login/Brand'
import { CampaignIllustration } from '../components/login/CampaignIllustration'
import { Button } from '../components/ui/Button'
import { FeedbackAlert } from '../components/ui/FeedbackAlert'
import { Input } from '../components/ui/Input'
import { useAuth } from '../contexts/AuthContext'
import { replaceRoute } from '../navigation/replaceRoute'
import { safeInternalPath } from '../navigation/safeRedirect'
import { ApiError, InvalidCredentialsError } from '../services/auth'
import {
  validateLoginFields,
  type LoginFieldErrors,
} from '../services/loginValidation'
import './LoginPage.css'

export function LoginPage() {
  const { login, isAuthenticated } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const [redirectPath] = useState(() => safeInternalPath(new URLSearchParams(window.location.search).get('from')))

  useEffect(() => {
    if (isAuthenticated && !isSubmitting) {
      const current = window.location.pathname + window.location.search + window.location.hash
      if (current !== redirectPath) replaceRoute(redirectPath)
    }
  }, [isAuthenticated, isSubmitting, redirectPath])

  function handleEmailChange(value: string) {
    setEmail(value)
    if (fieldErrors.email) {
      setFieldErrors((prev) => ({ ...prev, email: undefined }))
    }
    if (formError) setFormError(null)
  }

  function handlePasswordChange(value: string) {
    setPassword(value)
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: undefined }))
    }
    if (formError) setFormError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    setFormError(null)
    const errors = validateLoginFields({ email, password })
    if (errors.email || errors.password) {
      setFieldErrors(errors)
      if (errors.email) {
        emailRef.current?.focus()
      } else if (errors.password) {
        passwordRef.current?.focus()
      }
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)

    try {
      await login({ email, password })
    } catch (error) {
      if (error instanceof InvalidCredentialsError) {
        setFormError('E-mail ou senha inválidos.')
      } else if (error instanceof ApiError) {
        if (error.status === 400 || error.status === 422) {
          setFormError(error.message)
        } else {
          setFormError('Não foi possível entrar agora.')
        }
      } else {
        setFormError('Não foi possível entrar agora.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <section
        aria-label="Portal Campanhas"
        className="login-marketing"
      >
        <div className="login-ambient" aria-hidden="true" />
        <Brand />
        <div className="login-headline">
          <h1 className="login-headline-title">
            Campanhas
            <br />
            que geram
            <br />
            <span className="login-headline-accent">resultados.</span>
          </h1>
        </div>
        <CampaignIllustration />
      </section>

      <section
        aria-labelledby="login-title"
        className="login-panel"
      >
        <div className="login-card">
          <h2
            id="login-title"
            className="login-card-title"
          >
            Bem-vindo de volta!
          </h2>
          <p className="login-card-description">
            Acesse sua conta para continuar
          </p>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="login-form"
          >
            <Input
              label="E-mail corporativo:"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="nome@email.com"
              isRequired
              value={email}
              onChange={handleEmailChange}
              inputProps={{ ref: emailRef }}
              errorMessage={fieldErrors.email}
              isInvalid={Boolean(fieldErrors.email)}
              isReadOnly={isSubmitting}
            />
            <Input
              label="Senha:"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••••"
              isRequired
              value={password}
              onChange={handlePasswordChange}
              inputProps={{ ref: passwordRef }}
              errorMessage={fieldErrors.password}
              isInvalid={Boolean(fieldErrors.password)}
              isReadOnly={isSubmitting}
            />
            <Button
              type="submit"
              fullWidth
              className="login-submit"
              isPending={isSubmitting}
            >
              Entrar
            </Button>
            {formError && (
              <FeedbackAlert
                type="error"
                title={formError}
              />
            )}
          </form>
        </div>
      </section>
    </main>
  )
}
