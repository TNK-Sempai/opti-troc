'use client'

import { useState, type FormEvent } from 'react'
import { submitContactMessage } from '@/app/actions/contact'
import { event as gtagEvent } from '@/lib/gtag'
import { contactCopy } from '@/lib/copy/contact'
import s from '@/components/shop/shop.module.css'
import p from './pages.module.css'

/**
 * Formulaire de contact. Logique inchangée : mêmes champs (name, email,
 * company, subject, message), même action serveur, mêmes messages, même
 * événement de mesure. Seule la mise en page change ; le sujet se choisit
 * parmi des pastilles (boutons radio).
 */
export function ContactForm() {
  const { form } = contactCopy
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<{ success: boolean; message: string } | null>(null)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsSubmitting(true)
    setSubmitStatus(null)

    const formElement = e.currentTarget
    const formData = new FormData(formElement)
    const result = await submitContactMessage(formData)

    setIsSubmitting(false)

    if (result.success) {
      setSubmitStatus({ success: true, message: form.success })
      formElement.reset()
      gtagEvent({
        action: 'contact_click',
        category: 'contact_form',
        label: formData.get('subject')?.toString() || form.noSubject,
      })
    } else {
      setSubmitStatus({ success: false, message: result.error || form.errorFallback })
    }
  }

  return (
    <form onSubmit={handleSubmit} className={`${s.panel} ${p.form}`} aria-label={form.label}>
      {submitStatus && (
        <p className={`${p.status} ${submitStatus.success ? p.statusOk : p.statusError}`} role="status">
          {submitStatus.message}
        </p>
      )}

      <div className={p.formRow}>
        <label className={p.field}>
          <span className={p.fieldLabel}>{form.name}</span>
          <input className={`${s.input} ${p.formInput}`} name="name" autoComplete="name" required disabled={isSubmitting} />
        </label>
        <label className={p.field}>
          <span className={p.fieldLabel}>{form.email}</span>
          <input
            className={`${s.input} ${p.formInput}`}
            name="email"
            type="email"
            autoComplete="email"
            required
            disabled={isSubmitting}
          />
        </label>
      </div>

      <label className={p.field}>
        <span className={p.fieldLabel}>{form.company}</span>
        <input className={`${s.input} ${p.formInput}`} name="company" autoComplete="organization" disabled={isSubmitting} />
      </label>

      <fieldset className={p.field}>
        <legend className={p.fieldLabel}>{form.subject}</legend>
        <div className={p.subjects}>
          {form.subjects.map((subject, index) => (
            <label key={subject}>
              <input
                type="radio"
                name="subject"
                value={subject}
                defaultChecked={index === 0}
                required
                disabled={isSubmitting}
              />
              <span className={s.chip}>{subject}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className={p.field}>
        <span className={p.fieldLabel}>{form.message}</span>
        <textarea className={`${s.input} ${p.textarea}`} name="message" required disabled={isSubmitting} />
      </label>

      <button type="submit" className={`${s.btn} ${s.btnGold} ${s.btnLg} ${p.submit}`} disabled={isSubmitting}>
        {isSubmitting ? form.sending : form.submit}
      </button>
    </form>
  )
}
