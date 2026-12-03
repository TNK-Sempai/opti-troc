import { type NextRequest, NextResponse } from 'next/server'
import { loginHref } from '@/lib/safe-redirect'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { canAccessApp } from '@/lib/subscription'

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname

  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // getUser() valide le token côté serveur ET rafraîchit le JWT si expiré
  const { data: { user } } = await supabase.auth.getUser()

  // Redirection qui préserve les cookies Supabase (tokens rafraîchis)
  function redirectTo(path: string) {
    const url = new URL(path, request.url)
    const redirectResponse = NextResponse.redirect(url)
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value, cookie)
    })
    return redirectResponse
  }

  // Seuls ces préfixes exigent une session (et suivent le parcours selon le
  // statut du compte). Tout le reste est public : pages vitrine, annonces,
  // pages légales, /api/* (webhook Stripe compris, chaque route vérifie
  // elle-même), et les adresses inconnues, qui arrivent sur la page 404.
  const protectedPrefixes = [
    '/dashboard',   // espace membre
    '/admin',       // panneau d'administration
    '/onboarding',  // dossier professionnel, page d'attente
    '/inscription', // choix de la formule, retour de Stripe
    '/auth',        // pages compte refusé ou suspendu
  ]

  const isProtectedRoute = protectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )

  if (!isProtectedRoute) {
    return supabaseResponse
  }

  // Si pas connecté → Login
  // Adresse complète demandée (chemin et paramètres), pour y revenir après la connexion.
  if (!user && !pathname.startsWith('/login')) {
    return redirectTo(loginHref(`${pathname}${request.nextUrl.search}`))
  }

  // Si connecté, vérifier le statut et le rôle
  if (user) {
    // Utiliser le service role pour bypasser les RLS
    // (le client anon peut échouer si les policies bloquent la lecture)
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    const { data: profile } = await supabaseAdmin
      .from('user_profiles')
      .select('status, role, subscription_status')
      .eq('id', user.id)
      .single()

    // ADMINS → peuvent aller partout, pas de redirection
    if (profile?.role !== 'admin') {
      // Pages toujours accessibles hors parcours (statut rejeté/suspendu).
      // /legal/* et /api/* sont déjà sortis plus haut (routes publiques).
      const isAuthPage = pathname.startsWith('/auth/')

      // Dossier envoyé, en attente de validation : uniquement la page
      // d'attente. Pas de re-soumission (/onboarding), pas de paiement
      // avant validation (/inscription/plans). /inscription/succes reste
      // ouvert : un compte de l'ancien flow y revient de Stripe alors que
      // le webhook l'a déjà passé en 'pending'.
      if (
        profile?.status === 'pending' &&
        !pathname.startsWith('/onboarding/pending') &&
        !pathname.startsWith('/inscription/succes') &&
        !isAuthPage
      ) {
        return redirectTo('/onboarding/pending')
      }

      // Validé sans abonnement en règle : seule la souscription est
      // accessible. /inscription/* reste ouvert car le retour de Stripe
      // arrive avant le webhook.
      if (
        profile?.status === 'validated' &&
        !canAccessApp(profile) &&
        !pathname.startsWith('/inscription') &&
        !isAuthPage
      ) {
        return redirectTo('/inscription/plans')
      }

      // Si profil incomplet → /onboarding
      if (profile?.status === 'incomplete' && !pathname.startsWith('/onboarding')) {
        return redirectTo('/onboarding')
      }

      // Si paiement en attente → /inscription/plans
      // NB: on laisse passer tout /inscription/* (plans, succes, annule) car le
      // retour de Stripe arrive souvent avant que le webhook ait changé le statut.
      // Les routes /api/* sortent déjà plus haut via isPublicRoute.
      if (profile?.status === 'awaiting_payment' && !pathname.startsWith('/inscription')) {
        return redirectTo('/inscription/plans')
      }

      // Si validé, abonné et sur /dashboard/pending → /dashboard
      if (canAccessApp(profile) && pathname.startsWith('/dashboard/pending')) {
        return redirectTo('/dashboard')
      }

      // Si rejeté → /auth/rejected
      if (profile?.status === 'rejected' && !pathname.startsWith('/auth/rejected')) {
        return redirectTo('/auth/rejected')
      }

      // Si suspendu → /auth/suspended
      if (profile?.status === 'suspended' && !pathname.startsWith('/auth/suspended')) {
        return redirectTo('/auth/suspended')
      }

      // Bloquer l'accès à /admin pour les non-admins
      if (pathname.startsWith('/admin')) {
        return redirectTo('/dashboard')
      }
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
