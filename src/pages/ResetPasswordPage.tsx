import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../app/AuthContext';
import { AuthLayout } from '../components/auth/AuthLayout';
import { evaluatePasswordStrength, PasswordStrength } from '../components/auth/PasswordStrength';
import { Button, inputClass, labelClass } from '../components/ui/primitives';

export const ResetPasswordPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { verifyResetToken, confirmReset } = useAuth();
  const oobCode = params.get('oobCode') || '';

  const [checking, setChecking] = useState(Boolean(oobCode));
  const [targetEmail, setTargetEmail] = useState<string | null>(null);
  const [tokenError, setTokenError] = useState<string | null>(
    oobCode ? null : 'This password reset link is missing a valid verification token. Request a new link from Forgot Password.'
  );

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!oobCode) return;
    let active = true;
    setChecking(true);
    verifyResetToken(oobCode)
      .then((email) => {
        if (!active) return;
        setTargetEmail(email);
        setTokenError(null);
      })
      .catch((err) => {
        if (!active) return;
        setTokenError(err instanceof Error ? err.message : 'This reset link is invalid or expired.');
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [oobCode, verifyResetToken]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const strength = evaluatePasswordStrength(password);
    if (!strength.valid) {
      setSubmitError('Choose a stronger password: at least 8 characters with uppercase, lowercase, and a number.');
      return;
    }
    if (password !== confirmPassword) {
      setSubmitError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await confirmReset(oobCode, password);
      setDone(true);
      window.setTimeout(() => {
        navigate('/login', { replace: true, state: { resetSuccess: true } });
      }, 1800);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to update password right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Set a new password"
      subtitle={
        targetEmail
          ? `Choose a strong new password for ${targetEmail}.`
          : 'Verify your reset link and set a secure new password.'
      }
      footer={
        <Link to="/login" className="font-medium text-cyan-300 hover:text-cyan-200 transition-colors">
          Return to sign in
        </Link>
      }
    >
      {checking ? (
        <div className="py-10 flex flex-col items-center gap-3 text-slate-400 text-sm">
          <Loader2 className="h-6 w-6 animate-spin text-cyan-300" />
          <span>Verifying reset link...</span>
        </div>
      ) : tokenError ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-rose-300 shrink-0 mt-0.5" />
            <p className="text-xs text-rose-200 leading-relaxed">{tokenError}</p>
          </div>
          <Link to="/forgot-password" className="block">
            <Button variant="secondary" className="w-full">
              Request a New Reset Link
            </Button>
          </Link>
        </div>
      ) : done ? (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-300 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-emerald-200">Password updated</p>
            <p className="text-xs text-slate-300">Redirecting you to sign in...</p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="reset-password" className={labelClass}>
              New password
            </label>
            <div className="relative">
              <input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter a strong new password"
                className={`${inputClass} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <PasswordStrength password={password} />
          </div>

          <div>
            <label htmlFor="reset-confirm" className={labelClass}>
              Confirm new password
            </label>
            <input
              id="reset-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
              className={inputClass}
            />
          </div>

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          <Button type="submit" loading={submitting} className="w-full" size="lg">
            {submitting ? 'Updating password...' : 'Update Password'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};
