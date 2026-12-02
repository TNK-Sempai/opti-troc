import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { NextRequest, NextResponse, after } from 'next/server'
import { logError } from '@/lib/logger'
import { notifyNewMessage } from '@/lib/messaging/notify'
import { ONLINE_STATUS, RESERVED_STATUS } from '@/lib/copy/listing-statuses'
import { listingCopy } from '@/lib/copy/listing'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const admin = supabaseAdmin
    const { listingId, message } = await request.json()

    if (!listingId) {
      return NextResponse.json({ error: 'Listing ID required' }, { status: 400 })
    }

    if (!message || !message.trim()) {
      return NextResponse.json({ error: 'Message required' }, { status: 400 })
    }

    // Récupérer le listing pour obtenir le vendeur
    const { data: listing, error: listingError } = await admin
      .from('listings')
      .select('user_id, status, listing_type, unit_listings(brand, model), lot_listings(description)')
      .eq('id', listingId)
      .single()

    if (listingError || !listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 })
    }

    // Seule une annonce en ligne peut être contactée : réservée, vendue, en
    // pause ou modérée, le vendeur ne reçoit plus de nouveau message.
    if (listing.status !== ONLINE_STATUS) {
      const message =
        listing.status === RESERVED_STATUS
          ? listingCopy.contactRefused.reserved
          : listingCopy.contactRefused.unavailable
      return NextResponse.json({ error: message }, { status: 409 })
    }

    if (listing.user_id === user.id) {
      return NextResponse.json({ error: 'Cannot contact yourself' }, { status: 400 })
    }

    const recipientId = listing.user_id

    // Vérifier si une conversation existe déjà pour ce listing entre ces 2 utilisateurs
    const { data: existingConvs } = await admin
      .from('conversations')
      .select('id')
      .eq('listing_id', listingId)

    let existingConvId = null
    if (existingConvs && existingConvs.length > 0) {
      const participantResults = await Promise.all(
        existingConvs.map(conv =>
          admin
            .from('conversation_participants')
            .select('user_id')
            .eq('conversation_id', conv.id)
            .then(({ data }) => ({ convId: conv.id, parts: data || [] }))
        )
      )

      for (const { convId, parts } of participantResults) {
        const participantIds = parts.map(p => p.user_id)
        if (participantIds.includes(user.id) && participantIds.includes(recipientId)) {
          existingConvId = convId
          break
        }
      }
    }

    // Si une conversation existe, ajouter le message
    if (existingConvId) {
      const { error: msgError } = await admin.from('messages').insert({
        conversation_id: existingConvId,
        sender_id: user.id,
        content: message.trim(),
      })
      if (msgError) throw msgError

      await admin
        .from('conversations')
        .update({ last_message_at: new Date().toISOString() })
        .eq('id', existingConvId)

      after(() =>
        notifyNewMessage({
          conversationId: existingConvId,
          senderId: user.id,
          content: message.trim(),
        })
      )

      return NextResponse.json({ conversationId: existingConvId })
    }

    // Sinon, créer une nouvelle conversation
    const listingInfo = listing.listing_type === 'unit' && listing.unit_listings?.[0]
      ? `${listing.unit_listings[0].brand} ${listing.unit_listings[0].model}`
      : listing.lot_listings?.[0]?.description?.substring(0, 50)

    const { data: conversation, error: convError } = await admin
      .from('conversations')
      .insert({
        listing_id: listingId,
        subject: `Concernant: ${listingInfo}`,
        last_message_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (convError) throw convError

    // Ajouter les participants
    const { error: partError } = await admin
      .from('conversation_participants')
      .upsert(
        [
          { conversation_id: conversation.id, user_id: user.id },
          { conversation_id: conversation.id, user_id: recipientId },
        ],
        { onConflict: 'conversation_id,user_id', ignoreDuplicates: true }
      )

    if (partError) throw partError

    // Ajouter le premier message
    const { error: msgError } = await admin.from('messages').insert({
      conversation_id: conversation.id,
      sender_id: user.id,
      content: message.trim(),
    })
    if (msgError) throw msgError

    after(() =>
      notifyNewMessage({
        conversationId: conversation.id,
        senderId: user.id,
        content: message.trim(),
      })
    )

    return NextResponse.json({ conversationId: conversation.id })
  } catch (error: any) {
    logError('POST /api/conversations/start', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
