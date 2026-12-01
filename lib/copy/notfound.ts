/** Textes de la page 404 (toutes les pages introuvables, annonces comprises). */

export const notFoundMeta = {
  title: 'Page introuvable | Opti-Troc',
} as const

export const notFoundCopy = {
  chartLabel: 'Échelle de lecture d’opticien affichant : 404, page introuvable',
  chartCaption: 'ÉCHELLE DE LECTURE · 5 M',
  /** Lignes du tableau, de la plus grande à la plus petite, avec l'acuité. */
  lines: [
    { text: '4 0 4', acuity: '1/10', tone: 'pine' },
    { text: 'P A G E', acuity: '2/10', tone: 'ink' },
    { text: 'INTROUVABLE', acuity: '4/10', tone: 'ink' },
    { text: 'ELLE A PEUT-ÊTRE', acuity: '6/10', tone: 'ink' },
    { text: 'TROUVÉ PRENEUR', acuity: '8/10', tone: 'ink' },
    { text: 'CHEZ UN CONFRÈRE', acuity: '10/10', tone: 'ink2' },
    { text: 'si vous lisez ceci, vos yeux vont très bien', acuity: '12/10', tone: 'ink3' },
  ],
  logoAlt: 'Le tanuki d’Opti-Troc, lunettes sur le nez',
  eyebrow: 'Erreur 404',
  title: 'Même avec ses lunettes, notre tanuki ne trouve pas cette page.',
  text: 'Le lien est peut-être erroné, ou l’annonce a déjà trouvé preneur chez un confrère. Le reste du stock, lui, vous attend.',
  shop: { href: '/shop', label: 'Retour aux annonces' },
  home: { href: '/', label: 'Accueil' },
  search: {
    label: 'Rechercher une monture',
    placeholder: 'Ou cherchez directement une marque, un modèle',
  },
  latestTitle: 'En attendant, les derniers arrivages',
  latestAll: { href: '/shop', label: 'Toutes les annonces' },
} as const
