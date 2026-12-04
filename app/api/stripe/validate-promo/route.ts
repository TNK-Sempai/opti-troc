import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { rateLimit } from '@/lib/rate-limit'
import { normalizeVat } from '@/lib/launch-offer'
import { computeFirstYearPrice, normalizePromoCode } from '@/lib/pricing'

const LOG_CONTEXT = '[POST /api/stripe/validate-promo]'

/**
 * Réponse unique pour tous les refus : on ne doit pas pouvoir deviner les
 * codes. Code stable traduit par la page (errors.checkout.PROMO_INVALID).
 */
const INVALID_CODE = 'PROMO_INVALID'

/**
 * Caractères autorisés dans un code. Exclut % et _ (jokers de ILIKE), ce
 * qui permet une comparaison insensible à la casse sans joker possible.
 */
const PROMO_CODE_PATTERN = /^[A-Z0-9-]{1,64}$/

function invalid() {
  return NextResponse.json({ valid: false, code: INVALID_CODE })
}

/**
 * Vérifie un code promo en lecture seule (aucune réservation). La seule
 * vérification qui engage reste celle du checkout (reserve_promo_code).
 */
export async function POST(req: NextRequest) {
  let userId: string | null = null

  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ valid: false, code: 'NOT_AUTHENTICATED' }, { status: 401 })
    }

    userId = user.id

    // 10 vérifications / 10 min par utilisateur : freine l'essai de codes.
    const limit = rateLimit(`validate-promo:${user.id}`, 10, 10 * 60 * 1000)
    if (!limit.success) {
      return NextResponse.json(
        { valid: false, code: 'TOO_MANY_REQUESTS', retryAfter: limit.retryAfterSeconds },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      )
    }

    const body = await req.json().catch(() => null)
    const code = typeof body?.code === 'string' ? normalizePromoCode(body.code.trim()) : ''

    if (!PROMO_CODE_PATTERN.test(code)) return invalid()

    const { data: promo, error: promoError } = await supabaseAdmin
      .from('promo_codes')
      .select('percent_off, max_uses, current_uses, ends_at, active')
      .ilike('code', code)
      .maybeSingle()

    if (promoError) {
      console.error(`${LOG_CONTEXT} Lecture promo_codes impossible`, {
        userId,
        code: promoError.code,
        message: promoError.message,
      })
      return invalid()
    }

    const percentOff = Number(promo?.percent_off)
    const isUsable =
      !!promo &&
      promo.active === true &&
      (!promo.ends_at || new Date(promo.ends_at).getTime() > Date.now()) &&
      Number(promo.current_uses) < Number(promo.max_uses) &&
      Number.isFinite(percentOff) &&
      percentOff > 0 &&
      percentOff <= 100

    if (!isUsable) return invalid()

    // Une seule offre par n° de TVA, tous types confondus.
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('user_profiles')
      .select('vat_number')
      .eq('id', user.id)
      .maybeSingle()

    if (profileError) {
      console.error(`${LOG_CONTEXT} Lecture du profil impossible`, {
        userId,
        code: profileError.code,
        message: profileError.message,
      })
      return invalid()
    }

    const vat = normalizeVat(profile?.vat_number)
    if (!vat) return invalid()

    const { data: redemptions, error: redemptionsError } = await supabaseAdmin
      .from('offer_redemptions')
      .select('user_id, status')
      .eq('vat_normalized', vat)
      .in('status', ['reserved', 'confirmed'])

    if (redemptionsError) {
      console.error(`${LOG_CONTEXT} Lecture offer_redemptions impossible`, {
        userId,
        code: redemptionsError.code,
        message: redemptionsError.message,
      })
      return invalid()
    }

    // Ses propres réservations en cours ne comptent pas : le checkout les
    // libère (double clic, changement de formule). Ses usages confirmés, si.
    const vatTaken = (redemptions ?? []).some(
      (row) => !(row.user_id === user.id && row.status === 'reserved')
    )
    if (vatTaken) return invalid()

    return NextResponse.json({
      valid: true,
      percentOff,
      firstYearPrice: computeFirstYearPrice(percentOff).toFixed(2),
    })
  } catch (error) {
    console.error(`${LOG_CONTEXT} Exception`, {
      userId,
      message: error instanceof Error ? error.message : String(error),
    })
    return invalid()
  }
}
