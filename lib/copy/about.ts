/** Textes de la page À propos. Aucun compteur, aucune note de satisfaction. */

export const aboutMeta = {
  title: 'À propos | Opti-Troc',
  description:
    'Opti-Troc, édité par Tanuki Corporation : une marketplace où les opticiens vérifiés revendent leur stock dormant entre eux, sans commission.',
} as const

export const aboutCopy = {
  eyebrow: 'À propos',
  title: 'Chaque opticien a un tiroir de montures qui ne se vendront plus chez lui.',
  lead:
    'Fins de collection, modèles arrêtés, retours fournisseurs impossibles. Opti-Troc existe pour que ce stock trouve le confrère qui en a besoin, sans intermédiaire ni commission.',
  pillars: [
    {
      icon: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM8.5 12l2.5 2.5 4.5-5',
      title: 'Entre professionnels seulement',
      text: 'Chaque compte est vérifié à la main à partir du numéro d’entreprise et d’un justificatif officiel.',
    },
    {
      icon: 'M7 7h11l-3-3M17 17H6l3 3',
      title: 'Vous traitez en direct',
      text: 'Opti-Troc met en relation. Le prix, le paiement et la remise se règlent entre vous.',
    },
    {
      icon: 'M3 12h18M3 8v8M21 8v8',
      title: 'Pensé pour le métier',
      text: 'Calibre, état normalisé, lots et recherches : le vocabulaire d’un opticien, pas d’un site de petites annonces.',
    },
  ],
  team: {
    title: 'Notre mission',
    text: "Opti-Troc est né d'une discussion entre deux anciens collègues, aujourd'hui engagés dans des parcours professionnels différents. En croisant nos expériences terrain et nos compétences technologiques, nous avons voulu créer bien plus qu'un simple espace d'achat-vente. Opti-Troc ambitionne de devenir le site de référence du monde de l'optique : une plateforme communautaire, un annuaire exhaustif et un outil métier pensé par et pour les professionnels.",
    facts: [
      { label: 'Société', value: 'Tanuki Corporation' },
      { label: 'Basée à', value: 'Bruxelles' },
      { label: 'Pays couverts', value: 'FR · BE · NL · LU' },
      { label: 'Commission', value: 'Aucune' },
    ],
  },
  final: {
    title: 'Prêt à faire circuler votre stock ?',
    register: { href: '/register', label: 'Créer un compte pro' },
    contact: { href: '/contact', label: 'Nous écrire' },
  },
} as const
