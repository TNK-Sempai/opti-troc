import type { Metadata } from 'next';
import { signupCopy } from '@/lib/copy/auth';
import { RegisterForm } from './RegisterForm';

export const metadata: Metadata = {
  title: signupCopy.metaTitle,
};

export default function RegisterPage() {
  return <RegisterForm />;
}
