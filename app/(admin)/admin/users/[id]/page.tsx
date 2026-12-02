import { supabaseAdmin } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { UserActionButtons } from '@/components/admin/user-action-buttons'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { hasActiveSubscription } from '@/lib/subscription'

export const dynamic = 'force-dynamic'

const PLAN_LABELS: Record<string, string> = {
  early_bird: 'Offre de lancement',
  mensuel: 'Mensuel',
  annuel: 'Annuel',
}

function formatAdminDate(value: string) {
  return new Date(value).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function AdminUserDetailPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user: currentUser } } = await supabase.auth.getUser()
  if (!currentUser) redirect('/login')

  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('role')
    .eq('id', currentUser.id)
    .single()

  if (profile?.role !== 'admin') redirect('/dashboard')

  const { data: userProfile } = await supabaseAdmin
    .from('user_profiles')
    .select('*')
    .eq('id', id)
    .single()

  if (!userProfile) notFound()

  // L'email et les noms peuvent être absents si l'utilisateur s'est inscrit via l'ancien formulaire.
  // On complète depuis auth.users dans ce cas.
  const [{ data: authUserData }, { data: userDocuments }] = await Promise.all([
    supabaseAdmin.auth.admin.getUserById(id),
    supabaseAdmin
      .from('user_documents')
      .select('document_url, document_type, status, created_at')
      .eq('user_id', id)
      .order('created_at', { ascending: false }),
  ])

  const authEmail = authUserData?.user?.email ?? ''
  const displayEmail = userProfile.email || authEmail
  const displayFirstName = userProfile.first_name || userProfile.contact_name?.split(' ')[0] || ''
  const displayLastName = userProfile.last_name || userProfile.contact_name?.split(' ').slice(1).join(' ') || ''
  const officialDoc = userDocuments?.find((d) => d.document_type === 'official')

  const statusConfig = {
    validated: { label: 'Validé', color: 'bg-fern' },
    pending: { label: 'En attente', color: 'bg-yellow-600' },
    incomplete: { label: 'Incomplet', color: 'bg-medium-grey' },
    rejected: { label: 'Rejeté', color: 'bg-red-600' },
    suspended: { label: 'Suspendu', color: 'bg-orange-600' },
    awaiting_payment: { label: 'En attente de paiement', color: 'bg-yellow-600' },
    archived: { label: 'Archivé', color: 'bg-dark-grey' },
  }
  // Nouveau parcours : un compte validé n'a accès qu'une fois abonné. Sans
  // abonnement en règle (past_due compris comme en règle), il est affiché
  // comme en attente de paiement plutôt que simplement "Validé".
  const isValidatedUnpaid =
    userProfile.status === 'validated' &&
    userProfile.role !== 'admin' &&
    !hasActiveSubscription(userProfile.subscription_status, { allowPastDue: true })
  const currentStatus = isValidatedUnpaid
    ? { label: 'Validé, en attente de paiement', color: 'bg-yellow-600' }
    : statusConfig[userProfile.status as keyof typeof statusConfig] || statusConfig.incomplete

  return (
    <div className="min-h-screen bg-dust-grey relative overflow-hidden">
      <div className="container mx-auto px-4 py-8 max-w-5xl relative">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-8">
          <div className="flex items-center gap-4">
            <Button asChild variant="ghost" size="sm" className="hover:bg-white/80 hover:shadow-md transition-all duration-300 border border-light-grey">
              <Link href="/admin/users">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Retour
              </Link>
            </Button>
            <div>
              <h1 className="text-3xl md:text-4xl font-extrabold mb-2">
                <span className="text-forest-gradient drop-shadow-sm">
                  {displayFirstName} {displayLastName}
                </span>
              </h1>
              <p className="text-base text-muted-foreground font-medium">Gestion utilisateur</p>
            </div>
          </div>
          <Badge className={`${currentStatus.color} text-white font-bold text-base px-4 py-2 rounded-xl shadow-lg`}>
            {currentStatus.label}
          </Badge>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <Card className="shadow-xl border-dry-sage/40 backdrop-blur-sm bg-off-white overflow-hidden hover:shadow-2xl transition-all duration-300">
              <div className="bg-gradient-to-r from-pine-teal to-hunter-green p-5 relative overflow-hidden">
                <div className="absolute inset-0 opacity-20">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_2px_2px,white_1px,transparent_0)]" style={{ backgroundSize: '24px 24px' }} />
                </div>
                <CardTitle className="text-white text-xl font-bold relative">Informations personnelles</CardTitle>
              </div>
              <CardContent className="p-6">
                <div className="grid md:grid-cols-2 gap-5">
                  <div className="space-y-1">
                    <p className="text-xs text-pine-teal font-bold uppercase tracking-wide">Prénom</p>
                    <p className="font-bold text-lg">{displayFirstName || <span className="text-medium-grey italic">Non renseigné</span>}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-pine-teal font-bold uppercase tracking-wide">Nom</p>
                    <p className="font-bold text-lg">{displayLastName || <span className="text-medium-grey italic">Non renseigné</span>}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-pine-teal font-bold uppercase tracking-wide">Email</p>
                    <p className="text-sm font-medium break-all">{displayEmail || <span className="text-medium-grey italic">Non renseigné</span>}</p>
                  </div>
                  {userProfile.phone && (
                    <div className="space-y-1">
                      <p className="text-xs text-pine-teal font-bold uppercase tracking-wide">Téléphone</p>
                      <p className="text-sm font-medium">{userProfile.phone}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-xl border-dry-sage/40 backdrop-blur-sm bg-off-white overflow-hidden hover:shadow-2xl transition-all duration-300">
              <div className="bg-gradient-to-r from-fern to-hunter-green p-5 relative overflow-hidden">
                <div className="absolute inset-0 opacity-20">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_2px_2px,white_1px,transparent_0)]" style={{ backgroundSize: '24px 24px' }} />
                </div>
                <CardTitle className="text-white text-xl font-bold relative">Entreprise</CardTitle>
              </div>
              <CardContent className="p-6">
                <div className="grid md:grid-cols-2 gap-5">
                  <div className="space-y-1">
                    <p className="text-xs text-fern font-bold uppercase tracking-wide">Nom de l'entreprise</p>
                    <p className="font-bold text-lg break-words">{userProfile.company_name}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-fern font-bold uppercase tracking-wide">N° TVA</p>
                    <p className="text-sm font-mono font-bold break-all">{userProfile.vat_number}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-fern font-bold uppercase tracking-wide">Adresse</p>
                    <p className="text-sm font-medium break-words">{userProfile.address}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-fern font-bold uppercase tracking-wide">Ville</p>
                    <p className="text-sm font-medium">{userProfile.city}, {userProfile.postal_code}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-fern font-bold uppercase tracking-wide">Pays</p>
                    <p className="text-sm font-medium">{userProfile.country}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {officialDoc && (
              <Card className="shadow-xl border-dry-sage/40 backdrop-blur-sm bg-off-white overflow-hidden hover:shadow-2xl transition-all duration-300">
                <div className="bg-gradient-to-r from-charcoal to-dark-grey p-5 relative overflow-hidden">
                  <div className="absolute inset-0 opacity-20">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_2px_2px,white_1px,transparent_0)]" style={{ backgroundSize: '24px 24px' }} />
                  </div>
                  <CardTitle className="text-white text-xl font-bold relative">Document officiel</CardTitle>
                </div>
                <CardContent className="p-6">
                  {officialDoc.document_url.toLowerCase().includes('.pdf') ||
                   officialDoc.document_url.toLowerCase().includes('/raw/') ? (
                    <a
                      href={officialDoc.document_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-pine-teal text-white rounded-lg hover:bg-hunter-green transition-colors font-medium text-sm"
                    >
                      Ouvrir le document PDF
                    </a>
                  ) : (
                    <a href={officialDoc.document_url} target="_blank" rel="noopener noreferrer">
                      <img
                        src={officialDoc.document_url}
                        alt="Document officiel"
                        className="max-h-64 max-w-full rounded-lg border border-light-grey object-contain hover:opacity-80 transition-opacity"
                      />
                    </a>
                  )}
                  <p className="mt-3 text-xs text-medium-grey">
                    Déposé le {new Date(officialDoc.created_at).toLocaleDateString('fr-FR')}
                  </p>
                </CardContent>
              </Card>
            )}

            {userProfile.status === 'pending' && (
              <Card className="border-2 border-gold/40 bg-gold/5 shadow-xl hover:shadow-2xl transition-all duration-300">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-bold text-pine-teal">Actions de validation</CardTitle>
                </CardHeader>
                <CardContent>
                  <UserActionButtons userId={userProfile.id} status={userProfile.status} />
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-6">
            <Card className="shadow-xl border-light-grey backdrop-blur-sm bg-off-white overflow-hidden hover:shadow-2xl transition-all duration-300">
              <div className="bg-gradient-to-r from-charcoal to-dark-grey p-5 relative overflow-hidden">
                <div className="absolute inset-0 opacity-20">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_2px_2px,white_1px,transparent_0)]" style={{ backgroundSize: '24px 24px' }} />
                </div>
                <CardTitle className="text-white text-lg font-bold relative">Informations</CardTitle>
              </div>
              <CardContent className="p-5 space-y-4">
                <div className="space-y-1">
                  <p className="text-xs text-medium-grey font-bold uppercase tracking-wide">Inscription</p>
                  <p className="text-sm font-semibold">
                    {new Date(userProfile.created_at).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </p>
                </div>
                {userProfile.subscription_plan && (
                  <div className="space-y-1">
                    <p className="text-xs text-medium-grey font-bold uppercase tracking-wide">Formule souscrite</p>
                    <p className="text-sm font-semibold">
                      {PLAN_LABELS[userProfile.subscription_plan] ?? userProfile.subscription_plan}
                    </p>
                  </div>
                )}
                {userProfile.early_bird_used_at && (
                  <div className="space-y-1">
                    <p className="text-xs text-medium-grey font-bold uppercase tracking-wide">Offre de lancement utilisée le</p>
                    <p className="text-sm font-semibold">{formatAdminDate(userProfile.early_bird_used_at)}</p>
                  </div>
                )}
                {userProfile.early_bird_fee_waived && (
                  <div>
                    <Badge className="bg-gold text-white border-0 shadow-lg font-bold text-sm px-3 py-1.5">
                      3 euros offerts
                    </Badge>
                  </div>
                )}
                {userProfile.trial_ends_at && (
                  <div className="space-y-1">
                    <p className="text-xs text-medium-grey font-bold uppercase tracking-wide">Fin d&apos;essai</p>
                    <p className="text-sm font-semibold">{formatAdminDate(userProfile.trial_ends_at)}</p>
                  </div>
                )}
                {userProfile.role === 'admin' && (
                  <div>
                    <Badge className="bg-pine-teal text-white border-0 shadow-lg font-bold text-sm px-3 py-1.5">
                      Administrateur
                    </Badge>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Les comptes en attente ont déjà leurs boutons dans "Actions de
                validation" : on n'affiche pas une seconde fois les mêmes. */}
            {userProfile.status !== 'pending' && (
              <Card className="shadow-xl border-dry-sage/40 backdrop-blur-sm bg-off-white overflow-hidden hover:shadow-2xl transition-all duration-300">
                <div className="bg-gradient-to-r from-pine-teal to-hunter-green p-5 relative overflow-hidden">
                  <div className="absolute inset-0 opacity-20">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_2px_2px,white_1px,transparent_0)]" style={{ backgroundSize: '24px 24px' }} />
                  </div>
                  <CardTitle className="text-white text-lg font-bold relative">Actions</CardTitle>
                </div>
                <CardContent className="p-5 space-y-2">
                  {isValidatedUnpaid && (
                    <p className="text-xs text-dark-grey">
                      Compte validé, aucun abonnement en règle : l&apos;utilisateur n&apos;a pas
                      encore accès à la plateforme.
                    </p>
                  )}
                  <UserActionButtons userId={userProfile.id} status={userProfile.status} />
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
