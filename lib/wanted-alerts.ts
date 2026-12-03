/**
 * E-mail d'alerte "Une annonce correspond à votre recherche".
 *
 * Les correspondances sont créées en base par le déclencheur
 * (notify_wanted_item_matches, et la réactivation d'une annonce). Ce module
 * relit les notifications créées pour une annonce unitaire depuis un instant
 * donné et prévient chaque demandeur une seule fois.
 *
 * Serveur uniquement (clé de service). Ne lève jamais : un échec ne doit pas
 * bloquer la publication ni la réactivation de l'annonce.
 */
import { supabaseAdmin } from '@/lib/supabase/admin'
import { sendEmail } from '@/lib/email'
import { escapeHtml } from '@/lib/html'
import { logError } from '@/lib/logger'
import { euros } from '@/lib/copy/home'
import { formatCalibre } from '@/lib/copy/listing'
import { wantedAlertCopy } from '@/lib/copy/wanted'
import { itemTypeLabel, offerCategoryLabel } from '@/lib/product-categories'

interface UnitForAlert {
  brand: string
  model: string
  price: number
  size_lens: string | null
  size_bridge: string | null
  size_temple: string | null
}

interface ItemForAlert {
  category: string
  item_type: string
  title: string
  brand: string | null
  price: number
}

function unitRows(unit: UnitForAlert): string[][] {
  const c = wantedAlertCopy
  const calibre = formatCalibre(unit.size_lens, unit.size_bridge, unit.size_temple)
  return [
    [c.brand, unit.brand],
    [c.model, unit.model],
    ...(calibre ? [[c.calibre, calibre]] : []),
    [c.price, euros(Number(unit.price))],
  ]
}

/** Produit (bloc 13) : catégorie et type, titre, marque, prix. */
function itemRows(item: ItemForAlert): string[][] {
  const c = wantedAlertCopy
  const categoryType = [offerCategoryLabel(item.category), itemTypeLabel(item.category, item.item_type)]
    .filter(Boolean)
    .join(' · ')
  return [
    ...(categoryType ? [[c.categoryType, categoryType]] : []),
    [c.itemTitle, item.title],
    ...(item.brand ? [[c.brand, item.brand]] : []),
    [c.price, euros(Number(item.price))],
  ]
}

function alertHtml(intro: string, rows: string[][], listingUrl: string, searchesUrl: string) {
  const c = wantedAlertCopy
  return `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #1d1d1f;">
      <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #344e41; font-size: 22px;">${escapeHtml(c.title)}</h1>
        <p>${escapeHtml(intro)}</p>
        <table style="border-collapse: collapse; margin: 16px 0;">
          ${rows
            .map(
              ([label, value]) =>
                `<tr><td style="padding: 4px 16px 4px 0; color: #66655e;">${escapeHtml(label)}</td><td style="padding: 4px 0; font-weight: bold;">${escapeHtml(value)}</td></tr>`
            )
            .join('')}
        </table>
        <p style="margin: 24px 0;">
          <a href="${listingUrl}" style="display: inline-block; background: #c8a96e; color: #1d1d1f; text-decoration: none; padding: 12px 22px; border-radius: 8px; font-weight: bold;">${escapeHtml(c.viewListing)}</a>
        </p>
        <p><a href="${searchesUrl}" style="color: #2f6a45;">${escapeHtml(c.mySearches)}</a></p>
        <p style="font-size: 12px; color: #66655e; margin-top: 30px;">${escapeHtml(c.footer)}</p>
      </div>
    </body>
    </html>
  `
}

/**
 * Envoie l'alerte aux demandeurs dont une recherche correspond à l'annonce,
 * pour les notifications créées depuis `since`. Un seul e-mail par
 * demandeur, même si plusieurs de ses recherches correspondent.
 */
export async function sendWantedMatchAlerts(listingId: string, since: Date): Promise<void> {
  try {
    const { data: unit, error: unitError } = await supabaseAdmin
      .from('unit_listings')
      .select('brand, model, price, size_lens, size_bridge, size_temple')
      .eq('listing_id', listingId)
      .maybeSingle()
    if (unitError) throw unitError

    let intro: string = wantedAlertCopy.intro
    let rows: string[][]
    if (unit) {
      rows = unitRows(unit as UnitForAlert)
    } else {
      // Produit (bloc 13) ; un lot n'a pas de correspondance automatique.
      const { data: item, error: itemError } = await supabaseAdmin
        .from('item_listings')
        .select('category, item_type, title, brand, price')
        .eq('listing_id', listingId)
        .maybeSingle()
      if (itemError) throw itemError
      if (!item) return
      intro = wantedAlertCopy.introItem
      rows = itemRows(item as ItemForAlert)
    }

    const { data: notifications, error } = await supabaseAdmin
      .from('wanted_item_notifications')
      .select('user_id')
      .eq('listing_id', listingId)
      .gte('notified_at', since.toISOString())
    if (error) throw error

    const recipients = [...new Set((notifications ?? []).map((n) => n.user_id as string))]
    if (recipients.length === 0) return

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
    const html = alertHtml(intro, rows, `${appUrl}/listing/${listingId}`, `${appUrl}/dashboard/wanted-items`)

    for (const userId of recipients) {
      const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(userId)
      const email = authUser?.user?.email
      if (!email) continue
      // sendEmail ne lève pas : un refus est journalisé, la boucle continue.
      await sendEmail({ context: 'wanted-match', to: email, subject: wantedAlertCopy.subject, html })
    }
  } catch (error) {
    logError('sendWantedMatchAlerts', error)
  }
}
