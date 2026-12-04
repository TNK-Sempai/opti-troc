import { z } from 'zod'

/*
 * Les messages des schémas sont des codes stables (validation.<code> dans
 * messages/<langue>.json), traduits à l'affichage : FormError et
 * useErrorText côté interface, getErrorText côté serveur.
 */

// Schéma d'inscription simple
export const simpleRegistrationSchema = z.object({
  email: z.string().email('emailInvalid'),
  password: z.string()
    .min(8, 'passwordMin')
    .regex(/[A-Z]/, 'passwordUppercase')
    .regex(/[0-9]/, 'passwordDigit'),
  confirmPassword: z.string(),
  civility: z.enum(['mr', 'mrs'], {
    required_error: 'civilityRequired',
  }),
  firstName: z.string().min(2, 'firstNameRequired'),
  lastName: z.string().min(2, 'lastNameRequired'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'passwordMismatch',
  path: ['confirmPassword'],
})

export type SimpleRegistrationForm = z.infer<typeof simpleRegistrationSchema>

// Schémas pour l'onboarding (après inscription)

// Étape 1 : Informations entreprise
export const onboardingCompanySchema = z.object({
  companyName: z.string().min(2, 'companyNameMin'),
  country: z.enum(['BE', 'NL', 'LU', 'FR'], {
    required_error: 'countryRequired',
  }),
  companyNumber: z.string().min(5, 'companyNumberInvalid'),
  vatNumber: z.string()
    .min(5, 'vatInvalid')
    .regex(/^[A-Z]{2}/, 'vatCountryPrefix'),
  phone: z.string()
    .min(10, 'phoneInvalid')
    .regex(/^[+]?[0-9\s-]+$/, 'phoneFormat'),
  officialDocument: z.instanceof(File, {
    message: 'documentRequired',
  }).refine((file) => file.size <= 5000000, 'fileTooLarge')
    .refine(
      (file) => ['application/pdf', 'image/jpeg', 'image/png'].includes(file.type),
      'documentFormat'
    ),
})

// Étape 2 : Informations boutique
export const onboardingShopSchema = z.object({
  shopAddress: z.string().min(5, 'addressRequired'),
  city: z.string().min(2, 'cityRequired'),
  postalCode: z.string().min(4, 'postalCodeRequired'),
  openingHours: z.array(z.object({
    day: z.string().min(1, 'dayRequired'),
    hours: z.string().min(1, 'hoursRequired'),
  })).optional(),
  logo: z.instanceof(File, {
    message: 'logoRequired',
  }).refine((file) => file.size <= 5000000, 'fileTooLarge')
    .refine(
      (file) => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type),
      'imageFormat'
    ),
  shopPhotos: z.array(z.instanceof(File))
    .max(3, 'photosMax')
    .optional()
    .refine(
      (files) => !files || files.every((file) => file.size <= 5000000),
      'photoTooLarge'
    )
    .refine(
      (files) => !files || files.every((file) => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)),
      'imageFormat'
    ),
})

// Schéma de connexion
export const loginSchema = z.object({
  email: z.string().email('emailInvalid'),
  password: z.string().min(1, 'passwordRequired'),
})

export type LoginForm = z.infer<typeof loginSchema>

export type OnboardingCompanyForm = z.infer<typeof onboardingCompanySchema>
export type OnboardingShopForm = z.infer<typeof onboardingShopSchema>

// Mot de passe oublié : e-mail seul (même règle que la connexion).
export const forgotPasswordSchema = z.object({
  email: z.string().email('emailInvalid'),
})

export type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>

// Nouveau mot de passe : mêmes règles que l'inscription.
export const resetPasswordSchema = z.object({
  password: z.string()
    .min(8, 'passwordMin')
    .regex(/[A-Z]/, 'passwordUppercase')
    .regex(/[0-9]/, 'passwordDigit'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'passwordMismatch',
  path: ['confirmPassword'],
})

export type ResetPasswordForm = z.infer<typeof resetPasswordSchema>
