import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../lib/api';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const email = params.get('email') || '';
  const token = params.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await apiRequest('/auth/password/reset', {
        method: 'POST',
        body: JSON.stringify({ email, token, newPassword }),
      });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFAF8] p-4">
      <div className="w-full max-w-[460px] rounded-[24px] border border-[#E2E0E6] bg-white p-8 shadow-elevation-md">
        {done ? (
          <div className="text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <h1 className="mt-4 text-[20px] font-semibold text-[#18171D]">Password updated</h1>
            <p className="mt-1 text-[14px] text-[#5F5F69]">
              You can now sign in with your new password.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex h-[46px] w-full items-center justify-center rounded-[10px] bg-[#18171D] text-[14px] font-semibold text-white"
            >
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <h1 className="text-[20px] font-semibold text-[#18171D]">Set a new password</h1>
            <p className="text-[13px] text-[#5F5F69]">Account: {email || 'Unknown'}</p>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New strong password"
              className="h-[52px] w-full rounded-[10px] border border-[#E2E0E6] px-4 text-[14px] outline-none focus:border-[#18171D]"
            />
            {error && <p className="text-[13px] text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={busy || !newPassword}
              className="h-[46px] w-full rounded-[10px] bg-[#18171D] text-[14px] font-semibold text-white"
            >
              {busy ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
