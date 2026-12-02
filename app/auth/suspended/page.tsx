import type { Metadata } from 'next'
import { accountStatusCopy } from '@/lib/copy/espace'
import { AccountStatus } from '@/components/espace/AccountStatus'

export const metadata: Metadata = {
  title: `${accountStatusCopy.suspended.metaTitle} | Opti-Troc`,
  robots: { index: false },
}

export default function SuspendedPage() {
  return <AccountStatus icon="pause" copy={accountStatusCopy.suspended} />
}
