'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from '@/i18n/navigation';
import { Link } from '@/i18n/navigation';
import { loginSchema, type LoginForm as LoginValues } from '@/lib/validations/auth';
import { useCopy } from '@/i18n/use-copy';
import { useErrorText } from '@/i18n/use-error-text';
import { AlertBox, FormError } from '@/components/auth/AuthParts';
import shop from '@/components/shop/shop.module.css';
import a from '@/components/auth/auth.module.css';
import { login } from './actions';
import { safeInternalPath } from '@/lib/safe-redirect';

export function LoginForm({ resetDone = false, next = null }: { resetDone?: boolean; next?: string | null }) {
  const router = useRouter();
  const { loginCopy } = useCopy('auth');
  const errorText = useErrorText();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });
  const errors = form.formState.errors;

  const onSubmit = async (data: LoginValues) => {
    setIsSubmitting(true);
    setError(null);

    try {
      const result = await login(data.email, data.password);

      if (!result.success) {
        throw new Error(result.error);
      }

      // Destination selon le rôle et le statut
      let destination = '/dashboard';
      if (result.role === 'admin') {
        destination = '/admin';
      } else if (result.status === 'incomplete') {
        destination = '/onboarding';
      } else if (result.status === 'awaiting_payment') {
        destination = '/inscription/plans';
      } else if (result.status === 'pending') {
        destination = '/onboarding/pending';
      } else if (result.status === 'validated') {
        destination = '/dashboard';
      } else if (result.status === 'rejected') {
        destination = '/auth/rejected';
      } else if (result.status === 'suspended') {
        destination = '/auth/suspended';
      }

      // Retour à la page demandée avant la connexion (adresse interne
      // contrôlée), pour un membre validé ou un admin. Les autres statuts
      // gardent leur page : le proxy les y renverrait de toute façon.
      const target = safeInternalPath(next);
      if (target && (result.role === 'admin' || result.status === 'validated')) {
        destination = target;
      }

      // refresh() AVANT push() : il invalide le Router Cache client, donc la
      // destination et les layouts partagés (dont le Header) sont refetchés
      // avec la nouvelle session. L'ordre inverse ciblait une route déjà
      // remplacée par la navigation.
      //
      // Pas de `await` : refresh() renvoie void (voir AppRouterInstance), un
      // await n'attendrait rien et laisserait croire à une garantie d'ordre.
      router.refresh();
      router.push(destination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'generic');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <h1 className={a.title}>{loginCopy.title}</h1>
      <p className={a.lead}>{loginCopy.lead}</p>

      <form onSubmit={form.handleSubmit(onSubmit)} className={a.form} noValidate>
        {resetDone && !error && <AlertBox tone="ok">{loginCopy.resetDone}</AlertBox>}
        {error && <AlertBox>{errorText(error)}</AlertBox>}

        <div className={a.field}>
          <label htmlFor="email" className={a.label}>
            {loginCopy.email}
          </label>
          <input
            id="email"
            type="email"
            className={`${shop.input} ${a.input} ${errors.email ? a.inputInvalid : ''}`}
            placeholder={loginCopy.emailPlaceholder}
            autoComplete="email"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? 'email-error' : undefined}
            {...form.register('email')}
          />
          <FormError id="email-error" message={errors.email?.message} />
        </div>

        <div className={a.field}>
          <div className={a.labelRow}>
            <label htmlFor="password" className={a.label}>
              {loginCopy.password}
            </label>
            <Link href="/forgot-password" className={`${shop.link} ${a.smallLink}`} aria-label={loginCopy.forgotLabel}>
              {loginCopy.forgot}
            </Link>
          </div>
          <input
            id="password"
            type="password"
            className={`${shop.input} ${a.input} ${errors.password ? a.inputInvalid : ''}`}
            placeholder="••••••••"
            autoComplete="current-password"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? 'password-error' : undefined}
            {...form.register('password')}
          />
          <FormError id="password-error" message={errors.password?.message} />
        </div>

        <button
          type="submit"
          className={`${shop.btn} ${shop.btnGold} ${shop.btnLg} ${shop.btnBlock}`}
          disabled={isSubmitting}
        >
          {isSubmitting ? loginCopy.submitting : loginCopy.submit}
        </button>
      </form>

      <p className={a.switch}>
        {loginCopy.noAccount}{' '}
        <Link href="/register" className={shop.link}>
          {loginCopy.createAccount}
        </Link>
      </p>
    </>
  );
}
