'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from '@/i18n/navigation';
import { simpleRegistrationSchema, type SimpleRegistrationForm } from '@/lib/validations/auth';
import { useCopy } from '@/i18n/use-copy';
import { useErrorText } from '@/i18n/use-error-text';
import { AlertBox, AuthIcon, FormError, SignupShell } from '@/components/auth/AuthParts';
import shop from '@/components/shop/shop.module.css';
import a from '@/components/auth/auth.module.css';
import { registerSimple } from './simple-actions';
import { readSignupRef } from '@/components/SignupRefCapture';
import { newEventId, track } from '@/lib/analytics';

export function RegisterForm() {
  const router = useRouter();
  const { authCommon, registerCopy } = useCopy('auth');
  const errorText = useErrorText();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<SimpleRegistrationForm>({
    resolver: zodResolver(simpleRegistrationSchema),
  });
  const errors = form.formState.errors;
  const civility = form.watch('civility');

  const onSubmit = async (data: SimpleRegistrationForm) => {
    setIsSubmitting(true);
    setError(null);

    try {
      // Même event_id pour sign_up (navigateur) et CompleteRegistration (serveur).
      const eventId = newEventId();
      // Source du salon (?ref=), gardée dans l'onglet ; contrôlée côté serveur.
      const result = await registerSimple(data, readSignupRef(), eventId);

      if (!result.success) {
        throw new Error(result.error);
      }

      // Mesure (si consentement) : compte créé.
      track('sign_up', {}, eventId);

      // Redirection vers l'onboarding
      router.push('/onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'generic');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = (invalid: boolean) => `${shop.input} ${a.input} ${invalid ? a.inputInvalid : ''}`;
  const describe = (invalid: boolean, id: string) => ({
    'aria-invalid': invalid ? true : undefined,
    'aria-describedby': invalid ? id : undefined,
  });

  return (
    <SignupShell step={1} title={registerCopy.title} showLogin>
      <form onSubmit={form.handleSubmit(onSubmit)} className={a.form} noValidate>
        {error && <AlertBox>{errorText(error)}</AlertBox>}

        {/* Mêmes valeurs qu'avant (mrs, mr), posées par setValue comme l'ancien
            Select : tant que rien n'est choisi, la valeur reste undefined. */}
        <fieldset className={a.field} aria-describedby={errors.civility ? 'civility-error' : undefined}>
          <legend className={a.label}>{registerCopy.civility}</legend>
          <div className={`${a.seg} ${a.afterLegend}`}>
            {registerCopy.civilities.map((option) => (
              <label key={option.value} className={a.segOption}>
                <input
                  type="radio"
                  name="civility"
                  value={option.value}
                  checked={civility === option.value}
                  onChange={() => form.setValue('civility', option.value as SimpleRegistrationForm['civility'], { shouldValidate: !!errors.civility })}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
          <FormError id="civility-error" message={errors.civility?.message} />
        </fieldset>

        <div className={a.row2}>
          <div className={a.field}>
            <label htmlFor="firstName" className={a.label}>
              {registerCopy.firstName}
            </label>
            <input
              id="firstName"
              className={inputClass(!!errors.firstName)}
              placeholder={registerCopy.firstNamePlaceholder}
              autoComplete="given-name"
              {...describe(!!errors.firstName, 'firstName-error')}
              {...form.register('firstName')}
            />
            <FormError id="firstName-error" message={errors.firstName?.message} />
          </div>
          <div className={a.field}>
            <label htmlFor="lastName" className={a.label}>
              {registerCopy.lastName}
            </label>
            <input
              id="lastName"
              className={inputClass(!!errors.lastName)}
              placeholder={registerCopy.lastNamePlaceholder}
              autoComplete="family-name"
              {...describe(!!errors.lastName, 'lastName-error')}
              {...form.register('lastName')}
            />
            <FormError id="lastName-error" message={errors.lastName?.message} />
          </div>
        </div>

        <div className={a.field}>
          <label htmlFor="email" className={a.label}>
            {registerCopy.email}
          </label>
          <input
            id="email"
            type="email"
            className={inputClass(!!errors.email)}
            placeholder={registerCopy.emailPlaceholder}
            autoComplete="email"
            {...describe(!!errors.email, 'email-error')}
            {...form.register('email')}
          />
          <FormError id="email-error" message={errors.email?.message} />
        </div>

        <div className={a.field}>
          <label htmlFor="password" className={a.label}>
            {registerCopy.password}
          </label>
          <input
            id="password"
            type="password"
            className={inputClass(!!errors.password)}
            placeholder="••••••••"
            autoComplete="new-password"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? 'password-hint password-error' : 'password-hint'}
            {...form.register('password')}
          />
          <p id="password-hint" className={a.hint}>
            {registerCopy.passwordHint}
          </p>
          <FormError id="password-error" message={errors.password?.message} />
        </div>

        <div className={a.field}>
          <label htmlFor="confirmPassword" className={a.label}>
            {registerCopy.confirmPassword}
          </label>
          <input
            id="confirmPassword"
            type="password"
            className={inputClass(!!errors.confirmPassword)}
            placeholder="••••••••"
            autoComplete="new-password"
            {...describe(!!errors.confirmPassword, 'confirmPassword-error')}
            {...form.register('confirmPassword')}
          />
          <FormError id="confirmPassword-error" message={errors.confirmPassword?.message} />
        </div>

        <div className={`${a.actions} ${a.actionsEnd}`}>
          <button type="submit" className={`${shop.btn} ${shop.btnGold}`} disabled={isSubmitting}>
            {isSubmitting ? registerCopy.submitting : authCommon.next}
            {!isSubmitting && <AuthIcon name="chevronRight" small />}
          </button>
        </div>
      </form>
    </SignupShell>
  );
}
