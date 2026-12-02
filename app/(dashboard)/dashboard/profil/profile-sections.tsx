'use client'

import { useState, type ComponentProps, type ReactNode } from 'react'
import { EspaceIcon, type EspaceIconName } from '@/components/espace/EspaceParts'
import { profileCopy } from '@/lib/copy/espace'
import e from '@/components/espace/espace.module.css'
import { ProfileForm, type ProfileFormSection } from './profile-form'
import { SecuritySection } from './security-section'

export type ProfileSection = ProfileFormSection | 'abonnement' | 'securite'

const SECTIONS: { id: ProfileSection; icon: EspaceIconName }[] = [
  { id: 'entreprise', icon: 'building' },
  { id: 'boutique', icon: 'shop' },
  { id: 'abonnement', icon: 'card' },
  { id: 'securite', icon: 'lock' },
]

interface ProfileSectionsProps {
  initial: ProfileSection
  form: Omit<ComponentProps<typeof ProfileForm>, 'section' | 'onShowSection'>
  /** Absent pour un admin (pas de facturation). */
  subscription: ReactNode | null
}

/**
 * Menu des sections et contenu. Le formulaire reste monté entre Entreprise
 * et Boutique (un seul enregistrement, comme avant) : rien n'est perdu en
 * changeant de section.
 */
export function ProfileSections({ initial, form, subscription }: ProfileSectionsProps) {
  const sections = SECTIONS.filter((s) => s.id !== 'abonnement' || subscription)
  const [section, setSection] = useState<ProfileSection>(
    sections.some((s) => s.id === initial) ? initial : 'entreprise'
  )

  function show(id: ProfileSection) {
    setSection(id)
    window.history.replaceState(null, '', `?section=${id}`)
  }

  const formSection = section === 'entreprise' || section === 'boutique' ? section : null

  return (
    <div className={e.navMain}>
      <nav className={e.subnav} aria-label={profileCopy.navLabel}>
        {sections.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`${e.subnavBtn} ${section === s.id ? e.subnavOn : ''}`}
            aria-current={section === s.id ? 'true' : undefined}
            onClick={() => show(s.id)}
          >
            <EspaceIcon name={s.icon} small />
            {profileCopy.sections[s.id]}
          </button>
        ))}
      </nav>
      <div className={e.content}>
        <ProfileForm {...form} section={formSection} onShowSection={show} />
        {section === 'abonnement' && subscription}
        {section === 'securite' && <SecuritySection />}
      </div>
    </div>
  )
}
