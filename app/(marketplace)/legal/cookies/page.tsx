import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { seoCopy } from '@/lib/copy/seo'
import { LegalDocument } from '@/components/legal/LegalDocument'
import { legalCopy, legalDocs } from '@/lib/copy/legal'

export const metadata: Metadata = pageMetadata({
  title: legalCopy.metaTitle(legalDocs.cookies.title),
  description: seoCopy.legal.cookies,
  path: legalDocs.cookies.href,
})

// Texte juridique : mot pour mot, ne pas réécrire.
export default function CookiesPage() {
  return (
    <LegalDocument
      doc="cookies"
      sections={[
        {
          title: "Qu'est-ce qu'un cookie ?",
          children: (
            <p>
              Un cookie est un petit fichier texte déposé sur votre terminal lors de la visite d'un site web.
            </p>
          ),
        },
        {
          title: 'Types de cookies utilisés',
          children: (
            <>
              <h3>Cookies essentiels</h3>
              <p>Nécessaires au fonctionnement du site (authentification, sécurité)</p>
              <h3>Cookies analytiques</h3>
              <p>Permettent d'analyser l'utilisation du site pour l'améliorer</p>
              <h3>Cookies fonctionnels</h3>
              <p>Mémorisent vos préférences (langue, filtres, etc.)</p>
            </>
          ),
        },
        {
          title: 'Gestion des cookies',
          children: (
            <>
              <p>Vous pouvez gérer vos préférences de cookies via :</p>
              <ul>
                <li>Les paramètres de votre navigateur</li>
                <li>Notre bandeau de gestion des cookies</li>
              </ul>
            </>
          ),
        },
      ]}
    />
  )
}
