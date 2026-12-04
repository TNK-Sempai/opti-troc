import type fr from '@/messages/fr.json'

/**
 * Forme des messages : celle de messages/fr.json (langue de référence).
 * nl.json et en.json ont exactement les mêmes clés (contrôle :
 * scripts/i18n-check-keys.mjs, lancé par npm run lint).
 */
export type Messages = typeof fr

/** Espaces de noms (un par ancien fichier de lib/copy, plus validation et errors). */
export type Namespace = keyof Messages

/** Espaces de noms toujours envoyés au navigateur (en-tête, pied de page, bandeau, sélecteur). */
export const BASE_CLIENT_NAMESPACES = ['locale', 'common', 'cookies'] as const satisfies readonly Namespace[]
