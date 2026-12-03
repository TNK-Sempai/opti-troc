/** Interlocuteur : seulement ce que la messagerie affiche (pas de téléphone ni d'e-mail). */
export interface ConversationMember {
  id: string
  company_name: string | null
  first_name: string | null
  last_name: string | null
  city: string | null
  country: string | null
  /** Compte validé par l'équipe. */
  verified: boolean
}

/** Annonce concernée, déjà mise en forme comme une carte de /shop. */
export interface ConversationListing {
  id: string
  status: string
  soldAt: string | null
  title: string
  /** Calibre d'une monture, ou pièces et références d'un lot. */
  spec: string | null
  price: number | null
  photoUrl: string | null
}

export interface ConversationData {
  id: string
  subject: string | null
  listing_id: string | null
  last_message_at: string | null
  created_at: string | null
  listing: ConversationListing | null
  /** Conversation née d'une recherche (start-wanted) : titre de la recherche. */
  wantedTitle: string | null
  /** seller : je suis le vendeur de l'annonce (ou je réponds à une recherche). */
  role: 'seller' | 'buyer' | null
  otherParticipant: ConversationMember | null
  lastMessage: {
    id: string
    content: string
    created_at: string
    sender_id: string
  } | null
  unreadCount: number
}

export interface MessageData {
  id: string
  conversation_id: string
  sender_id: string
  content: string
  created_at: string
}
