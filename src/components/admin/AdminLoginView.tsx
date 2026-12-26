import { FormEvent, useState } from 'react';
import { AlertCircle, ArrowLeft, ChevronDown, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { RouteState } from '../../types/content';
import { BRAND_LOGO_FULL, BRAND_TAGLINE } from '../../utils/seo';

interface AdminLoginViewProps {
  onNavigate: (next: RouteState) => void;
}

export function AdminLoginView({ onNavigate }: AdminLoginViewProps) {
  const {
    user,
    isAdmin,
    adminCheckLoading,
    authError,
    signInWithEmail,
    signInWithGoogle,
    signOutAdmin,
    clearError,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    try {
      await signInWithEmail(email, password);
    } catch {
      // Error surfaced via authError
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch {
      // Error surfaced via authError
    } finally {
      setSubmitting(false);
    }
  };

  if (user && !adminCheckLoading && !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy-50 px-4 py-12">
        <div className="animate-page-enter w-full max-w-md border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mb-6 flex justify-center border-b border-slate-100 pb-5">
            <img
              src={BRAND_LOGO_FULL}
              alt="Edutech Consult logo"
              className="h-16 w-auto object-contain"
            />
          </div>
          <div className="mb-4 inline-flex h-11 w-11 items-center justify-center bg-red-50 text-red-700">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-navy-900">Access Restricted</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            You are signed in as <span className="font-semibold text-navy-900">{user.email}</span>, which is not
            authorized to access the Edutech Consult administrator dashboard.
          </p>
          {!user.emailVerified && (
            <p className="mt-3 border border-gold-200 bg-gold-50 p-3 text-xs text-navy-900">
              Your email address is not verified yet. Please verify it before attempting administrator sign-in.
            </p>
          )}
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={signOutAdmin}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 bg-navy-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-navy-800"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-navy-900"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Return to Public Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-navy-50 px-4 py-12">
      <div className="animate-page-enter w-full max-w-md border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center border-b border-slate-100 pb-6 text-center">
          <img
            src={BRAND_LOGO_FULL}
            alt="Edutech Consult logo"
            className="h-16 w-auto max-w-[230px] object-contain"
          />
          <p className="mt-2 text-xs font-medium text-navy-800">{BRAND_TAGLINE}</p>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-gold-700">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Protected Portal</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'home' })}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 transition-colors hover:text-navy-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to site
          </button>
        </div>

        <h1 className="mt-2 font-serif text-3xl font-bold text-navy-900">Administrator Sign In</h1>
        <p className="mt-2 text-sm text-slate-600">
          Authorized Edutech Consult administrators only. Public registration is disabled.
        </p>

        {authError && (
          <div role="alert" className="mt-5 flex items-start gap-2 border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{authError}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={submitting}
          className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2.5 bg-brand-green px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-brand-green-dark active:scale-[0.98] disabled:opacity-60"
        >
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          {submitting ? 'Opening Google Sign-In...' : 'Continue with Google'}
        </button>

        <p className="mt-3 text-center text-xs text-slate-500">
          Use your authorized administrator Google account. If a popup is blocked, allow popups for this site or open this page in a new tab.
        </p>

        <div className="mt-6 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={() => setShowEmailForm((prev) => !prev)}
            aria-expanded={showEmailForm}
            className="flex w-full items-center justify-between text-xs font-semibold text-slate-600 transition-colors hover:text-navy-900"
          >
            <span>Sign in with email &amp; password (if enabled)</span>
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-150 ${showEmailForm ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          {showEmailForm && (
            <form onSubmit={handleEmailSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="admin-email" className="mb-1.5 block text-xs font-semibold text-slate-800">
                  Administrator Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (authError) clearError();
                  }}
                  placeholder="name@edutechconsult.ng"
                  className="h-11 w-full border border-slate-300 bg-white px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="mb-1.5 block text-xs font-semibold text-slate-800">
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (authError) clearError();
                  }}
                  placeholder="Enter password"
                  className="h-11 w-full border border-slate-300 bg-white px-3.5 text-sm focus:border-navy-900 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-[44px] w-full items-center justify-center bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-navy-800 active:scale-[0.98] disabled:opacity-60"
              >
                {submitting ? 'Signing in...' : 'Sign In with Email'}
              </button>
            </form>
          )}
        </div>

        <p className="mt-5 text-center text-xs leading-relaxed text-slate-500">
          Access is verified server-side by Firebase Authentication and Firestore/Storage security rules.
        </p>
      </div>
    </div>
  );
}

