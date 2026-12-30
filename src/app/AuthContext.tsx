import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  applyActionCode,
  browserLocalPersistence,
  browserSessionPersistence,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile as firebaseUpdateProfile,
  verifyPasswordResetCode,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../services/firebase/config';
import { deleteAllUserData, mapAuthError } from '../services/firebase/userRepository';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  authVersion: number;
  isPasswordUser: boolean;
  isGoogleUser: boolean;
  registerWithEmail: (fullName: string, email: string, password: string, rememberMe?: boolean) => Promise<User>;
  loginWithEmail: (email: string, password: string, rememberMe?: boolean) => Promise<User>;
  loginWithGoogle: (rememberMe?: boolean) => Promise<User>;
  sendResetEmail: (email: string) => Promise<void>;
  verifyResetToken: (oobCode: string) => Promise<string>;
  confirmReset: (oobCode: string, newPassword: string) => Promise<void>;
  applyEmailVerifyCode: (oobCode: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshUser: () => Promise<boolean>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  deleteCurrentAccount: (currentPassword?: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function getContinueUrl(path: string): string {
  if (typeof window === 'undefined') return path;
  return `${window.location.origin}${path}`;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authVersion, setAuthVersion] = useState(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      setAuthVersion((v) => v + 1);
    });
    return unsubscribe;
  }, []);

  const applyPersistence = useCallback(async (rememberMe = true) => {
    await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
  }, []);

  const registerWithEmail = useCallback(
    async (fullName: string, email: string, password: string, rememberMe = true) => {
      try {
        await applyPersistence(rememberMe);
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const cleanName = fullName.trim().slice(0, 120);
        if (cleanName) {
          await firebaseUpdateProfile(cred.user, { displayName: cleanName });
        }
        await sendEmailVerification(cred.user, {
          url: getContinueUrl('/verify-email'),
        }).catch(() => {
          // Do not fail account creation if verification email send is throttled
        });
        await cred.user.reload();
        setUser(auth.currentUser);
        setAuthVersion((v) => v + 1);
        return cred.user;
      } catch (err) {
        throw new Error(mapAuthError(err));
      }
    },
    [applyPersistence]
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string, rememberMe = true) => {
      try {
        await applyPersistence(rememberMe);
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        setUser(cred.user);
        setAuthVersion((v) => v + 1);
        return cred.user;
      } catch (err) {
        throw new Error(mapAuthError(err));
      }
    },
    [applyPersistence]
  );

  const loginWithGoogle = useCallback(
    async (rememberMe = true) => {
      try {
        await applyPersistence(rememberMe);
        const cred = await signInWithPopup(auth, googleProvider);
        setUser(cred.user);
        setAuthVersion((v) => v + 1);
        return cred.user;
      } catch (err) {
        throw new Error(mapAuthError(err));
      }
    },
    [applyPersistence]
  );

  const sendResetEmail = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim(), {
        url: getContinueUrl('/login'),
      });
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      // Avoid enumerating whether an email exists in the system
      if (code === 'auth/user-not-found') return;
      throw new Error(mapAuthError(err));
    }
  }, []);

  const verifyResetToken = useCallback(async (oobCode: string) => {
    try {
      return await verifyPasswordResetCode(auth, oobCode);
    } catch (err) {
      throw new Error(mapAuthError(err));
    }
  }, []);

  const confirmReset = useCallback(async (oobCode: string, newPassword: string) => {
    try {
      await confirmPasswordReset(auth, oobCode, newPassword);
    } catch (err) {
      throw new Error(mapAuthError(err));
    }
  }, []);

  const applyEmailVerifyCode = useCallback(async (oobCode: string) => {
    try {
      await applyActionCode(auth, oobCode);
      if (auth.currentUser) {
        await auth.currentUser.reload();
        setUser(auth.currentUser);
        setAuthVersion((v) => v + 1);
      }
    } catch (err) {
      throw new Error(mapAuthError(err));
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) {
      throw new Error('Please sign in first to resend a verification email.');
    }
    try {
      await sendEmailVerification(auth.currentUser, {
        url: getContinueUrl('/verify-email'),
      });
    } catch (err) {
      throw new Error(mapAuthError(err));
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      setUser(auth.currentUser);
      setAuthVersion((v) => v + 1);
      return Boolean(auth.currentUser.emailVerified);
    } catch {
      return Boolean(auth.currentUser?.emailVerified);
    }
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const current = auth.currentUser;
    if (!current || !current.email) {
      throw new Error('You must be signed in with an email/password account to change your password.');
    }
    try {
      const cred = EmailAuthProvider.credential(current.email, currentPassword);
      await reauthenticateWithCredential(current, cred);
      await updatePassword(current, newPassword);
    } catch (err) {
      throw new Error(mapAuthError(err));
    }
  }, []);

  const deleteCurrentAccount = useCallback(async (currentPassword?: string) => {
    const current = auth.currentUser;
    if (!current) {
      throw new Error('No active account session found.');
    }

    const usesPassword = current.providerData.some((p) => p.providerId === 'password');
    const usesGoogle = current.providerData.some((p) => p.providerId === 'google.com');

    try {
      if (usesPassword && current.email) {
        if (!currentPassword) {
          throw new Error('Please enter your current password to confirm account deletion.');
        }
        const cred = EmailAuthProvider.credential(current.email, currentPassword);
        await reauthenticateWithCredential(current, cred);
      } else if (usesGoogle) {
        await reauthenticateWithPopup(current, googleProvider);
      }

      // Remove user's Firestore workspace slices & profile before removing Auth record
      await deleteAllUserData(current.uid);
      await deleteUser(current);
      setUser(null);
      setAuthVersion((v) => v + 1);
    } catch (err) {
      if (err instanceof Error && !('code' in err)) {
        throw err;
      }
      throw new Error(mapAuthError(err));
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUser(null);
    setAuthVersion((v) => v + 1);
  }, []);

  const isPasswordUser = Boolean(user?.providerData.some((p) => p.providerId === 'password'));
  const isGoogleUser = Boolean(user?.providerData.some((p) => p.providerId === 'google.com'));

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        authVersion,
        isPasswordUser,
        isGoogleUser,
        registerWithEmail,
        loginWithEmail,
        loginWithGoogle,
        sendResetEmail,
        verifyResetToken,
        confirmReset,
        applyEmailVerifyCode,
        resendVerificationEmail,
        refreshUser,
        changePassword,
        deleteCurrentAccount,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
