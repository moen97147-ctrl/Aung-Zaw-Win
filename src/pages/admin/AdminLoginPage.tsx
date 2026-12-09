import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound, Loader2, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { BrandLogo } from '../../components/BrandLogo';
import { SeoHead } from '../../components/SeoHead';
import { MAIN_ADMIN_EMAIL } from '../../lib/firebase';

export function AdminLoginPage() {
  const { user, isAdmin, signInWithGoogle, signInWithEmail, resetAdminPassword, logout, siteSettings } = useApp();
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [email, setEmail] = useState(MAIN_ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') {
      return 'Email/Password sign-in is not yet enabled in Firebase Console. Use "Sign in with Google" above, or enable Email/Password under Firebase Console → Authentication → Sign-in method.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Invalid administrator email or password.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Sign-in window was closed before completing authentication.';
    }
    if (code === 'auth/popup-blocked') {
      return 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many failed attempts. Please wait a few minutes before trying again.';
    }
    if (code === 'auth/invalid-email') {
      return 'Please enter a valid email address.';
    }
    return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  };

  const handleGoogle = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!email.trim()) {
      setError('Administrator email is required.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'reset') {
        await resetAdminPassword(email);
        setNotice('If an administrator account exists for this email, a password reset link has been sent.');
      } else {
        if (!password) {
          setError('Password is required.');
          setBusy(false);
          return;
        }
        await signInWithEmail(email, password);
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  // Signed in with a non-authorized account (or unverified email)
  if (user && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex flex-col justify-center items-center px-4 py-12">
        <SeoHead title="Restricted Access – XING TAI Admin" description="Main administrator portal." />
        <div className="w-full max-w-md rounded-lg border border-[#E2E8F0] bg-white p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <BrandLogo logoUrl={siteSettings.logoUrl} />
            <ShieldAlert className="w-6 h-6 text-red-600" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-xl font-bold text-[#102D50]">Unauthorized Account</h1>
            <p className="text-sm text-[#475569] leading-relaxed">
              Signed in as <span className="font-mono text-[#102D50]">{user.email || 'unknown account'}</span>
              {!user.emailVerified ? ' (email not verified)' : ''}.
            </p>
            <p className="text-sm text-[#475569] leading-relaxed">
              This portal is restricted strictly to the single verified Main Administrator account for XING TAI Solar
              Service Center. Public or staff registration is permanently disabled.
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => void logout()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#102D50] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B203A]"
            >
              <LogOut className="w-4 h-4" />
              Sign Out & Switch Account
            </button>
            <Link
              to="/"
              className="w-full inline-flex items-center justify-center gap-2 rounded-md border border-[#CBD5E1] px-4 py-2.5 text-sm font-medium text-[#102D50] hover:bg-[#F5F7FA]"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col justify-center items-center px-4 py-12">
      <SeoHead title="Admin Sign In – XING TAI Solar Service Center" description="Main administrator portal." />

      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#102D50]">
            <ArrowLeft className="w-4 h-4" />
            Back to Website
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#102D50]/70">
            <ShieldCheck className="w-4 h-4 text-[#2391FF]" />
            Single-Admin Portal
          </span>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 shadow-sm space-y-6">
          <div className="space-y-3">
            <BrandLogo logoUrl={siteSettings.logoUrl} />
            <div>
              <h1 className="font-display text-2xl font-bold text-[#102D50] tracking-tight">
                {mode === 'login' ? 'Administrator Sign In' : 'Reset Admin Password'}
              </h1>
              <p className="mt-1 text-sm text-[#475569]">
                Authorized access for the single main administrator (<span className="font-mono text-xs">{MAIN_ADMIN_EMAIL}</span>).
              </p>
            </div>
          </div>

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed">
              {error}
            </div>
          )}

          {notice && (
            <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 leading-relaxed">
              {notice}
            </div>
          )}

          {mode === 'login' && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogle()}
                className="w-full inline-flex items-center justify-center gap-2.5 rounded-md bg-[#2391FF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#197DE2] transition disabled:opacity-60"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Sign in with Google
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[#E2E8F0]" />
                <span className="mx-3 shrink text-xs text-[#64748B]">or email &amp; password</span>
                <div className="flex-grow border-t border-[#E2E8F0]" />
              </div>
            </>
          )}

          <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80">
                Administrator Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
              />
            </div>

            {mode === 'login' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="admin-password" className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setError('');
                      setNotice('');
                    }}
                    className="text-xs font-medium text-[#2391FF] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#102D50] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B203A] transition disabled:opacity-60"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              {mode === 'login' ? 'Sign In with Email' : 'Send Password Reset Email'}
            </button>

            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setNotice('');
                }}
                className="w-full text-center text-xs font-medium text-[#475569] hover:text-[#102D50]"
              >
                Back to Sign In
              </button>
            )}
          </form>

          <div className="border-t border-[#E2E8F0] pt-4 text-[11px] text-[#64748B] leading-relaxed">
            Public administrator registration is disabled. All database writes are verified server-side by Cloud
            Firestore security rules.
          </div>
        </div>
      </div>
    </div>
  );
}
