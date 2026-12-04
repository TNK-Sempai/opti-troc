import type { Metadata } from 'next';
import { Suspense } from 'react';
import { loginCopy } from '@/lib/copy/auth';
import { LoginShell } from '@/components/auth/AuthParts';
import { LoginAside } from '@/components/auth/LoginAside';
import a from '@/components/auth/auth.module.css';
import { LoginForm } from './LoginForm';
import { safeInternalPath } from '@/lib/safe-redirect';

export const metadata: Metadata = {
  title: loginCopy.metaTitle,
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string; redirect?: string | string[] }>;
}) {
  const { reset, redirect } = await searchParams;
  // Adresse demandée avant la connexion : chemin interne seulement.
  const next = safeInternalPath(Array.isArray(redirect) ? redirect[0] : redirect);

  return (
    <LoginShell
      aside={
        <Suspense fallback={<aside className={`${a.aside} ${a.asideOnly}`} />}>
          <LoginAside />
        </Suspense>
      }
    >
      <LoginForm resetDone={reset === 'ok'} next={next} />
    </LoginShell>
  );
}
