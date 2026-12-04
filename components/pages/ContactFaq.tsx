'use client'

import { useId, useState } from 'react'
import { useCopy } from '@/i18n/use-copy'
import { ICONS, PathIcon } from './PathIcon'
import s from '@/components/shop/shop.module.css'
import p from './pages.module.css'

/** Questions fréquentes en accordéon : une réponse ouverte à la fois, la première par défaut. */
export function ContactFaq() {
  const { contactCopy } = useCopy('contact')
  const [open, setOpen] = useState(0)
  const baseId = useId()

  return (
    <ul className={p.faqList}>
      {contactCopy.faq.map((item, index) => {
        const isOpen = index === open
        const answerId = `${baseId}-faq-${index}`
        return (
          <li key={item.q} className={`${s.panel} ${p.faqItem}`}>
            <button
              type="button"
              className={p.faqButton}
              aria-expanded={isOpen}
              aria-controls={answerId}
              onClick={() => setOpen(isOpen ? -1 : index)}
            >
              {item.q}
              <PathIcon d={ICONS.chevronDown} />
            </button>
            <p id={answerId} className={p.faqAnswer} hidden={!isOpen}>
              {item.a}
            </p>
          </li>
        )
      })}
    </ul>
  )
}
