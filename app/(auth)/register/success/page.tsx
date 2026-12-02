import { redirect } from 'next/navigation'

// Les comptes sont confirmés d'office à l'inscription : on passe directement au dossier.
export default function RegisterSuccessPage() {
  redirect('/onboarding')
}
