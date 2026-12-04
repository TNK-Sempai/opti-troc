'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from '@/i18n/navigation'
import { createClient } from '@/lib/supabase/client'
import { wantedDashboardCopy } from '@/lib/copy/wanted'
import { WantedFields, type WantedDefaults } from './WantedFields'
import { readWantedForm } from './wanted-fields'
import s from '@/components/shop/shop.module.css'
import p from '@/components/pages/pages.module.css'
import w from './wanted.module.css'
import { track } from '@/lib/analytics'

/** Création d'une recherche : même logique qu'avant (insertion côté client, statut active), calibre en plus. */
export function WantedCreateForm({ defaults }: { defaults?: WantedDefaults } = {}) {
  const router = useRouter()
  const f = wantedDashboardCopy.form
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const form = e.currentTarget
    const parsed = readWantedForm(new FormData(form))
    if (!parsed.ok) {
      setError(parsed.error)
      setLoading(false)
      return
    }

    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setError(f.notLogged)
      setLoading(false)
      return
    }

    const { error: insertError } = await supabase.from('wanted_items').insert({
      user_id: user.id,
      ...parsed.values,
      status: 'active',
    })

    if (insertError) {
      setError(insertError.message)
      setLoading(false)
      return
    }

    track('publish_search', { category: String(parsed.values.category ?? 'monture') })
    form.reset()
    setLoading(false)
    router.refresh()
  }

  return (
    <form id="nouvelle" onSubmit={handleSubmit} className={`${s.panel} ${w.form}`} aria-labelledby="nouvelle-titre">
      <div>
        <span className={p.eyebrow}>{f.eyebrow}</span>
        <h2 id="nouvelle-titre" className={`${p.h3} ${w.formTitle}`}>
          {f.title}
        </h2>
      </div>
      <WantedFields idPrefix="new" defaults={defaults} />
      {error && (
        <p className={w.error} role="alert">
          {error}
        </p>
      )}
      <button type="submit" className={`${s.btn} ${s.btnGold} ${s.btnBlock}`} disabled={loading}>
        {loading ? f.submitting : f.submit}
      </button>
    </form>
  )
}
