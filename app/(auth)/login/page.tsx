import type { Metadata } from 'next';
import { Suspense } from 'react';
import { loginCopy } from '@/lib/copy/auth';
import { LoginShell } from '@/components/auth/AuthParts';
import { LoginAside } from '@/components/auth/LoginAside';
import a from '@/components/auth/auth.module.css';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = {
  title: loginCopy.metaTitle,
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  const { reset } = await searchParams;

  return (
    <LoginShell
      aside={
        <Suspense fallback={<aside className={`${a.aside} ${a.asideOnly}`} />}>
          <LoginAside />
        </Suspense>
      }
    >
      <LoginForm resetDone={reset === 'ok'} />
    </LoginShell>
  );
}
