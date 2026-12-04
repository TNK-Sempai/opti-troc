import { useTranslations } from 'next-intl'
import type { Messages, Namespace } from './messages'

/**
 * Textes d'un espace de noms, tels quels (composants client, et composants
 * serveur synchrones : useTranslations de next-intl marche des deux côtés).
 *
 *   const { loginCopy } = useCopy('auth')
 *
 * Même forme que l'ancien objet de lib/copy : les textes simples sont lus
 * directement. Les phrases avec un nombre, un prix ou une date sont des
 * messages ICU, à formater avec useTranslations : t('auth.signupCopy.stepOf', { step, total }).
 * L'espace de noms doit être envoyé au navigateur (ClientMessages).
 */
export function useCopy<N extends Namespace>(namespace: N): Messages[N] {
  const t = useTranslations()
  // t.raw typé n'accepte que les clés de messages ; ici, un espace de noms entier.
  return (t.raw as (key: string) => unknown)(namespace) as Messages[N]
}
