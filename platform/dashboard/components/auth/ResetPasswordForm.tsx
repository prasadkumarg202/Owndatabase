'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, tokens } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ErrorBox } from '@/components/ui/Card';

export function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError('Password must be at least 8 characters');
    if (password !== confirm) return setError('The two passwords do not match');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      tokens.clear(); // every old session was signed out on the server
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  if (!/^[0-9a-f]{64}$/.test(token)) {
    return (
      <div className="space-y-4">
        <h1 className="text-lg font-semibold text-gray-900">This link doesn&apos;t work</h1>
        <p className="text-sm text-gray-600">The reset link is incomplete. Open it straight from the email, or ask for a new one.</p>
        <Link href="/forgot-password" className="block text-center text-sm font-medium text-blue-600 hover:underline">Get a new reset link</Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="space-y-4">
        <h1 className="text-lg font-semibold text-gray-900">Password changed</h1>
        <p className="text-sm text-gray-600">Your new password is set, and any other devices have been signed out.</p>
        <Button type="button" className="w-full" onClick={() => router.push('/login')}>Sign in</Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <h1 className="text-lg font-semibold text-gray-900">Choose a new password</h1>
      <ErrorBox error={error ? new Error(error) : null} />
      {error?.includes('expired') && (
        <Link href="/forgot-password" className="block text-sm font-medium text-blue-600 hover:underline">Get a new reset link</Link>
      )}
      <Input label="New password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" hint="At least 8 characters" required autoFocus />
      <Input label="Confirm new password" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
      <Button type="submit" loading={loading} className="w-full">Save new password</Button>
    </form>
  );
}
