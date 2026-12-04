import type { Metadata } from 'next';
import { currentLocale, getCopy } from '@/i18n/server';
import { OG_LOCALES } from '@/lib/i18n/locales';
import { ogImage } from '@/lib/seo';
import { RegisterForm } from './RegisterForm';

export async function generateMetadata(): Promise<Metadata> {
  const [locale, { signupCopy }, { seoCopy }] = await Promise.all([currentLocale(), getCopy('auth'), getCopy('seo')]);
  const image = ogImage('inscription', seoCopy);
  return {
    title: signupCopy.metaTitle,
    // Partage : image de l'inscription (la page reste non indexée).
    openGraph: {
      siteName: seoCopy.siteName,
      locale: OG_LOCALES[locale],
      type: 'website',
      images: [image],
    },
    twitter: { card: 'summary_large_image', images: [image] },
  };
}

export default function RegisterPage() {
  return <RegisterForm />;
}
