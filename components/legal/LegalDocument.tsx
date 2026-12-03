import type { ReactNode } from 'react'
import Link from 'next/link'
import {
  LEGAL_DOC_ORDER,
  legalCopy,
  legalDocs,
  sectionAnchor,
  sectionNumber,
  stripNumbering,
  type LegalDocKey,
} from '@/lib/copy/legal'
import shop from '@/components/shop/shop.module.css'
import l from './legal.module.css'

export interface LegalSection {
  /** Titre existant du texte ; sa numérotation d'origine est remplacée par 01, 02... */
  title: string
  /** Ancre imposée (sinon tirée du titre). */
  id?: string
  /** Texte juridique, mot pour mot. */
  children: ReactNode
}

/**
 * Gabarit des pages légales (bloc 11) : menu des 5 documents, titre, encadré
 * « En résumé » et sections numérotées avec ancres. Aucun texte juridique ici.
 */
export function LegalDocument({
  doc,
  sections,
  updatedAt = null,
}: {
  doc: LegalDocKey
  sections: LegalSection[]
  /** Date réelle portée par le texte ; sans date, la ligne n'est pas affichée. */
  updatedAt?: string | null
}) {
  const current = legalDocs[doc]
  return (
    <div className={`${shop.page} ${l.root}`}>
      <div className={l.wrap}>
        <nav aria-label={legalCopy.navLabel} className={l.nav}>
          <span className={l.navEyebrow}>{legalCopy.eyebrow}</span>
          <ul className={l.navList}>
            {LEGAL_DOC_ORDER.map((key) => {
              const item = legalDocs[key]
              const on = key === doc
              return (
                <li key={key}>
                  <Link href={item.href} className={`${l.navLink} ${on ? l.navOn : ''}`} aria-current={on ? 'page' : undefined}>
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <article className={l.article}>
          {updatedAt && <span className={shop.hint}>{legalCopy.updated(updatedAt)}</span>}
          <h1 className={l.h1}>{current.title}</h1>
          <div className={`${shop.panel} ${l.summary}`}>
            <svg viewBox="0 0 24 24" className={`${shop.icon} ${l.summaryIcon}`} aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v5M12 16h.01" />
            </svg>
            <p>
              {legalCopy.summaryLead}
              {current.summary}
            </p>
          </div>

          {sections.map((section, index) => {
            const id = section.id ?? sectionAnchor(section.title)
            return (
              <section key={id} id={id} className={l.section} aria-labelledby={`${id}-titre`}>
                <h2 id={`${id}-titre`} className={l.h2}>
                  <span className={l.num}>{sectionNumber(index)}</span>
                  {stripNumbering(section.title)}
                </h2>
                <div className={l.body}>{section.children}</div>
              </section>
            )
          })}
        </article>
      </div>
    </div>
  )
}
