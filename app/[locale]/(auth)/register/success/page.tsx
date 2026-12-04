import { localeRedirect } from '@/i18n/server'

// Les comptes sont confirmés d'office à l'inscription : on passe directement au dossier.
export default function RegisterSuccessPage() {
  return localeRedirect('/onboarding')
}
