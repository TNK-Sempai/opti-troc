import type { Metadata } from 'next'
import { pageMetadataForRequest } from '@/lib/seo-request'
import { seoCopy } from '@/lib/copy/seo'
import { LegalDocument } from '@/components/legal/LegalDocument'
import { legalCopy, legalDocs } from '@/lib/copy/legal'
import { contactCopy } from '@/lib/copy/contact'
import { VAT_MENTION } from '@/lib/pricing'

export const generateMetadata = (): Promise<Metadata> => pageMetadataForRequest({
  title: legalCopy.metaTitle(legalDocs.mentions.title),
  description: seoCopy.legal.mentions,
  path: legalDocs.mentions.href,
})

// Texte juridique (textes légaux v2, version du 3 décembre 2026) : mot pour mot, ne pas réécrire.
export default function MentionsPage() {
  return (
    <LegalDocument
      doc="mentions"
      sections={[
        {
          title: 'Éditeur du site',
          children: (
            <ul>
              <li><strong>Nom commercial :</strong> Tanuki Corporation</li>
              <li>
                <strong>Forme :</strong> entreprise individuelle (personne physique), exercée sous le nom commercial
                Tanuki Corporation
              </li>
              <li><strong>{"Numéro d'entreprise (BCE) :"}</strong> 1037.049.170</li>
              <li>
                <strong>Adresse :</strong>{' '}
                {"Av. de l'Indépendance Belge 131 (bte 4.02), 1081 Koekelberg (Région de Bruxelles-Capitale), Belgique"}
              </li>
              <li><strong>E-mail :</strong> contact@opti-troc.com</li>
              <li>
                <strong>Téléphone :</strong> <a href={contactCopy.phone.href}>{contactCopy.phone.value}</a>
              </li>
              <li><strong>TVA :</strong> {VAT_MENTION}</li>
            </ul>
          ),
        },
        {
          title: 'Responsable de la publication',
          children: <p>{"Tanuki Corporation, joignable à l'adresse contact@opti-troc.com."}</p>,
        },
        {
          title: 'Hébergement',
          children: (
            <>
              <p>
                <strong>Site :</strong> Vercel Inc., 340 S Lemon Ave #4133, Walnut, CA 91789, États-Unis.
              </p>
              <p>
                <strong>Base de données :</strong> {"Supabase Inc., serveurs situés dans l'Union européenne (Stockholm, Suède)."}
              </p>
            </>
          ),
        },
        {
          title: 'Propriété intellectuelle',
          children: (
            <p>
              {"Le nom Opti-Troc, le logo, la charte graphique et les textes du site appartiennent à l'éditeur. Toute "}
              {'reproduction sans autorisation écrite est interdite. Les annonces et leurs photos restent la propriété '}
              {"des membres qui les publient, qui accordent à Opti-Troc le droit de les afficher sur la plateforme "}
              pendant la durée de publication.
            </p>
          ),
        },
        {
          title: 'Signaler un contenu',
          children: (
            <p>
              Un contenu illicite ou trompeur se signale depuis la messagerie (bouton Signaler) ou par e-mail à
              {" contact@opti-troc.com, en indiquant l'adresse de la page et le motif."}
            </p>
          ),
        },
      ]}
    />
  )
}
