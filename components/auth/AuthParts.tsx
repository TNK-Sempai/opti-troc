/**
 * Éléments communs des pages d'accès (bloc 6). Sans état : utilisables
 * depuis une page serveur comme depuis un composant client.
 */
import type { ReactNode } from 'react'
import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import { useCopy } from '@/i18n/use-copy'
import { useErrorText } from '@/i18n/use-error-text'
import shop from '@/components/shop/shop.module.css'
import a from './auth.module.css'

const PATHS = {
  check: 'm5 12 5 5 9-10',
  card: 'M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M7 15h3',
  upload: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4',
  trash: 'M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13',
  chevronLeft: 'm15 6-6 6 6 6',
  chevronRight: 'm9 6 6 6-6 6',
  lock: 'M5 13a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM8 11V8a4 4 0 0 1 8 0v3',
  alert: 'M12 8v5M12 16.5v.5M10.3 4.2 2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z',
  mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
  clock: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4',
  close: 'M6 6l12 12M18 6 6 18',
  image: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 16l5-5 4 4 3-3 4 4M15 9h.01',
  loader: 'M12 3a9 9 0 1 0 9 9',
} as const

export type AuthIconName = keyof typeof PATHS

export function AuthIcon({
  name,
  small = false,
  className = '',
}: {
  name: AuthIconName
  small?: boolean
  className?: string
}) {
  return (
    <svg viewBox="0 0 24 24" className={`${shop.icon} ${small ? shop.iconS : ''} ${className}`} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}

/** Racine des pages d'accès : couleurs et composants de la maquette. */
export function authRootClass(extra = '') {
  return `${shop.page} ${a.root} ${extra}`.trim()
}

export function AuthLogo({ light = false }: { light?: boolean }) {
  const { authCommon } = useCopy('auth')
  return (
    <Link href="/" className={`${a.logo} ${light ? a.logoLight : ''}`} aria-label={authCommon.logoLabel}>
      <span className={a.logoMark}>
        <Image src="/opti-troc-symbole-rond.png" alt="" fill sizes="38px" priority />
      </span>
      Opti-Troc
    </Link>
  )
}

/** Message d'erreur d'un champ : un code (validation.<code>) est traduit, un texte est rendu tel quel. */
export function FormError({ id, message }: { id?: string; message?: string | null }) {
  const errorText = useErrorText()
  if (!message) return null
  return (
    <p id={id} className={a.fieldError} role="alert">
      {errorText(message)}
    </p>
  )
}

export function AlertBox({ children, tone = 'error' }: { children: ReactNode; tone?: 'error' | 'ok' }) {
  return (
    <p className={tone === 'error' ? a.alert : a.notice} role={tone === 'error' ? 'alert' : 'status'}>
      <AuthIcon name={tone === 'error' ? 'alert' : 'check'} />
      <span>{children}</span>
    </p>
  )
}

/**
 * Mise en page de l'inscription : rail vert des 4 étapes à gauche (au-dessus
 * sur tablette, réduit au titre sur mobile), contenu de l'étape à droite.
 * `step` : étape affichée (1 à 4). Avec `stepDone`, cette étape et les
 * précédentes sont cochées et aucune n'est en cours (écran de confirmation).
 */
export function SignupShell({
  step,
  stepDone = false,
  title,
  showLogin = false,
  children,
}: {
  step: 1 | 2 | 3 | 4
  stepDone?: boolean
  title: string
  showLogin?: boolean
  children: ReactNode
}) {
  const { signupCopy, signupSteps } = useCopy('auth')
  const t = useTranslations('auth')
  return (
    <div className={authRootClass()}>
      <div className={a.signup}>
        <aside className={a.rail}>
          <AuthLogo light />
          <div>
            <p className={`${a.title} ${a.railTitle}`}>{signupCopy.railTitle}</p>
            <p className={a.railLead}>{signupCopy.railLead}</p>
          </div>
          <ol className={a.steps} aria-label={signupCopy.stepsLabel}>
            {signupSteps.map((item, index) => {
              const n = index + 1
              const done = n < step || (stepDone && n === step)
              const current = !stepDone && n === step
              const state = done ? a.stepDone : current ? a.stepCurrent : a.stepTodo
              return (
                <li key={item.title} className={`${a.step} ${state}`} aria-current={current ? 'step' : undefined}>
                  <span className={a.stepDot}>{done ? <AuthIcon name="check" small /> : n}</span>
                  <span>
                    <span className={a.stepName}>
                      {item.title}
                      {done && <span className="sr-only"> ({signupCopy.done})</span>}
                      {current && <span className="sr-only"> ({signupCopy.current})</span>}
                    </span>
                    <span className={a.stepDetail}>{item.detail}</span>
                  </span>
                </li>
              )
            })}
          </ol>
          <div className={a.noPay}>
            <AuthIcon name="card" />
            <span className={a.noPayText}>
              <b>{signupCopy.noPayTitle}</b>
              {signupCopy.noPayText}
            </span>
          </div>
        </aside>

        <main className={a.main}>
          <div className={a.topbar}>
            <span className={a.stepCount}>{t('signupCopy.stepOf', { n: step })}</span>
            {showLogin && (
              <span className={a.hint}>
                {signupCopy.already}{' '}
                <Link href="/login" className={shop.link}>
                  {signupCopy.login}
                </Link>
              </span>
            )}
          </div>
          <div className={a.bars} aria-hidden="true">
            {[1, 2, 3, 4].map((n) => (
              <span key={n} className={`${a.bar} ${n <= step ? a.barOn : ''}`} />
            ))}
          </div>
          <div className={a.content}>
            <h1 className={`${a.title} ${a.stepTitle}`}>{title}</h1>
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}

/** Mise en page connexion / mot de passe : formulaire à gauche, panneau vert à droite. */
export function LoginShell({ aside, children }: { aside: ReactNode; children: ReactNode }) {
  const { loginCopy } = useCopy('auth')
  return (
    <div className={authRootClass()}>
      <div className={a.split}>
        <main className={a.formSide}>
          <AuthLogo />
          <div className={a.formBox}>{children}</div>
          <p className={a.hint}>{loginCopy.reserved}</p>
        </main>
        {aside}
      </div>
    </div>
  )
}

/** Retours de Stripe (succès, attente, annulation) : en-tête des formules et encadré centré. */
export function ReturnShell({ children }: { children: ReactNode }) {
  return (
    <div className={authRootClass()}>
      <header className={a.plansHeader}>
        <div className={a.plansHeaderIn}>
          <AuthLogo />
        </div>
      </header>
      <main className={a.plansWrap}>
        <div className={`${shop.panel} ${a.returnBox}`}>{children}</div>
      </main>
    </div>
  )
}
