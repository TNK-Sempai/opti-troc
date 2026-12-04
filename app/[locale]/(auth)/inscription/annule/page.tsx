import type { Metadata } from 'next'
import { Link } from '@/i18n/navigation'
import { authCommon, checkoutReturnCopy } from '@/lib/copy/auth'
import { AuthIcon, ReturnShell } from '@/components/auth/AuthParts'
import shop from '@/components/shop/shop.module.css'
import a from '@/components/auth/auth.module.css'

const c = checkoutReturnCopy.cancelled

export const metadata: Metadata = {
  title: c.title,
}

export default function InscriptionAnnulePage() {
  return (
    <ReturnShell>
      <span className={`${a.returnIcon} ${a.returnIconMuted}`}>
        <AuthIcon name="close" />
      </span>
      <h1 className={a.title}>{c.title}</h1>
      <p className={`${a.lead} ${a.leadFlush}`}>{c.text}</p>
      <p className={`${shop.panel} ${a.messageItem}`}>
        <span>
          <span>{c.note}</span>
        </span>
      </p>
      <div className={a.returnActions}>
        <Link href="/inscription/plans" className={`${shop.btn} ${shop.btnGold} ${shop.btnLg} ${shop.btnBlock}`}>
          <AuthIcon name="card" />
          {c.cta}
        </Link>
        <Link href="/" className={`${shop.link} ${a.smallLink} ${a.center}`}>
          {authCommon.toHome}
        </Link>
      </div>
    </ReturnShell>
  )
}
