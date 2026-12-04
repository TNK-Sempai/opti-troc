import { Link } from '@/i18n/navigation'
import { logout } from '@/app/[locale]/(auth)/login/actions'
import { AuthLogo, authRootClass } from '@/components/auth/AuthParts'
import { useCopy } from '@/i18n/use-copy'
import { CONTACT_EMAIL } from '@/lib/site'
import shop from '@/components/shop/shop.module.css'
import e from './espace.module.css'
import { EspaceIcon, type EspaceIconName } from './EspaceParts'

interface AccountStatusProps {
  icon: EspaceIconName
  /** Compte refusé ou suspendu : textes espace.accountStatusCopy.<status>. */
  status: 'rejected' | 'suspended'
}

/** Compte refusé ou suspendu : mise en page de design-ref/espace/Statuts.dc.html. */
export function AccountStatus({ icon, status }: AccountStatusProps) {
  const { accountStatusCopy } = useCopy('espace')
  const copy = accountStatusCopy[status]
  return (
    <div className={authRootClass()}>
      <header className={e.statusHeader}>
        <div className={e.statusHeaderIn}>
          <span className={e.statusLogo}>
            <AuthLogo />
          </span>
          <form action={logout}>
            <button type="submit" className={e.logoutBtn}>
              {accountStatusCopy.logout}
            </button>
          </form>
        </div>
      </header>
      <main className={e.statusMain}>
        <div className={e.statusBox}>
          <span className={e.statusIcon}>
            <EspaceIcon name={icon} />
          </span>
          <h1 className={`${e.h1} ${e.statusTitle}`}>{copy.title}</h1>
          <p className={e.statusText}>{copy.lead}</p>
          <p className={e.statusText}>{copy.text}</p>
          <div className={`${shop.panel} ${e.statusInfo}`}>
            <EspaceIcon name="mail" />
            <span>
              <b>{copy.infoTitle}</b>
              {copy.infoText}{' '}
              {copy.contactLine}{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className={e.inlineLink}>
                {CONTACT_EMAIL}
              </a>
            </span>
          </div>
          <div className={e.statusActions}>
            <Link href={accountStatusCopy.contact.href} className={`${shop.btn} ${shop.btnGold} ${shop.btnLg}`}>
              {accountStatusCopy.contact.label}
            </Link>
            <form action={logout}>
              <button type="submit" className={`${shop.btn} ${shop.btnLine} ${shop.btnLg}`}>
                {accountStatusCopy.logout}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  )
}
