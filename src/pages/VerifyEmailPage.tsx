import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Mail, RefreshCw } from 'lucide-react';
import { useAuth } from '../app/AuthContext';
import { useCareerBridge } from '../app/CareerBridgeContext';
import { AuthLayout } from '../components/auth/AuthLayout';
import { Button } from '../components/ui/primitives';

export const VerifyEmailPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, authReady, applyEmailVerifyCode, resendVerificationEmail, refreshUser, logout } = useAuth();
  const { state } = useCareerBridge();

  const mode = params.get('mode');
  const oobCode = params.get('oobCode');

  const [verifyingCode, setVerifyingCode] = useState(Boolean(mode === 'verifyEmail' && oobCode));
  const [codeVerified, setCodeVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Redirect resetPassword links hitting the default action URL
  useEffect(() => {
    if (mode === 'resetPassword' && oobCode) {
      navigate(`/reset-password?oobCode=${encodeURIComponent(oobCode)}`, { replace: true });
    }
  }, [mode, oobCode, navigate]);

  // Apply email verification code from link
  useEffect(() => {
    if (mode !== 'verifyEmail' || !oobCode) return;
    let active = true;
    setVerifyingCode(true);
    setError(null);

    applyEmailVerifyCode(oobCode)
      .then(() => {
        if (!active) return;
        setCodeVerified(true);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Verification link is invalid or expired.');
      })
      .finally(() => {
        if (active) setVerifyingCode(false);
      });

    return () => {
      active = false;
    };
  }, [mode, oobCode, applyEmailVerifyCode]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const isVerified = codeVerified || Boolean(user?.emailVerified);
  const continueDestination = state.profile.onboardingCompleted ? '/app/dashboard' : '/app/onboarding';

  const handleResend = async () => {
    setError(null);
    setInfo(null);
    setResending(true);
    try {
      await resendVerificationEmail();
      setInfo('Verification email sent. Check your inbox and spam folder.');
      setCooldown(45);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send verification email.');
    } finally {
      setResending(false);
    }
  };

  const handleRefresh = async () => {
    setError(null);
    setInfo(null);
    setRefreshing(true);
    try {
      const ok = await refreshUser();
      if (ok) {
        setCodeVerified(true);
      } else {
        setInfo('Email is not verified yet. Click the link in your inbox, then refresh again.');
      }
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <AuthLayout
      title={isVerified ? 'Email verified' : 'Verify your email'}
      subtitle={
        isVerified
          ? 'Your email address is confirmed. You are ready to continue to CareerBridge.'
          : user?.email
            ? `We sent a verification link to ${user.email}.`
            : 'Confirm your email address using the link we sent to your inbox.'
      }
      footer={
        user ? (
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
            className="text-sm text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          >
            Sign out and switch account
          </button>
        ) : (
          <Link to="/login" className="font-medium text-cyan-300 hover:text-cyan-200 transition-colors">
            Back to sign in
          </Link>
        )
      }
    >
      {verifyingCode || !authReady ? (
        <div className="py-10 flex flex-col items-center gap-3 text-slate-400 text-sm">
          <Loader2 className="h-6 w-6 animate-spin text-cyan-300" />
          <span>Verifying your email link...</span>
        </div>
      ) : isVerified ? (
        <div className="space-y-5">
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-300 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-emerald-200">Account confirmed</p>
              <p className="text-xs text-slate-300 leading-relaxed">
                Your CareerBridge email address is verified and synced with your personal account.
              </p>
            </div>
          </div>

          <Link to={user ? continueDestination : '/login'} className="block">
            <Button className="w-full" size="lg">
              {user
                ? state.profile.onboardingCompleted
                  ? 'Go to Dashboard'
                  : 'Continue to Onboarding'
                : 'Sign In to Continue'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-blue-500/25 bg-blue-500/10 p-4 flex items-start gap-3">
            <Mail className="h-5 w-5 text-cyan-300 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-300 leading-relaxed">
              Open the verification email from CareerBridge and click the confirmation link. If you don&apos;t see it, check spam or request a fresh link below.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2.5 text-xs text-cyan-200">
              {info}
            </div>
          )}

          {user && (
            <div className="space-y-2.5">
              <Button onClick={handleRefresh} loading={refreshing} className="w-full" size="lg">
                <RefreshCw className="h-4 w-4" />
                I&apos;ve Verified — Refresh Status
              </Button>
              <Button
                variant="secondary"
                onClick={handleResend}
                loading={resending}
                disabled={cooldown > 0}
                className="w-full"
              >
                {cooldown > 0 ? `Resend available in ${cooldown}s` : 'Resend Verification Email'}
              </Button>
              <Button
                variant="ghost"
                onClick={() => navigate(continueDestination)}
                className="w-full text-slate-400 hover:text-slate-200"
              >
                Continue to {state.profile.onboardingCompleted ? 'Dashboard' : 'Onboarding'} for now
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          )}

          {!user && (
            <Link to="/login" className="block">
              <Button className="w-full" size="lg">
                Sign In to Request New Link
              </Button>
            </Link>
          )}
        </div>
      )}
    </AuthLayout>
  );
};
