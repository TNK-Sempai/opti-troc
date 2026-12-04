import type { Metadata } from 'next'
import { pageMetadataForRequest } from '@/lib/seo-request'
import { contactCopy, contactMeta } from '@/lib/copy/contact'
import { ContactForm } from '@/components/pages/ContactForm'
import { ContactFaq } from '@/components/pages/ContactFaq'
import { ICONS, PathIcon } from '@/components/pages/PathIcon'
import s from '@/components/shop/shop.module.css'
import p from '@/components/pages/pages.module.css'

export const generateMetadata = (): Promise<Metadata> => pageMetadataForRequest({
  title: contactMeta.title,
  description: contactMeta.description,
  path: '/contact',
  image: 'contact',
})

export default function ContactPage() {
  const { email, phone, priority } = contactCopy

  return (
    <div className={s.page}>
      <div className={`${p.wrap} ${p.contactWrap}`}>
        <div className={p.half}>
          <section>
            <p className={p.eyebrow}>{contactCopy.eyebrow}</p>
            <h1 className={`${p.h1} ${p.contactTitle}`}>{contactCopy.title}</h1>
            <ContactForm />
          </section>

          <section className={p.aside} aria-label={contactCopy.asideLabel}>
            <div className={`${s.panel} ${p.infoCard}`}>
              <span className={p.iconTile}>
                <PathIcon d={ICONS.mail} />
              </span>
              <span>
                <span className={s.hint}>{email.label}</span>
                <a href={`mailto:${email.value}`} className={p.infoValue}>
                  {email.value}
                </a>
              </span>
            </div>
            <div className={`${s.panel} ${p.infoCard}`}>
              <span className={p.iconTile}>
                <PathIcon d={ICONS.phone} />
              </span>
              <span>
                <span className={s.hint}>{phone.label}</span>
                <a href={phone.href} className={p.infoValue}>
                  {phone.value}
                </a>
              </span>
            </div>
            <p className={p.priority}>
              <b>{priority.title}</b>
              <span>{priority.text}</span>
            </p>
            <h2 className={`${p.h3} ${p.faqTitle}`}>{contactCopy.faqTitle}</h2>
            <ContactFaq />
          </section>
        </div>
      </div>
    </div>
  )
}
