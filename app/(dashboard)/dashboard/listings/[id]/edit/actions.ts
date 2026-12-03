'use server'

import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { sendWantedMatchAlerts } from '@/lib/wanted-alerts'
import { createClient } from '@/lib/supabase/server'
import { logError, logInfo } from '@/lib/logger'
import { deliveryCopy } from '@/lib/copy/produits'
import { validateItemInput, type ItemInput } from '@/lib/validations/item'
import { v2 as cloudinary } from 'cloudinary'

// Configuration Cloudinary
cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME!,
  api_key: process.env.CLOUDINARY_API_KEY!,
  api_secret: process.env.CLOUDINARY_API_SECRET!,
})

export async function updateUnitListing(data: {
  listingId: string
  brand: string
  model: string
  reference: string
  gender: string
  category: string
  state: string
  colorFrame?: string
  colorLens?: string
  material?: string
  sizeLens?: string
  sizeBridge?: string
  sizeTemple?: string
  price: number
  allowHandDelivery: boolean
  /** Envoi possible par transporteur (bloc 13). */
  allowShipping?: boolean
  description: string
  existingPhotoIds: string[]
  newPhotosUrls: { url: string; publicId: string }[]
}) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Non authentifié' }
    }

    // Vérifier que c'est bien son annonce
    const { data: listing } = await supabase
      .from('listings')
      .select('id, status')
      .eq('id', data.listingId)
      .eq('user_id', user.id)
      .single()

    if (!listing) {
      return { success: false, error: 'Annonce non trouvée' }
    }
    // Annonce publiée : remise en main propre ou envoi, au moins l'un des deux.
    if (listing.status !== 'draft' && !data.allowHandDelivery && !data.allowShipping) {
      return { success: false, error: deliveryCopy.required }
    }

    // 1. Mettre à jour unit_listings
    const { error: updateError } = await supabase
      .from('unit_listings')
      .update({
        brand: data.brand,
        model: data.model,
        reference: data.reference || null,
        gender: data.gender,
        category: data.category,
        state: data.state,
        color_frame: data.colorFrame || null,
        color_lens: data.colorLens || null,
        material: data.material || null,
        size_lens: data.sizeLens || null,
        size_bridge: data.sizeBridge || null,
        size_temple: data.sizeTemple || null,
        price: data.price,
        allow_hand_delivery: data.allowHandDelivery,
        description: data.description,
        updated_at: new Date().toISOString(),
      })
      .eq('listing_id', data.listingId)

    if (updateError) throw updateError

    // 2. Gérer les photos
    // Supprimer les photos qui ont été retirées
    const { data: allPhotos } = await supabase
      .from('listing_photos')
      .select('id, cloudinary_public_id')
      .eq('listing_id', data.listingId)

    const photosToDelete = allPhotos?.filter(p => !data.existingPhotoIds.includes(p.id)) || []

    if (photosToDelete.length > 0) {
      // Supprimer de la BDD
      const { error: deleteError } = await supabase
        .from('listing_photos')
        .delete()
        .in('id', photosToDelete.map(p => p.id))

      if (deleteError) throw deleteError

      // Supprimer de Cloudinary
      const publicIds = photosToDelete.map(p => p.cloudinary_public_id).filter(Boolean)
      if (publicIds.length > 0) {
        try {
          await cloudinary.api.delete_resources(publicIds)
          logInfo('updateUnitListing', 'Photos supprimées de Cloudinary:', publicIds.length)
        } catch (cloudinaryError) {
          logError('updateUnitListing.cloudinary', cloudinaryError)
          // On ne bloque pas la mise à jour si Cloudinary échoue
        }
      }
    }

    // Ajouter les nouvelles photos
    if (data.newPhotosUrls.length > 0) {
      const currentMaxOrder = Math.max(
        ...data.existingPhotoIds.map((_, i) => i),
        -1
      )

      const photosToInsert = data.newPhotosUrls.map((photo, index) => ({
        listing_id: data.listingId,
        photo_url: photo.url,
        cloudinary_public_id: photo.publicId,
        is_primary: data.existingPhotoIds.length === 0 && index === 0,
        display_order: currentMaxOrder + index + 1,
      }))

      const { error: photosError } = await supabase
        .from('listing_photos')
        .insert(photosToInsert)

      if (photosError) throw photosError
    }

    // 3. Mettre à jour le listing parent (horodatage, envoi possible)
    await supabase
      .from('listings')
      .update({ updated_at: new Date().toISOString(), allow_shipping: !!data.allowShipping })
      .eq('id', data.listingId)

    revalidatePath('/dashboard/listings')
    revalidatePath(`/dashboard/listings/${data.listingId}`)

    return { success: true }
  } catch (error) {
    logError('updateUnitListing', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur lors de la mise à jour',
    }
  }
}

export async function updateLotListing(data: {
  listingId: string
  totalPrice: number
  allowPartialSale: boolean
  /** Remise en main propre et envoi possible (bloc 13). */
  allowHandDelivery?: boolean
  allowShipping?: boolean
  description: string
  items: Array<{
    id?: string
    brand: string
    model: string
    reference?: string
    state: string
    quantity: number
  }>
  existingPhotoIds: string[]
  newPhotosUrls: { url: string; publicId: string }[]
}) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Non authentifié' }
    }

    // Vérifier que c'est bien son annonce
    const { data: listing } = await supabase
      .from('listings')
      .select('id, status')
      .eq('id', data.listingId)
      .eq('user_id', user.id)
      .single()

    if (!listing) {
      return { success: false, error: 'Annonce non trouvée' }
    }
    if (listing.status !== 'draft' && !data.allowHandDelivery && !data.allowShipping) {
      return { success: false, error: deliveryCopy.required }
    }

    // Envoi possible : colonne commune à toutes les annonces (listings).
    const { error: shippingError } = await supabase
      .from('listings')
      .update({ allow_shipping: !!data.allowShipping })
      .eq('id', data.listingId)
    if (shippingError) throw shippingError

    // 1. Mettre à jour lot_listings
    const { error: updateError } = await supabase
      .from('lot_listings')
      .update({
        total_price: data.totalPrice,
        allow_partial_sale: data.allowPartialSale,
        allow_hand_delivery: !!data.allowHandDelivery,
        description: data.description,
        updated_at: new Date().toISOString(),
      })
      .eq('listing_id', data.listingId)

    if (updateError) throw updateError

    // 2. Gérer les items du lot
    // Supprimer tous les anciens items
    const { error: deleteItemsError } = await supabase
      .from('lot_items')
      .delete()
      .eq('lot_id', data.listingId)

    if (deleteItemsError) throw deleteItemsError

    // Insérer les nouveaux items
    const itemsToInsert = data.items.map((item, index) => ({
      lot_id: data.listingId,
      brand: item.brand,
      model: item.model,
      reference: item.reference || null,
      state: item.state,
      quantity: item.quantity,
      display_order: index,
    }))

    const { error: itemsError } = await supabase
      .from('lot_items')
      .insert(itemsToInsert)

    if (itemsError) throw itemsError

    // 3. Gérer les photos (même logique que unit)
    const { data: allPhotos } = await supabase
      .from('listing_photos')
      .select('id, cloudinary_public_id')
      .eq('listing_id', data.listingId)

    const photosToDelete = allPhotos?.filter(p => !data.existingPhotoIds.includes(p.id)) || []

    if (photosToDelete.length > 0) {
      const { error: deletePhotosError } = await supabase
        .from('listing_photos')
        .delete()
        .in('id', photosToDelete.map(p => p.id))

      if (deletePhotosError) throw deletePhotosError

      // Supprimer de Cloudinary
      const publicIds = photosToDelete.map(p => p.cloudinary_public_id).filter(Boolean)
      if (publicIds.length > 0) {
        try {
          await cloudinary.api.delete_resources(publicIds)
          logInfo('updateLotListing', 'Photos supprimées de Cloudinary:', publicIds.length)
        } catch (cloudinaryError) {
          logError('updateLotListing.cloudinary', cloudinaryError)
          // On ne bloque pas la mise à jour si Cloudinary échoue
        }
      }
    }

    if (data.newPhotosUrls.length > 0) {
      const currentMaxOrder = Math.max(
        ...data.existingPhotoIds.map((_, i) => i),
        -1
      )

      const photosToInsert = data.newPhotosUrls.map((photo, index) => ({
        listing_id: data.listingId,
        photo_url: photo.url,
        cloudinary_public_id: photo.publicId,
        is_primary: data.existingPhotoIds.length === 0 && index === 0,
        display_order: currentMaxOrder + index + 1,
      }))

      await supabase
        .from('listing_photos')
        .insert(photosToInsert)
    }

    // 4. Mettre à jour le timestamp
    await supabase
      .from('listings')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', data.listingId)

    revalidatePath('/dashboard/listings')
    revalidatePath(`/dashboard/listings/${data.listingId}`)

    return { success: true }
  } catch (error) {
    logError('updateLotListing', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur lors de la mise à jour',
    }
  }
}

/**
 * Publication d'un brouillon (bloc 9) : à appeler après l'enregistrement du
 * contenu, validé en entier côté client. Le serveur revérifie l'essentiel
 * (propriétaire, statut draft, description d'au moins 20 caractères, au
 * moins une photo), passe le statut de draft à active, puis envoie les
 * alertes de recherche créées par cette publication, une seule fois.
 *
 * En base, le passage draft -> active déclenche
 * listings_notify_wanted_matches_on_activation (annonces unitaires), qui crée
 * les notifications ; sendWantedMatchAlerts ne relit que celles créées depuis
 * l'instant de la publication.
 */
export async function publishDraftListing(listingId: string) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Non authentifié' }
    }

    const { data: listing } = await supabase
      .from('listings')
      .select('id, status, listing_type, allow_shipping')
      .eq('id', listingId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (!listing) {
      return { success: false, error: 'Annonce non trouvée' }
    }
    if (listing.status !== 'draft') {
      return { success: false, error: "Cette annonce n'est pas un brouillon." }
    }

    const detailsTable =
      listing.listing_type === 'unit' ? 'unit_listings' : listing.listing_type === 'item' ? 'item_listings' : 'lot_listings'
    const [{ data: details }, { count: photoCount }] = await Promise.all([
      supabase.from(detailsTable).select('description, allow_hand_delivery').eq('listing_id', listingId).maybeSingle(),
      supabase.from('listing_photos').select('id', { count: 'exact', head: true }).eq('listing_id', listingId),
    ])
    if (!details || (details.description ?? '').trim().length < 20 || !photoCount) {
      return {
        success: false,
        error: 'Annonce incomplète : une description de 20 caractères et au moins une photo sont nécessaires pour publier.',
      }
    }

    if (!details.allow_hand_delivery && !listing.allow_shipping) {
      return { success: false, error: deliveryCopy.required }
    }

    const since = new Date()
    const { data: updated, error } = await supabase
      .from('listings')
      .update({ status: 'active' })
      .eq('id', listingId)
      .eq('user_id', user.id)
      .eq('status', 'draft')
      .select('id')

    if (error) throw error
    if (!updated || updated.length === 0) {
      return { success: false, error: "Cette annonce n'est plus un brouillon." }
    }

    after(() => sendWantedMatchAlerts(listingId, since))

    revalidatePath('/dashboard')
    revalidatePath('/dashboard/listings')
    revalidatePath(`/dashboard/listings/${listingId}`)
    revalidatePath('/shop')
    revalidatePath('/')

    return { success: true }
  } catch (error) {
    logError('publishDraftListing', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur lors de la publication',
    }
  }
}

/**
 * Modification d'une annonce produit (bloc 13). Brouillon : validation
 * allégée ; annonce publiée : validation complète (lib/validations/item.ts).
 */
export async function updateItemListing(
  data: ItemInput & {
    listingId: string
    existingPhotoIds: string[]
    newPhotosUrls: { url: string; publicId: string }[]
  }
) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Non authentifié' }
    }

    const { data: listing } = await supabase
      .from('listings')
      .select('id, status, listing_type')
      .eq('id', data.listingId)
      .eq('user_id', user.id)
      .single()

    if (!listing || listing.listing_type !== 'item') {
      return { success: false, error: 'Annonce non trouvée' }
    }

    const checked = validateItemInput(data, { draft: listing.status === 'draft' })
    if (!checked.ok) {
      return { success: false, error: Object.values(checked.errors)[0] ?? 'Vérifiez les champs signalés.' }
    }
    // La catégorie d'une annonce ne change pas après sa création.
    const { allow_shipping, category, ...item } = checked.values

    const { data: current } = await supabase
      .from('item_listings')
      .select('category')
      .eq('listing_id', data.listingId)
      .single()
    if (!current || current.category !== category) {
      return { success: false, error: 'La catégorie d’une annonce ne se change pas.' }
    }

    const { error: updateError } = await supabase
      .from('item_listings')
      .update(item)
      .eq('listing_id', data.listingId)
    if (updateError) throw updateError

    // Photos : même règle que les montures (retirées puis ajoutées).
    const { data: allPhotos } = await supabase
      .from('listing_photos')
      .select('id, cloudinary_public_id')
      .eq('listing_id', data.listingId)
    const photosToDelete = allPhotos?.filter((p) => !data.existingPhotoIds.includes(p.id)) || []
    if (photosToDelete.length > 0) {
      const { error: deleteError } = await supabase
        .from('listing_photos')
        .delete()
        .in('id', photosToDelete.map((p) => p.id))
      if (deleteError) throw deleteError
      const publicIds = photosToDelete.map((p) => p.cloudinary_public_id).filter(Boolean)
      if (publicIds.length > 0) {
        try {
          await cloudinary.api.delete_resources(publicIds)
        } catch (cloudinaryError) {
          logError('updateItemListing.cloudinary', cloudinaryError)
        }
      }
    }
    if (data.newPhotosUrls.length > 0) {
      const room = Math.max(0, 5 - data.existingPhotoIds.length)
      const { error: photosError } = await supabase.from('listing_photos').insert(
        data.newPhotosUrls.slice(0, room).map((photo, index) => ({
          listing_id: data.listingId,
          photo_url: photo.url,
          cloudinary_public_id: photo.publicId,
          is_primary: data.existingPhotoIds.length === 0 && index === 0,
          display_order: data.existingPhotoIds.length + index,
        }))
      )
      if (photosError) throw photosError
    }

    await supabase
      .from('listings')
      .update({ updated_at: new Date().toISOString(), allow_shipping })
      .eq('id', data.listingId)

    revalidatePath('/dashboard/listings')
    revalidatePath(`/dashboard/listings/${data.listingId}`)

    return { success: true }
  } catch (error) {
    logError('updateItemListing', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur lors de la mise à jour',
    }
  }
}
