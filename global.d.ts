import type { AppLocale } from '@/lib/i18n/locales'
import type { Messages } from '@/i18n/messages'

// next-intl : langues et clés de messages typées (messages/fr.json).
declare module 'next-intl' {
  interface AppConfig {
    Locale: AppLocale
    Messages: Messages
  }
}
