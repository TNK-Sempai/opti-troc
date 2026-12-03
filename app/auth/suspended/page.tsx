import type { Metadata } from 'next'
import { NO_INDEX } from '@/lib/seo'
import { accountStatusCopy } from '@/lib/copy/espace'
import { AccountStatus } from '@/components/espace/AccountStatus'

export const metadata: Metadata = {
  title: `${accountStatusCopy.suspended.metaTitle}`,
  robots: NO_INDEX,
}

export default function SuspendedPage() {
  return <AccountStatus icon="pause" copy={accountStatusCopy.suspended} />
}
