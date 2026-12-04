/**
 * Libellés traduits des valeurs enregistrées en base (catégories, types et
 * états de produit, statuts d'annonce), lus dans messages/<langue>.json.
 *
 * Mêmes résultats que les fonctions françaises de lib/product-categories.ts
 * et lib/copy/listing-statuses.ts (qui restent pour la validation et pour
 * les parties pas encore extraites), mais dans la langue de la page :
 *   serveur asynchrone : const L = await getLabels()
 *   composant          : const L = useLabels()
 */
import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { useCopy } from '@/i18n/use-copy'
import { getCopy } from '@/i18n/server'
import { makeLabels, type Labels, type Translate } from './labels-core'

export type { Labels } from './labels-core'

/** Libellés dans la langue de la requête (serveur asynchrone : pages, données). */
export async function getLabels(): Promise<Labels> {
  const [pc, ls, t] = await Promise.all([
    getCopy('product-categories'),
    getCopy('listing-statuses'),
    getTranslations('product-categories'),
  ])
  return makeLabels(pc, ls, t as unknown as Translate)
}

/** Libellés dans la langue de la page (composants serveur synchrones et client). */
export function useLabels(): Labels {
  const pc = useCopy('product-categories')
  const ls = useCopy('listing-statuses')
  const t = useTranslations('product-categories')
  return makeLabels(pc, ls, t as unknown as Translate)
}
