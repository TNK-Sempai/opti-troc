import type { Metadata } from 'next'
import { onboardingCopy } from '@/lib/copy/auth'
import { OnboardingForm } from './OnboardingForm'

export const metadata: Metadata = {
  title: onboardingCopy.metaTitle,
}

export default function OnboardingPage() {
  return <OnboardingForm />
}
