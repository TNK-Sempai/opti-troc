import type { Metadata } from 'next'
import { NO_INDEX } from '@/lib/seo'
import { ClientMessages } from '@/components/i18n/ClientMessages'

// Parcours de compte (connexion, inscription, dossier, formule, mot de
// passe) : jamais indexé ni suivi (bloc 14). Aucun changement d'affichage.
export const metadata: Metadata = { robots: NO_INDEX }

// Formulaires client du parcours : leurs textes, les messages de validation
// et les codes d'erreur des actions (i18n/error-text.ts).
export default function AuthGroupLayout({ children }: { children: React.ReactNode }) {
  return <ClientMessages namespaces={['auth', 'validation', 'errors']}>{children}</ClientMessages>
}
