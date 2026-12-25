import { FormEvent, useState } from 'react';
import { AlertCircle, ArrowLeft, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { RouteState } from '../../types/content';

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
      <div className="flex min-h-[75vh] items-center justify-center bg-navy-50/70 px-4 py-12">
        <div className="w-full max-w-md border border-slate-200 bg-white p-8 shadow-sm">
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
              Your email address is not verified yet. Please verify it before attempting admin login.
            </p>
          )}
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={signOutAdmin}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-navy-900"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Return to Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center bg-navy-50/70 px-4 py-12">
      <div className="w-full max-w-md border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <div className="inline-flex h-10 w-10 items-center justify-center bg-navy-900 text-gold-400">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'home' })}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-navy-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to site
          </button>
        </div>

        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-gold-700">Protected Workspace</p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-navy-900">Admin Sign In</h1>
        <p className="mt-2 text-sm text-slate-600">
          Sign in with an authorized Edutech Consult administrator account to manage articles, enquiries, and site
          settings.
        </p>

        {authError && (
          <div role="alert" className="mt-5 flex items-start gap-2 border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{authError}</span>
          </div>
        )}

        <form onSubmit={handleEmailSubmit} className="mt-6 space-y-4">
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
            className="flex min-h-[44px] w-full items-center justify-center bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign In with Email'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
          <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />
          <span>or</span>
          <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={submitting}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 transition-colors hover:border-navy-900 hover:bg-slate-50 disabled:opacity-60"
        >
          <ShieldCheck className="h-4 w-4 text-gold-700" aria-hidden="true" />
          Continue with Google
        </button>

        <p className="mt-5 text-xs leading-relaxed text-slate-500">
          Using Email/Password for the first time? Enable the Email/Password provider inside Firebase Console under
          Authentication → Sign-in method.
        </p>
      </div>
    </div>
  );
}
