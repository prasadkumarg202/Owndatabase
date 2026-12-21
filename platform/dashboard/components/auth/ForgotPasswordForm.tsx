'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ErrorBox } from '@/components/ui/Card';

export function ForgotPasswordForm() {
  const params = useSearchParams();
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Please enter a valid email');
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="space-y-4">
        <h1 className="text-lg font-semibold text-gray-900">Check your inbox</h1>
        <p className="text-sm text-gray-600">
          If <span className="font-medium text-gray-900">{email}</span> has an AapStack account, we&apos;ve sent it a link to choose a new password.
          The link works once and expires in 1 hour.
        </p>
        <p className="text-sm text-gray-500">Nothing there after a few minutes? Look in spam, or{' '}
          <button type="button" className="font-medium text-blue-600 hover:underline" onClick={() => setSent(false)}>send it again</button>.
        </p>
        <Link href="/login" className="block text-center text-sm font-medium text-blue-600 hover:underline">Back to sign in</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <h1 className="text-lg font-semibold text-gray-900">Forgot your password?</h1>
        <p className="mt-1 text-sm text-gray-500">Enter your account email and we&apos;ll send you a link to set a new one.</p>
      </div>
      <ErrorBox error={error ? new Error(error) : null} />
      <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" required autoFocus />
      <Button type="submit" loading={loading} className="w-full">Email me a reset link</Button>
      <p className="text-center text-sm text-gray-500">
        Remembered it? <Link href="/login" className="font-medium text-blue-600 hover:underline">Sign in</Link>
      </p>
    </form>
  );
}
