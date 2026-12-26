import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, db, googleProvider } from '../firebase/config';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminCheckLoading: boolean;
  authError: string | null;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err && typeof (err as { code: unknown }).code === 'string'
      ? (err as { code: string }).code
      : '';
  const message = err instanceof Error ? err.message : String(err);
  const combined = `${code} ${message}`;

  if (combined.includes('auth/invalid-credential') || combined.includes('auth/wrong-password')) {
    return 'Invalid email or password. If you usually sign in with Google, use the "Continue with Google" button above.';
  }
  if (combined.includes('auth/user-not-found')) {
    return 'No password-based admin account matches that email address. Try "Continue with Google" instead.';
  }
  if (combined.includes('auth/too-many-requests')) {
    return 'Too many failed attempts. Please wait a few minutes and try again.';
  }
  if (combined.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not enabled in Firebase Authentication. Click "Continue with Google" to sign in as admin.';
  }
  if (combined.includes('auth/popup-blocked')) {
    return 'Your browser blocked the Google sign-in popup. Allow popups for this site and click "Continue with Google" again.';
  }
  if (combined.includes('auth/popup-closed-by-user')) {
    return 'Sign-in popup was closed before completing authentication. Please try again.';
  }
  if (combined.includes('auth/cancelled-popup-request')) {
    return 'A sign-in popup was already open or cancelled. Please wait a moment and click "Continue with Google" again.';
  }
  if (combined.includes('auth/unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `This domain (${host}) is not yet authorized in Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (combined.includes('auth/web-storage-unsupported')) {
    return 'Browser storage is blocked or disabled. Enable cookies/storage or open this page directly in a new browser tab.';
  }
  if (combined.includes('auth/network-request-failed')) {
    return 'Network error while connecting to Firebase Authentication. Check your internet connection and try again.';
  }
  if (code) {
    return `Authentication failed (${code}). Please try "Continue with Google" or open /admin in a new browser tab.`;
  }
  return 'Authentication failed. Please try "Continue with Google" again.';
}

async function verifyAdminStatus(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCheckLoading, setAdminCheckLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setIsAdmin(false);
        setAdminCheckLoading(false);
        return;
      }
      setAdminCheckLoading(true);
      const allowed = await verifyAdminStatus(nextUser);
      setIsAdmin(allowed);
      setAdminCheckLoading(false);
    });
    return unsubscribe;
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const allowed = await verifyAdminStatus(cred.user);
      if (!allowed) {
        if (!cred.user.emailVerified) {
          setAuthError('Please verify your administrator email address before accessing the dashboard.');
        } else {
          setAuthError('This account is not authorized as an Edutech Consult administrator.');
        }
      }
      setIsAdmin(allowed);
    } catch (err) {
      setAuthError(mapAuthError(err));
      throw err;
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const allowed = await verifyAdminStatus(cred.user);
      if (!allowed) {
        setAuthError('This Google account is not authorized as an Edutech Consult administrator.');
      }
      setIsAdmin(allowed);
    } catch (err) {
      setAuthError(mapAuthError(err));
      throw err;
    }
  }, []);

  const signOutAdmin = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    setIsAdmin(false);
  }, []);

  const clearError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        adminCheckLoading,
        authError,
        signInWithEmail,
        signInWithGoogle,
        signOutAdmin,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
