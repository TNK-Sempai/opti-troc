import { notFound } from 'next/navigation'
import { hasLocale } from 'next-intl'
import { setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'

/**
 * Pages publiques et espace membre, dans chaque langue (fr à la racine,
 * /nl, /en). Le <html> et le fournisseur de traductions sont dans le layout
 * racine (app/layout.tsx), partagé avec l'admin.
 */
export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  return children
}
