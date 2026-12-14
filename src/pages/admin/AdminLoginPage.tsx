import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Database,
  KeyRound,
  Loader2,
  LogOut,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { BrandLogo } from '../../components/BrandLogo';
import { SeoHead } from '../../components/SeoHead';
import {
  apiRequest,
  ApiError,
  isBackendUnavailableError,
  MAIN_ADMIN_EMAIL,
  type AuthStatusInfo,
} from '../../lib/apiClient';

export function AdminLoginPage() {
  const { user, isAdmin, signInWithEmail, setupInitialAdmin, logout, siteSettings } = useApp();
  const [statusLoading, setStatusLoading] = useState(true);
  const [authStatus, setAuthStatus] = useState<AuthStatusInfo>({
    configured: true,
    dbConnected: true,
    needsSetup: false,
    adminEmail: MAIN_ADMIN_EMAIL,
    previewMode: false,
  });

  const [email, setEmail] = useState(MAIN_ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest<AuthStatusInfo>('/api/auth/status')
      .then((res) => {
        if (!active) return;
        setAuthStatus({ ...res, previewMode: false });
        if (res.adminEmail) {
          setEmail(res.adminEmail);
        }
      })
      .catch((err) => {
        if (!active) return;
        if (isBackendUnavailableError(err)) {
          setAuthStatus({
            configured: false,
            dbConnected: false,
            needsSetup: false,
            adminEmail: MAIN_ADMIN_EMAIL,
            previewMode: true,
          });
        } else {
          setAuthStatus({
            configured: false,
            dbConnected: false,
            needsSetup: false,
            adminEmail: MAIN_ADMIN_EMAIL,
            previewMode: false,
          });
        }
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const mapAuthError = (err: unknown): string => {
    if (isBackendUnavailableError(err)) {
      return 'PHP & MySQL API endpoints are only active once deployed to your z.com hosting server (public_html).';
    }
    if (err instanceof ApiError) {
      if (err.code === 'INVALID_CREDENTIALS') {
        return 'Invalid administrator email or password.';
      }
      if (err.code === 'DB_NOT_CONFIGURED' || err.code === 'DB_CONNECTION_FAILED') {
        return err.message;
      }
      return err.message;
    }
    return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!email.trim()) {
      setError('Administrator email is required.');
      return;
    }
    if (!password) {
      setError('Password is required.');
      return;
    }

    if (authStatus.needsSetup) {
      if (password.length < 8) {
        setError('Please choose a strong password with at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setBusy(true);
    try {
      if (authStatus.needsSetup) {
        await setupInitialAdmin(email, password);
        setNotice('Main administrator password saved securely to MySQL.');
      } else {
        await signInWithEmail(email, password);
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  if (user && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex flex-col justify-center items-center px-4 py-8 sm:py-12">
        <SeoHead title="Restricted Access – XING TAI Admin" description="Main administrator portal." />
        <div className="w-full max-w-md rounded-lg border border-[#E2E8F0] bg-white p-5 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between gap-2">
            <BrandLogo logoUrl={siteSettings.logoUrl} />
            <ShieldAlert className="w-6 h-6 text-red-600 shrink-0" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-xl font-bold text-[#102D50]">Unauthorized Account</h1>
            <p className="text-sm text-[#475569] leading-relaxed break-words">
              Signed in as <span className="font-mono text-[#102D50] break-all">{user.email || 'unknown account'}</span>.
            </p>
            <p className="text-sm text-[#475569] leading-relaxed">
              This portal is restricted strictly to the single verified Main Administrator account for XING TAI Solar
              Service Center. Public registration is disabled.
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => void logout()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#102D50] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B203A]"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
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
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col justify-center items-center px-4 py-8 sm:py-12">
      <SeoHead title="Admin Sign In – XING TAI Solar Service Center" description="Main administrator portal." />

      <div className="w-full max-w-md space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#102D50]">
            <ArrowLeft className="w-4 h-4 shrink-0" />
            Back to Website
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#102D50]/70">
            <ShieldCheck className="w-4 h-4 text-[#2391FF] shrink-0" />
            Single-Admin Portal
          </span>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-3">
            <BrandLogo logoUrl={siteSettings.logoUrl} />
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#102D50] tracking-tight">
                {authStatus.needsSetup ? 'Create Main Admin Password' : 'Administrator Sign In'}
              </h1>
              <p className="mt-1 text-sm text-[#475569] break-words">
                {authStatus.needsSetup
                  ? `First-time z.com setup: create the password for ${authStatus.adminEmail}.`
                  : `Authorized access for the single main administrator (${authStatus.adminEmail}).`}
              </p>
            </div>
          </div>

          {!statusLoading && authStatus.previewMode && (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-900 leading-relaxed flex items-start gap-2.5">
              <Database className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Preview Mode:</span> PHP &amp; MySQL login becomes active after you
                upload the <span className="font-mono">dist/</span> build to your z.com <span className="font-mono">public_html</span>{' '}
                folder and add your MySQL details to <span className="font-mono">api/config.php</span>.
              </div>
            </div>
          )}

          {!statusLoading && !authStatus.previewMode && (!authStatus.configured || !authStatus.dbConnected) && (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-900 leading-relaxed flex items-start gap-2.5">
              <Database className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                MySQL database is not connected yet. Please open <span className="font-mono">api/config.php</span> in
                z.com File Manager and enter your MySQL Database Name, Username, and Password.
              </div>
            </div>
          )}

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

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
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

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80">
                {authStatus.needsSetup ? 'New Password (min 8 characters)' : 'Password'}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                minLength={authStatus.needsSetup ? 8 : undefined}
                autoComplete={authStatus.needsSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
              />
            </div>

            {authStatus.needsSetup && (
              <div className="space-y-1.5">
                <label htmlFor="admin-password-confirm" className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80">
                  Confirm Password
                </label>
                <input
                  id="admin-password-confirm"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy || statusLoading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#102D50] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B203A] transition disabled:opacity-60"
            >
              {busy || statusLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              {authStatus.needsSetup ? 'Save Admin Password & Sign In' : 'Sign In'}
            </button>
          </form>

          <div className="border-t border-[#E2E8F0] pt-4 text-[11px] text-[#64748B] leading-relaxed">
            Public administrator registration is disabled. All administrative updates and private uploads are verified
            server-side by PHP &amp; MySQL on z.com. If you forget your password, you can temporarily set{' '}
            <span className="font-mono">INITIAL_ADMIN_PASSWORD</span> inside{' '}
            <span className="font-mono">api/config.php</span>.
          </div>
        </div>
      </div>
    </div>
  );
}
