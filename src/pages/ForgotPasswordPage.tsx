import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { useAuth } from '../app/AuthContext';
import { AuthLayout } from '../components/auth/AuthLayout';
import { Button, inputClass, labelClass } from '../components/ui/primitives';

export const ForgotPasswordPage: React.FC = () => {
  const { sendResetEmail } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      await sendResetEmail(trimmed);
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset email right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your account email and we will send a secure reset link if an account exists."
      footer={
        <Link to="/login" className="inline-flex items-center gap-1.5 font-medium text-cyan-300 hover:text-cyan-200 transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to sign in
        </Link>
      }
    >
      {submitted ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-300 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-emerald-200">Check your inbox</p>
              <p className="text-xs text-slate-300 leading-relaxed">
                If an account is registered for <span className="font-medium text-white">{email.trim()}</span>, a password reset link has been sent. Please also check your spam or junk folder.
              </p>
            </div>
          </div>

          <Button
            variant="secondary"
            className="w-full"
            onClick={() => {
              setSubmitted(false);
              setError(null);
            }}
          >
            Send to another email
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="forgot-email" className={labelClass}>
              Email address
            </label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputClass}
            />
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

          <Button type="submit" loading={loading} className="w-full" size="lg">
            <Mail className="h-4 w-4" />
            {loading ? 'Sending link...' : 'Send Reset Link'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};
