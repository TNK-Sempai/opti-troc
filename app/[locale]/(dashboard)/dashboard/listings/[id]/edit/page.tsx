import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { vendreCopy } from '@/lib/copy/vendre'
import { notFound } from 'next/navigation'
import { localeRedirect } from '@/i18n/server'
import EditUnitListingForm from './edit-unit-form'
import EditLotListingForm from './edit-lot-form'
import { ItemListingForm } from '@/components/vendre/ItemListingForm'
import { formatExpiry, isItemCategory } from '@/lib/product-categories'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: `${vendreCopy.editTitle}`,
}

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return localeRedirect('/login')

  // Récupérer le listing
  const { data: listing } = await supabase
    .from('listings')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (!listing) notFound()

  // Ville du vendeur, pour l'aperçu de la carte.
  const { data: profile } = await supabaseAdmin.from('user_profiles').select('city').eq('id', user.id).single()
  const sellerCity = profile?.city ?? null

  // Récupérer les photos
  const { data: photos } = await supabase
    .from('listing_photos')
    .select('*')
    .eq('listing_id', id)
    .order('display_order')

  // Produit (bloc 13) : formulaire produit, catégorie figée.
  if (listing.listing_type === 'item') {
    const { data: item } = await supabase.from('item_listings').select('*').eq('listing_id', id).single()
    if (!item || !isItemCategory(item.category)) notFound()
    return (
      <ItemListingForm
        category={item.category}
        sellerCity={sellerCity}
        listing={{ id: listing.id, status: listing.status }}
        existingPhotos={(photos || []).map((ph) => ({ id: ph.id, photo_url: ph.photo_url }))}
        initial={{
          itemType: item.item_type,
          title: item.title ?? '',
          brand: item.brand ?? '',
          model: item.model ?? '',
          reference: item.reference ?? '',
          year: item.year ? String(item.year) : '',
          color: item.color ?? '',
          capacity: item.capacity ?? '',
          dimensions: item.dimensions ?? '',
          compatibility: item.compatibility ?? '',
          condition: item.condition,
          expiry: formatExpiry(item.expiry_date) ?? '',
          lastService: item.last_service ?? '',
          quantity: item.quantity,
          price: Number(item.price),
          description: item.description ?? '',
          allowHandDelivery: !!item.allow_hand_delivery,
          allowShipping: !!listing.allow_shipping,
        }}
      />
    )
  }

  // Récupérer les détails selon le type
  if (listing.listing_type === 'unit') {
    const { data: details } = await supabase
      .from('unit_listings')
      .select('*')
      .eq('listing_id', id)
      .single()

    if (!details) notFound()

    return <EditUnitListingForm listing={listing} details={details} photos={photos || []} sellerCity={sellerCity} />
  } else {
    const { data: details } = await supabase
      .from('lot_listings')
      .select('*')
      .eq('listing_id', id)
      .single()

    const { data: items } = await supabase
      .from('lot_items')
      .select('*')
      .eq('lot_id', id)
      .order('display_order')

    if (!details) notFound()

    return <EditLotListingForm listing={listing} details={details} items={items || []} photos={photos || []} sellerCity={sellerCity} />
  }
}