import { Suspense } from 'react'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { localeRedirect } from '@/i18n/server'
import { MessagingLayout } from '@/components/messaging/MessagingLayout'
import { messagerieCopy } from '@/lib/copy/messagerie'
import shop from '@/components/shop/shop.module.css'
import m from '@/components/messaging/messaging.module.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: messagerieCopy.metaTitle,
}

function MessagingFallback() {
  return (
    <div className={`${shop.page} ${m.root}`} aria-busy="true">
      <p className={m.threadState}>{messagerieCopy.list.loading}</p>
    </div>
  )
}

export default async function MessagesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return localeRedirect('/login')
  }

  return (
    <Suspense fallback={<MessagingFallback />}>
      <MessagingLayout currentUserId={user.id} />
    </Suspense>
  )
}
