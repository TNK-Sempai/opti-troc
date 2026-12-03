/** Bandeau cookies (bloc 15) : deux catégories en plus des cookies nécessaires. */
export const cookieBannerCopy = {
  label: 'Préférences cookies',
  title: 'Cookies',
  text: 'Nous utilisons des cookies pour mesurer l’audience du site et l’efficacité de nos publicités, seulement avec votre accord. Les cookies nécessaires au fonctionnement du site restent actifs.',
  policy: 'Politique des cookies',
  policyHref: '/legal/cookies',
  acceptAll: 'Tout accepter',
  refuseAll: 'Tout refuser',
  customize: 'Personnaliser',
  save: 'Enregistrer mes choix',
  alwaysOn: 'Toujours actifs',
  categories: {
    necessary: {
      title: 'Nécessaires',
      text: 'Connexion, sécurité et mémorisation de vos choix. Le site ne fonctionne pas sans eux.',
    },
    analytics: {
      title: 'Mesure d’audience',
      text: 'Comprendre comment le site est utilisé (pages vues, inscriptions) avec Google Analytics.',
    },
    ads: {
      title: 'Publicité',
      text: 'Mesurer les inscriptions venues de nos publicités (Google, Meta).',
    },
  },
} as const
