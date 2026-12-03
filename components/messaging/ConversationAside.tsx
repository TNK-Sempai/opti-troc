'use client'

import { LISTING_STATUS_ACTIONS, availableStatusActions, statusActionMessages } from '@/lib/copy/listing-statuses'
import { messagerieCopy } from '@/lib/copy/messagerie'
import { useStatusAction } from '@/components/espace/useStatusAction'
import shop from '@/components/shop/shop.module.css'
import m from './messaging.module.css'
import { Avatar, MIcon, memberName, memberPlace } from './MessagingParts'
import type { ConversationData, ConversationListing } from './types'

const c = messagerieCopy.aside

/** Actions de statut du bloc 8, réservées au vendeur de l'annonce. */
function SellerStatusActions({ listing, onChanged }: { listing: ConversationListing; onChanged: () => void }) {
  const { run, pending, error } = useStatusAction(listing.id, onChanged)
  const actions = availableStatusActions(listing.status, listing.soldAt)
  if (actions.length === 0) return null
  return (
    <div className={m.asideSection}>
      <h3 className={m.eyebrow}>{c.listing}</h3>
      <div className={m.asideBody} role="group" aria-label={statusActionMessages.menuLabel}>
        {actions.map((action) => (
          <button
            key={action}
            type="button"
            className={`${shop.btn} ${shop.btnSm} ${shop.btnBlock} ${action === 'sell' ? shop.btnGold : shop.btnLine}`}
            onClick={() => run(action)}
            disabled={pending}
            aria-busy={pending}
          >
            {LISTING_STATUS_ACTIONS[action].label}
          </button>
        ))}
      </div>
      {error && (
        <p className={m.asideError} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/** Interlocuteur, puis actions de l'annonce pour le vendeur. */
export function ConversationInfo({
  conversation,
  onListingChanged,
}: {
  conversation: ConversationData
  onListingChanged: () => void
}) {
  const member = conversation.otherParticipant
  const place = memberPlace(member)
  return (
    <>
      <h3 className={m.eyebrow}>{c.who}</h3>
      <div className={m.person}>
        <Avatar member={member} size="l" />
        <span>
          <b>{memberName(member)}</b>
          {place && <span className={shop.hint}>{place}</span>}
        </span>
      </div>
      {member?.verified && (
        <div className={m.facts}>
          <span className={m.verified}>
            <MIcon name="shieldCheck" small />
            {c.verified}
          </span>
        </div>
      )}
      {conversation.role === 'seller' && conversation.listing && (
        <SellerStatusActions key={conversation.listing.id} listing={conversation.listing} onChanged={onListingChanged} />
      )}
    </>
  )
}

export function ConversationAside({
  conversation,
  onListingChanged,
  onReport,
}: {
  conversation: ConversationData
  onListingChanged: () => void
  onReport: () => void
}) {
  return (
    <aside className={m.aside} aria-label={c.label}>
      <ConversationInfo conversation={conversation} onListingChanged={onListingChanged} />
      <button type="button" className={m.reportLink} onClick={onReport}>
        {c.report}
      </button>
    </aside>
  )
}
