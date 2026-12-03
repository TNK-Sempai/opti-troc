import type { Metadata } from 'next'
import { NO_INDEX } from '@/lib/seo'

// Parcours de compte (connexion, inscription, dossier, formule, mot de
// passe) : jamais indexé ni suivi (bloc 14). Aucun changement d'affichage.
export const metadata: Metadata = { robots: NO_INDEX }

export default function AuthGroupLayout({ children }: { children: React.ReactNode }) {
  return children
}
