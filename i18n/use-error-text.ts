/**
 * Traduction des codes d'erreur dans un composant (client ou serveur
 * synchrone). Voir i18n/error-text.ts.
 *
 *   const errorText = useErrorText()
 *   <AlertBox>{errorText(error)}</AlertBox>
 */
import { useMessages, useTranslations } from 'next-intl'
import { resolveErrorText } from './error-text'

export function useErrorText(): (value: string | null | undefined) => string {
  const messages = useMessages() as Record<string, unknown>
  const t = useTranslations() as unknown as (key: string, values?: Record<string, string | number>) => string
  return (value) => resolveErrorText(messages, t, value)
}
