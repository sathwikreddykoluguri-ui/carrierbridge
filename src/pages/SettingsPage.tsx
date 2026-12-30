import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Download,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../app/AuthContext';
import { useCareerBridge } from '../app/CareerBridgeContext';
import { exportStateAsJson } from '../services/storage/store';
import { evaluatePasswordStrength, PasswordStrength } from '../components/auth/PasswordStrength';
import {
  Button,
  ConfirmDialog,
  PageHeader,
  Panel,
  inputClass,
  labelClass,
} from '../components/ui/primitives';
import { formatShortDate } from '../utils/cn';

type SettingsTab = 'account' | 'security' | 'notifications' | 'privacy';

export const SettingsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    user,
    isPasswordUser,
    isGoogleUser,
    resendVerificationEmail,
    refreshUser,
    changePassword,
    deleteCurrentAccount,
    logout,
  } = useAuth();
  const { state, aiHealth, updateSettings, resetAllData, toast } = useCareerBridge();

  const initialTab = (searchParams.get('tab') as SettingsTab) || 'account';
  const [tab, setTab] = useState<SettingsTab>(
    ['account', 'security', 'notifications', 'privacy'].includes(initialTab) ? initialTab : 'account'
  );

  useEffect(() => {
    const paramTab = searchParams.get('tab') as SettingsTab | null;
    if (paramTab && ['account', 'security', 'notifications', 'privacy'].includes(paramTab)) {
      setTab(paramTab);
    }
  }, [searchParams]);

  const selectTab = (next: SettingsTab) => {
    setTab(next);
    setSearchParams({ tab: next }, { replace: true });
  };

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  // Verification actions
  const [verifyBusy, setVerifyBusy] = useState(false);

  // Delete / reset confirmations
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmDeleteOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleteBusy) {
        setConfirmDeleteOpen(false);
        setDeleteError(null);
        setDeletePassword('');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmDeleteOpen, deleteBusy]);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (!currentPassword) {
      setPwError('Enter your current password.');
      return;
    }
    const strength = evaluatePasswordStrength(newPassword);
    if (!strength.valid) {
      setPwError('New password needs 8+ characters with uppercase, lowercase, and a number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }

    setPwLoading(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwSuccess('Your password has been updated successfully.');
      toast('Password updated.');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setPwLoading(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError(null);
    setDeleteBusy(true);
    try {
      await deleteCurrentAccount(isPasswordUser ? deletePassword : undefined);
      toast('Your CareerBridge account and cloud data have been permanently deleted.', 'info');
      navigate('/login', { replace: true });
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete your account.');
    } finally {
      setDeleteBusy(false);
    }
  };

  const tabs: Array<{ id: SettingsTab; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'account', label: 'Account', icon: UserIcon },
    { id: 'security', label: 'Password & Security', icon: KeyRound },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'privacy', label: 'Privacy & Data', icon: Lock },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Settings & privacy"
        description="Manage your authenticated CareerBridge account, password, notification preferences, and cloud data controls."
      />

      <div className="flex flex-wrap gap-2 border-b hairline-divider pb-3">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-blue-500/15 text-white border border-blue-400/35'
                  : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'account' && (
        <div className="space-y-5">
          <Panel className="p-6 space-y-5">
            <h2 className="text-base font-semibold text-white">Account overview</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4">
                <p className="text-xs text-slate-400">Account name</p>
                <p className="mt-1 font-medium text-white">
                  {state.profile.fullName || user?.displayName || 'Not set'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4">
                <p className="text-xs text-slate-400">Email address</p>
                <p className="mt-1 font-medium text-white truncate">{user?.email || '—'}</p>
              </div>
              <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4">
                <p className="text-xs text-slate-400">Sign-in method</p>
                <p className="mt-1 font-medium text-white">
                  {isGoogleUser && isPasswordUser
                    ? 'Google & Email/Password'
                    : isGoogleUser
                      ? 'Google Sign-In'
                      : 'Email & Password'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4">
                <p className="text-xs text-slate-400">Member since</p>
                <p className="mt-1 font-medium text-white">
                  {state.profile.createdAt
                    ? formatShortDate(state.profile.createdAt)
                    : user?.metadata.creationTime
                      ? formatShortDate(user.metadata.creationTime)
                      : '—'}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t hairline-divider flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                {user?.emailVerified ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Mail className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-sm font-medium text-white">
                    {user?.emailVerified ? 'Email verified' : 'Email verification pending'}
                  </p>
                  <p className="text-xs text-slate-400">
                    {user?.emailVerified
                      ? 'Your email address is confirmed.'
                      : 'Verify your email address to protect password recovery and account security.'}
                  </p>
                </div>
              </div>
              {!user?.emailVerified && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={verifyBusy}
                    onClick={async () => {
                      setVerifyBusy(true);
                      try {
                        await resendVerificationEmail();
                        toast('Verification email sent.');
                      } catch (err) {
                        toast(err instanceof Error ? err.message : 'Unable to send email.', 'error');
                      } finally {
                        setVerifyBusy(false);
                      }
                    }}
                  >
                    Resend email
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      const ok = await refreshUser();
                      toast(ok ? 'Email verified!' : 'Not verified yet.', ok ? 'success' : 'info');
                    }}
                  >
                    Refresh status
                  </Button>
                </div>
              )}
            </div>

            <div className="pt-4 border-t hairline-divider flex flex-wrap gap-3">
              <Button variant="secondary" onClick={() => navigate('/app/profile')}>
                Edit Career Profile
              </Button>
              <Button
                variant="ghost"
                onClick={async () => {
                  await logout();
                  navigate('/login', { replace: true });
                }}
              >
                Sign out
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {tab === 'security' && (
        <Panel className="p-6 space-y-5">
          <h2 className="text-base font-semibold text-white">Change password</h2>
          {!isPasswordUser ? (
            <p className="text-sm text-slate-300 leading-relaxed">
              Your account signs in with Google. Password management and two-factor authentication are handled directly in your Google Account security settings.
            </p>
          ) : (
            <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md" noValidate>
              <div>
                <label htmlFor="pw-current" className={labelClass}>Current password</label>
                <input
                  id="pw-current"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pw-new" className={labelClass}>New password</label>
                <input
                  id="pw-new"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={inputClass}
                />
                <PasswordStrength password={newPassword} />
              </div>
              <div>
                <label htmlFor="pw-confirm" className={labelClass}>Confirm new password</label>
                <input
                  id="pw-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={inputClass}
                />
              </div>

              {pwError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{pwError}</span>
                </div>
              )}
              {pwSuccess && (
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                  {pwSuccess}
                </div>
              )}

              <Button type="submit" loading={pwLoading}>
                Update Password
              </Button>
            </form>
          )}
        </Panel>
      )}

      {tab === 'notifications' && (
        <Panel className="p-6 space-y-5">
          <h2 className="text-base font-semibold text-white">Notification & experience preferences</h2>

          {[
            {
              key: 'emailNotifications' as const,
              title: 'Account & security emails',
              desc: 'Receive essential notifications about password changes and email verification.',
            },
            {
              key: 'weeklyDigest' as const,
              title: 'Weekly readiness summary',
              desc: 'Save your preference for weekly progress digests and roadmap milestone reminders.',
            },
            {
              key: 'marketingEmails' as const,
              title: 'Product updates & new career templates',
              desc: 'Optional updates when new CareerBridge role benchmarks are added.',
            },
            {
              key: 'reduceMotion' as const,
              title: 'Reduce motion',
              desc: 'Minimizes transitions and animated counters across CareerBridge.',
            },
            {
              key: 'gamificationEnabled' as const,
              title: 'Enable progress streaks & milestone badges',
              desc: 'Turn off if you prefer a purely analytical view without gamification.',
            },
          ].map((item, idx) => (
            <label
              key={item.key}
              className={`flex items-start justify-between gap-4 cursor-pointer ${
                idx > 0 ? 'pt-4 border-t hairline-divider' : ''
              }`}
            >
              <div>
                <p className="text-sm font-medium text-white">{item.title}</p>
                <p className="text-xs text-slate-400">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={state.settings[item.key]}
                onChange={(e) => {
                  updateSettings({ [item.key]: e.target.checked });
                  toast('Preference saved to your account.');
                }}
                className="mt-1 accent-blue-500"
              />
            </label>
          ))}

          <div className="pt-4 border-t hairline-divider max-w-xs">
            <label htmlFor="st-goal" className={labelClass}>Weekly roadmap task goal</label>
            <input
              id="st-goal"
              type="number"
              min={1}
              max={20}
              value={state.settings.weeklyGoalTasks}
              onChange={(e) =>
                updateSettings({ weeklyGoalTasks: Math.max(1, Math.min(20, Number(e.target.value) || 3)) })
              }
              className={inputClass}
            />
          </div>
        </Panel>
      )}

      {tab === 'privacy' && (
        <div className="space-y-5">
          <Panel className="p-6 space-y-5">
            <h2 className="text-base font-semibold text-white">Privacy controls</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="st-prof-vis" className={labelClass}>Profile visibility</label>
                <select
                  id="st-prof-vis"
                  value={state.settings.profileVisibility}
                  onChange={(e) => {
                    updateSettings({ profileVisibility: e.target.value as 'private' | 'link_only' });
                    toast('Privacy setting saved.');
                  }}
                  className={inputClass}
                >
                  <option value="private">Private (only you)</option>
                  <option value="link_only">Export-ready summary</option>
                </select>
              </div>
              <div>
                <label htmlFor="st-vis" className={labelClass}>Default portfolio visibility</label>
                <select
                  id="st-vis"
                  value={state.settings.portfolioDefaultVisibility}
                  onChange={(e) => {
                    updateSettings({ portfolioDefaultVisibility: e.target.value as 'public' | 'private' });
                    toast('Portfolio visibility updated.');
                  }}
                  className={inputClass}
                >
                  <option value="public">Public (for exported summaries)</option>
                  <option value="private">Private</option>
                </select>
              </div>
            </div>

            <label className="flex items-start justify-between gap-4 cursor-pointer pt-4 border-t hairline-divider">
              <div>
                <p className="text-sm font-medium text-white">Resume AI extraction consent</p>
                <p className="text-xs text-slate-400">
                  Allow sending uploaded resume text to the server-side Gemini endpoint only when you click Extract.
                </p>
              </div>
              <input
                type="checkbox"
                checked={state.settings.resumeAiConsentGiven}
                onChange={(e) => updateSettings({ resumeAiConsentGiven: e.target.checked })}
                className="mt-1 accent-blue-500"
              />
            </label>
          </Panel>

          <Panel className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-cyan-300">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="text-base font-semibold text-white">Account isolation & AI processing</h2>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Your profile, skills, roadmaps, assessments, mock interviews, and portfolio evidence are stored privately under your authenticated account in Firestore with strict owner-only access rules. Other users cannot view or modify your data.
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Every AI endpoint verifies your signed-in session token on the server before sending only the minimal career context needed to Gemini. Your server API key never reaches the browser.
            </p>
            <p className="text-xs text-slate-500">
              Server AI availability: {aiHealth.checked ? (aiHealth.aiConfigured ? `Configured (${aiHealth.model})` : 'Not configured — add your server key in Settings > Secrets') : 'Checking...'}
            </p>
          </Panel>

          <Panel className="p-6 space-y-4">
            <h2 className="text-base font-semibold text-white">Data management</h2>
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" onClick={() => exportStateAsJson(state)}>
                <Download className="h-4 w-4" />
                Export Account Data (JSON)
              </Button>
              <Button variant="secondary" onClick={() => setConfirmReset(true)}>
                Reset Workspace Data
              </Button>
              <Button variant="danger" onClick={() => setConfirmDeleteOpen(true)}>
                <Trash2 className="h-4 w-4" />
                Delete Account Permanently
              </Button>
            </div>
          </Panel>
        </div>
      )}

      <ConfirmDialog
        open={confirmReset}
        title="Reset all CareerBridge workspace data?"
        description="This permanently clears your skills, projects, custom careers, roadmap, assessments, interviews, and portfolio while keeping your login account active."
        confirmLabel="Reset workspace"
        danger
        onConfirm={() => {
          void resetAllData();
          setConfirmReset(false);
        }}
        onCancel={() => setConfirmReset(false)}
      />

      {confirmDeleteOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !deleteBusy && setConfirmDeleteOpen(false)}
        >
          <Panel
            className="max-w-md w-full p-6 space-y-4 border-rose-500/35"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-semibold text-white">Delete your CareerBridge account?</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              This permanently removes your login credentials, profile, skills, projects, assessments, roadmaps, and portfolio evidence from Firestore. This action cannot be undone.
            </p>

            <form onSubmit={handleDeleteAccount} className="space-y-4">
              {isPasswordUser ? (
                <div>
                  <label htmlFor="del-pw" className={labelClass}>Confirm with your current password</label>
                  <input
                    id="del-pw"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="Enter your password"
                    className={inputClass}
                  />
                </div>
              ) : (
                <p className="text-xs text-amber-200/90">
                  Clicking confirm will open a Google verification prompt before deleting your account.
                </p>
              )}

              {deleteError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{deleteError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={deleteBusy}
                  onClick={() => {
                    setConfirmDeleteOpen(false);
                    setDeleteError(null);
                    setDeletePassword('');
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="danger" loading={deleteBusy}>
                  Delete My Account
                </Button>
              </div>
            </form>
          </Panel>
        </div>
      )}
    </div>
  );
};
