import type { Metadata } from 'next'
import { NO_INDEX } from '@/lib/seo'
import { getCopy } from '@/i18n/server'
import { AccountStatus } from '@/components/espace/AccountStatus'

export async function generateMetadata(): Promise<Metadata> {
  const { accountStatusCopy } = await getCopy('espace')
  return { title: accountStatusCopy.suspended.metaTitle, robots: NO_INDEX }
}

export default function SuspendedPage() {
  return <AccountStatus icon="pause" status="suspended" />
}
