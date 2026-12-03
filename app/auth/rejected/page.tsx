import type { Metadata } from 'next'
import { NO_INDEX } from '@/lib/seo'
import { accountStatusCopy } from '@/lib/copy/espace'
import { AccountStatus } from '@/components/espace/AccountStatus'

// Le motif du refus n'est pas enregistré en base (il part seulement dans
// l'e-mail envoyé par l'admin) : le texte existant reste affiché.
export const metadata: Metadata = {
  title: `${accountStatusCopy.rejected.metaTitle}`,
  robots: NO_INDEX,
}

export default function RejectedPage() {
  return <AccountStatus icon="close" copy={accountStatusCopy.rejected} />
}
