import type { Metadata } from 'next'
import { NO_INDEX } from '@/lib/seo'
import { getCopy } from '@/i18n/server'
import { AccountStatus } from '@/components/espace/AccountStatus'

// Le motif du refus n'est pas enregistré en base (il part seulement dans
// l'e-mail envoyé par l'admin) : le texte existant reste affiché.
export async function generateMetadata(): Promise<Metadata> {
  const { accountStatusCopy } = await getCopy('espace')
  return { title: accountStatusCopy.rejected.metaTitle, robots: NO_INDEX }
}

export default function RejectedPage() {
  return <AccountStatus icon="close" status="rejected" />
}
