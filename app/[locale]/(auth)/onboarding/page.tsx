import type { Metadata } from 'next'
import { getCopy } from '@/i18n/server'
import { OnboardingForm } from './OnboardingForm'

export async function generateMetadata(): Promise<Metadata> {
  const { onboardingCopy } = await getCopy('auth')
  return { title: onboardingCopy.metaTitle }
}

export default function OnboardingPage() {
  return <OnboardingForm />
}
