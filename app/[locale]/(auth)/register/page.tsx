import type { Metadata } from 'next';
import { signupCopy } from '@/lib/copy/auth';
import { seoCopy } from '@/lib/copy/seo';
import { ogImage } from '@/lib/seo';
import { RegisterForm } from './RegisterForm';

export const metadata: Metadata = {
  title: signupCopy.metaTitle,
  // Partage : image de l'inscription (la page reste non indexée).
  openGraph: {
    siteName: seoCopy.siteName,
    locale: 'fr_BE',
    type: 'website',
    images: [ogImage('inscription')],
  },
  twitter: { card: 'summary_large_image', images: [ogImage('inscription')] },
};

export default function RegisterPage() {
  return <RegisterForm />;
}
