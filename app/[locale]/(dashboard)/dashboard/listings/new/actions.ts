'use server'

import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { canAccessApp, isPastDue } from '@/lib/subscription'
import { logError, logInfo } from '@/lib/logger'
import { sendWantedMatchAlerts } from '@/lib/wanted-alerts'
import { vendreCopy } from '@/lib/copy/vendre'
import { deliveryCopy } from '@/lib/copy/produits'
import { validateItemInput, type ItemInput } from '@/lib/validations/item'

/**
 * Refus de création d'annonce, ou null si autorisé. canAccessApp accepte
 * past_due (accès maintenu pendant les relances), mais la création reste
 * suspendue tant que le paiement est en retard, comme la page
 * /dashboard/listings/new.
 */
function getListingAccessError(
  profile: { role?: string | null; status?: string | null; subscription_status?: string | null } | null
): string | null {
  if (!canAccessApp(profile)) {
    return 'Votre compte doit être validé et abonné pour créer des annonces'
  }
  if (profile?.role !== 'admin' && isPastDue(profile?.subscription_status)) {
    return 'Paiement en retard : mettez à jour votre moyen de paiement pour créer des annonces'
  }
  return null
}

export async function createUnitListing(data: {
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
  photosUrls: { url: string; publicId: string }[]
}, options: { asDraft?: boolean } = {}) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Non authentifié' }
    }

    // Accès : admin, ou validé et abonné (règle unique canAccessApp)
    const { data: profile } = await supabaseAdmin
      .from('user_profiles')
      .select('status, role, subscription_status')
      .eq('id', user.id)
      .single()

    const listingAccessError = getListingAccessError(profile)
    if (listingAccessError) {
      return { success: false, error: listingAccessError }
    }

    // Brouillon (bloc 9) : marque et modèle au minimum, le reste peut manquer.
    const asDraft = options.asDraft === true
    if (asDraft && (!data.brand?.trim() || !data.model?.trim())) {
      return { success: false, error: vendreCopy.draftMissing.model }
    }
    // Publication : remise en main propre ou envoi, au moins l'un des deux.
    if (!asDraft && !data.allowHandDelivery && !data.allowShipping) {
      return { success: false, error: deliveryCopy.required }
    }

    // ========================================
    // ALIMENTER LE CATALOGUE AUTOMATIQUEMENT
    // ========================================

    // 1. Vérifier/créer la marque
    const { data: existingBrand } = await supabase
      .from('brands')
      .select('id')
      .ilike('name', data.brand) // Insensible à la casse
      .single()

    let brandId: string

    if (!existingBrand) {
      // Créer la nouvelle marque
      const { data: newBrand, error: brandError } = await supabase
        .from('brands')
        .insert({ name: data.brand, is_active: true })
        .select('id')
        .single()

      if (brandError || !newBrand) {
        logError('createUnitListing.brand', brandError)
        return { success: false, error: 'Erreur lors de la création de la marque' }
      }

      brandId = newBrand.id
      logInfo('createUnitListing', 'Nouvelle marque créée:', data.brand)
    } else {
      brandId = existingBrand.id
      logInfo('createUnitListing', 'Marque existante:', data.brand)
    }

    // 2. Vérifier/créer le modèle
    const { data: existingModel } = await supabase
      .from('models')
      .select('id')
      .eq('brand_id', brandId)
      .ilike('name', data.model)
      .eq('gender', data.gender)
      .eq('type', data.category)
      .single()

    let modelId: string

    if (!existingModel) {
      // Créer le nouveau modèle
      const { data: newModel, error: modelError } = await supabase
        .from('models')
        .insert({
          brand_id: brandId,
          name: data.model,
          gender: data.gender,
          type: data.category,
          is_active: true,
        })
        .select('id')
        .single()

      if (modelError || !newModel) {
        logError('createUnitListing.model', modelError)
        return { success: false, error: 'Erreur lors de la création du modèle' }
      }

      modelId = newModel.id
      logInfo('createUnitListing', 'Nouveau modèle créé:', data.model)
    } else {
      modelId = existingModel.id
      logInfo('createUnitListing', 'Modèle existant:', data.model)
    }

    // 3. Vérifier/créer la référence (si fournie ET avec détails)
    if (data.reference && (data.colorFrame || data.colorLens || data.sizeLens)) {
      const { data: existingRef } = await supabase
        .from('product_references')
        .select('id')
        .eq('model_id', modelId)
        .ilike('reference', data.reference)
        .single()

      if (!existingRef) {
        // Créer la nouvelle référence
        const { error: refError } = await supabase
          .from('product_references')
          .insert({
            model_id: modelId,
            reference: data.reference,
            color_frame: data.colorFrame || null,
            color_lens: data.colorLens || null,
            material_frame: data.material || null,
            size_lens: data.sizeLens || null,
            size_bridge: data.sizeBridge || null,
            size_temple: data.sizeTemple || null,
            is_active: true,
          })

        if (!refError) {
          logInfo('createUnitListing', 'Nouvelle référence créée:', data.reference)
        }
      } else {
        logInfo('createUnitListing', 'Référence existante:', data.reference)
      }
    }

    // ========================================
    // CRÉER L'ANNONCE
    // ========================================

    // 1. Créer le listing parent
    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .insert({
        user_id: user.id,
        listing_type: 'unit',
        status: asDraft ? 'draft' : 'active',
        allow_shipping: !!data.allowShipping,
      })
      .select()
      .single()

    if (listingError) throw listingError

    // 2. Créer l'entrée unit_listings
    const { error: unitError } = await supabase
      .from('unit_listings')
      .insert({
        listing_id: listing.id,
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
      })

    if (unitError) {
      await supabase.from('listings').delete().eq('id', listing.id)
      throw unitError
    }

    // 3. Insérer les photos
    if (data.photosUrls && data.photosUrls.length > 0) {
      const photosToInsert = data.photosUrls.map((photo, index) => ({
        listing_id: listing.id,
        photo_url: photo.url,
        cloudinary_public_id: photo.publicId,
        is_primary: index === 0,
        display_order: index,
      }))

      const { error: photosError } = await supabase
        .from('listing_photos')
        .insert(photosToInsert)

      if (photosError) {
        await supabase.from('listings').delete().eq('id', listing.id)
        throw photosError
      }
    }

    // Annonce publiée : alerte e-mail aux demandeurs dont une recherche
    // correspond (notifications créées par le déclencheur en base). Hors de
    // la réponse, et sans effet sur la publication en cas d'échec.
    // Un brouillon n'est pas publié : pas d'alerte (elle part à sa publication).
    const publishedId = listing.id as string
    if (!asDraft) after(() => sendWantedMatchAlerts(publishedId, new Date(0)))

    revalidatePath('/dashboard')
    revalidatePath('/dashboard/listings')

    return { success: true, listingId: publishedId }
  } catch (error) {
    logError('createUnitListing', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur lors de la création',
    }
  }
}

export async function createLotListing(data: {
  totalPrice: number
  allowPartialSale: boolean
  /** Remise en main propre et envoi possible (bloc 13). */
  allowHandDelivery?: boolean
  allowShipping?: boolean
  description: string
  items: Array<{
    brand: string
    model: string
    reference?: string
    state: string
    quantity: number
  }>
  photosUrls: { url: string; publicId: string }[]
}, options: { asDraft?: boolean } = {}) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Non authentifié' }
    }

    // Accès : admin, ou validé et abonné (règle unique canAccessApp)
    const { data: profile } = await supabaseAdmin
      .from('user_profiles')
      .select('status, role, subscription_status')
      .eq('id', user.id)
      .single()

    const listingAccessError = getListingAccessError(profile)
    if (listingAccessError) {
      return { success: false, error: listingAccessError }
    }

    // Brouillon (bloc 9) : au moins un article, le reste peut manquer.
    const asDraft = options.asDraft === true
    if (asDraft && (!data.items || data.items.length === 0)) {
      return { success: false, error: vendreCopy.draftMissing.items }
    }
    if (!asDraft && !data.allowHandDelivery && !data.allowShipping) {
      return { success: false, error: deliveryCopy.required }
    }

    // 1. Créer le listing parent
    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .insert({
        user_id: user.id,
        listing_type: 'lot',
        status: asDraft ? 'draft' : 'active',
        allow_shipping: !!data.allowShipping,
      })
      .select()
      .single()

    if (listingError) throw listingError

    // 2. Créer l'entrée lot_listings
    const { error: lotError } = await supabase
      .from('lot_listings')
      .insert({
        listing_id: listing.id,
        total_price: data.totalPrice,
        allow_partial_sale: data.allowPartialSale,
        allow_hand_delivery: !!data.allowHandDelivery,
        description: data.description,
      })

    if (lotError) {
      await supabase.from('listings').delete().eq('id', listing.id)
      throw lotError
    }

    // 3. Insérer les items du lot
    const itemsToInsert = data.items.map((item, index) => ({
      lot_id: listing.id,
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

    if (itemsError) {
      await supabase.from('listings').delete().eq('id', listing.id)
      throw itemsError
    }

    // 4. Insérer les photos
    if (data.photosUrls && data.photosUrls.length > 0) {
      const photosToInsert = data.photosUrls.map((photo, index) => ({
        listing_id: listing.id,
        photo_url: photo.url,
        cloudinary_public_id: photo.publicId,
        is_primary: index === 0,
        display_order: index,
      }))

      const { error: photosError } = await supabase
        .from('listing_photos')
        .insert(photosToInsert)

      if (photosError) {
        await supabase.from('listings').delete().eq('id', listing.id)
        throw photosError
      }
    }

    revalidatePath('/dashboard')
    revalidatePath('/dashboard/listings')

    return { success: true, listingId: listing.id as string }
  } catch (error) {
    logError('createLotListing', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur lors de la création',
    }
  }
}
/**
 * Annonce produit (bloc 13) : accessoire, entretien, pièce détachée ou
 * matériel. Validation entièrement tirée de lib/product-categories.ts. Après
 * publication, mêmes alertes de recherche qu'une monture.
 */
export async function createItemListing(
  data: ItemInput & { photosUrls: { url: string; publicId: string }[] },
  options: { asDraft?: boolean } = {}
) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Non authentifié' }
    }

    const { data: profile } = await supabaseAdmin
      .from('user_profiles')
      .select('status, role, subscription_status')
      .eq('id', user.id)
      .single()

    const listingAccessError = getListingAccessError(profile)
    if (listingAccessError) {
      return { success: false, error: listingAccessError }
    }

    const asDraft = options.asDraft === true
    const checked = validateItemInput(data, { draft: asDraft })
    if (!checked.ok) {
      return { success: false, error: Object.values(checked.errors)[0] ?? vendreCopy.fixErrors }
    }
    const { allow_shipping, ...item } = checked.values
    const photos = (data.photosUrls ?? []).slice(0, 5)
    if (!asDraft && photos.length === 0) {
      return { success: false, error: vendreCopy.fieldErrors.photos }
    }

    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .insert({
        user_id: user.id,
        listing_type: 'item',
        status: asDraft ? 'draft' : 'active',
        allow_shipping,
      })
      .select()
      .single()

    if (listingError) throw listingError

    const { error: itemError } = await supabase
      .from('item_listings')
      .insert({ listing_id: listing.id, ...item })

    if (itemError) {
      await supabase.from('listings').delete().eq('id', listing.id)
      throw itemError
    }

    if (photos.length > 0) {
      const { error: photosError } = await supabase.from('listing_photos').insert(
        photos.map((photo, index) => ({
          listing_id: listing.id,
          photo_url: photo.url,
          cloudinary_public_id: photo.publicId,
          is_primary: index === 0,
          display_order: index,
        }))
      )
      if (photosError) {
        await supabase.from('listings').delete().eq('id', listing.id)
        throw photosError
      }
    }

    // Correspondances créées par le déclencheur sur item_listings : alertes
    // e-mail hors de la réponse. Pas d'alerte pour un brouillon.
    const publishedId = listing.id as string
    if (!asDraft) after(() => sendWantedMatchAlerts(publishedId, new Date(0)))

    revalidatePath('/dashboard')
    revalidatePath('/dashboard/listings')

    return { success: true, listingId: publishedId }
  } catch (error) {
    logError('createItemListing', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur lors de la création',
    }
  }
}
