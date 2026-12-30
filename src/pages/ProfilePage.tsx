import React, { useState } from 'react';
import { Award, Download, Plus, Trash2 } from 'lucide-react';
import { useCareerBridge } from '../app/CareerBridgeContext';
import {
  Button,
  ConfirmDialog,
  PageHeader,
  Panel,
  inputClass,
  labelClass,
} from '../components/ui/primitives';
import { ResumeImportPanel } from '../components/profile/ResumeImportPanel';
import { exportStateAsJson } from '../services/storage/store';
import { PROFICIENCY_LABELS, type SkillProficiency, type UserProfile } from '../types/career';
import { normalizeSkillName } from '../services/scoring/engine';

export const ProfilePage: React.FC = () => {
  const {
    state,
    updateProfile,
    upsertSkill,
    removeSkill,
    addCertification,
    removeCertification,
    recordReadinessSnapshot,
    resetAllData,
    toast,
  } = useCareerBridge();

  const p = state.profile;
  const [skillName, setSkillName] = useState('');
  const [skillLevel, setSkillLevel] = useState<SkillProficiency>(2);
  const [certTitle, setCertTitle] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certYear, setCertYear] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const saveBasics = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ onboardingCompleted: true }, 'Updated profile details');
    recordReadinessSnapshot();
    toast('Profile details saved.');
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillName.trim()) return;
    upsertSkill(skillName.trim(), skillLevel, 'self_reported', 'profile', 'Added in Profile');
    recordReadinessSnapshot();
    setSkillName('');
    toast('Skill added.');
  };

  const handleAddCert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certTitle.trim() || !certIssuer.trim()) return;
    addCertification({
      title: certTitle.trim(),
      issuer: certIssuer.trim(),
      year: certYear.trim(),
      skills: [],
    });
    setCertTitle('');
    setCertIssuer('');
    setCertYear('');
    toast('Certification recorded (user-provided).');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student profile"
        description="Manage your background, skills, certifications, and resume imports. Changes recalculate your readiness score immediately."
        action={
          <Button variant="secondary" size="sm" onClick={() => exportStateAsJson(state)}>
            <Download className="h-4 w-4" />
            Export JSON
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Panel className="lg:col-span-7 p-6">
          <h2 className="text-base font-semibold text-white mb-4">Personal & education details</h2>
          <form onSubmit={saveBasics} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pf-name" className={labelClass}>Full name</label>
              <input
                id="pf-name"
                value={p.fullName}
                onChange={(e) => updateProfile({ fullName: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="pf-status" className={labelClass}>Status</label>
              <select
                id="pf-status"
                value={p.status}
                onChange={(e) => updateProfile({ status: e.target.value as UserProfile['status'] })}
                className={inputClass}
              >
                <option value="student">Student</option>
                <option value="graduate">Fresh Graduate</option>
                <option value="employed">Employed</option>
                <option value="career_switcher">Career Switcher</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label htmlFor="pf-edu" className={labelClass}>Education level</label>
              <input
                id="pf-edu"
                value={p.educationLevel}
                onChange={(e) => updateProfile({ educationLevel: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="pf-deg" className={labelClass}>Degree / major</label>
              <input
                id="pf-deg"
                value={p.degree}
                onChange={(e) => updateProfile({ degree: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="pf-grad" className={labelClass}>Graduation year</label>
              <input
                id="pf-grad"
                value={p.graduationYear}
                onChange={(e) => updateProfile({ graduationYear: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="pf-exp" className={labelClass}>Experience tier</label>
              <select
                id="pf-exp"
                value={p.experienceLevel}
                onChange={(e) => updateProfile({ experienceLevel: e.target.value as UserProfile['experienceLevel'] })}
                className={inputClass}
              >
                <option value="none">Coursework / Self-study</option>
                <option value="intern">Internship</option>
                <option value="junior">Junior (1–2 yrs)</option>
                <option value="mid">Mid-level (3+ yrs)</option>
              </select>
            </div>
            <div>
              <label htmlFor="pf-hours" className={labelClass}>Weekly study hours</label>
              <input
                id="pf-hours"
                type="number"
                min={1}
                max={60}
                value={p.weeklyHours}
                onChange={(e) => updateProfile({ weeklyHours: Math.max(1, Math.min(60, Number(e.target.value) || 1)) })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="pf-style" className={labelClass}>Learning format</label>
              <select
                id="pf-style"
                value={p.learningStyle}
                onChange={(e) => updateProfile({ learningStyle: e.target.value as UserProfile['learningStyle'] })}
                className={inputClass}
              >
                <option value="hands-on">Hands-on</option>
                <option value="video">Video</option>
                <option value="reading">Reading</option>
                <option value="mixed">Mixed</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="pf-bio" className={labelClass}>Short career goal / summary</label>
              <textarea
                id="pf-bio"
                rows={2}
                value={p.bio || ''}
                onChange={(e) => updateProfile({ bio: e.target.value })}
                placeholder="What roles or internships are you aiming for?"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" size="sm">Save profile</Button>
            </div>
          </form>
        </Panel>

        <div className="lg:col-span-5 space-y-6">
          <ResumeImportPanel />

          <Panel subtle className="p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white">Account privacy note</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Your profile and skills are saved privately to your authenticated CareerBridge account in Firestore with strict owner-only access rules.
              {p.resumeParsedAt && (
                <span className="block mt-1 text-slate-300">
                  Last resume review: {p.resumeFileName || 'Pasted text'} · {new Date(p.resumeParsedAt).toLocaleDateString()}
                </span>
              )}
            </p>
            <Button variant="danger" size="sm" onClick={() => setConfirmReset(true)}>
              Reset workspace data
            </Button>
          </Panel>
        </div>
      </div>

      {/* Skills management */}
      <Panel className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">Skills & self-rated proficiency ({p.skills.length})</h2>
            <p className="text-xs text-slate-400">
              0 = None · 1 = Awareness · 2 = Beginner · 3 = Intermediate · 4 = Advanced · 5 = Expert
            </p>
          </div>
        </div>

        <form onSubmit={handleAddSkill} className="flex flex-col sm:flex-row gap-3">
          <input
            value={skillName}
            onChange={(e) => setSkillName(e.target.value)}
            placeholder="Add a skill (e.g., JS, React.js, Postgres, Python)..."
            className={inputClass}
          />
          <select
            value={skillLevel}
            onChange={(e) => setSkillLevel(Number(e.target.value) as SkillProficiency)}
            className={`${inputClass} sm:w-48`}
          >
            {([1, 2, 3, 4, 5] as SkillProficiency[]).map((l) => (
              <option key={l} value={l}>{l} — {PROFICIENCY_LABELS[l]}</option>
            ))}
          </select>
          <Button type="submit">
            <Plus className="h-4 w-4" />
            Add Skill
          </Button>
        </form>
        {skillName.trim() && normalizeSkillName(skillName) !== skillName.trim() && (
          <p className="text-xs text-cyan-300">Canonical mapping: {normalizeSkillName(skillName)}</p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {p.skills.length === 0 ? (
            <p className="text-sm text-slate-500">No skills recorded yet.</p>
          ) : (
            p.skills.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/55 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">{s.canonicalName}</p>
                  <p className="text-xs text-slate-400">
                    {PROFICIENCY_LABELS[s.level]} · {s.evidenceSource.replace('_', ' ')} · {s.confidence} confidence
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="range"
                    min={0}
                    max={5}
                    value={s.level}
                    onChange={(e) =>
                      upsertSkill(s.canonicalName, Number(e.target.value) as SkillProficiency, s.evidenceSource, 'profile', 'Updated slider in Profile')
                    }
                    className="w-20 accent-blue-500"
                    aria-label={`${s.canonicalName} level`}
                  />
                  <span className="font-mono text-xs text-cyan-300 tabular-nums w-7">{s.level}/5</span>
                  <button
                    onClick={() => removeSkill(s.id)}
                    aria-label={`Remove ${s.canonicalName}`}
                    className="p-1.5 text-slate-500 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </Panel>

      {/* Certifications */}
      <Panel className="p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-white">Certifications ({p.certifications.length})</h2>
          <p className="text-xs text-slate-400">
            Stored as user-provided records. Certificates raise confidence slightly but never automatically inflate proficiency.
          </p>
        </div>

        <form onSubmit={handleAddCert} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input value={certTitle} onChange={(e) => setCertTitle(e.target.value)} placeholder="Certificate title" className={inputClass} />
          <input value={certIssuer} onChange={(e) => setCertIssuer(e.target.value)} placeholder="Issuer (e.g., AWS, Coursera)" className={inputClass} />
          <input value={certYear} onChange={(e) => setCertYear(e.target.value)} placeholder="Year" className={inputClass} />
          <Button type="submit" variant="secondary">
            <Award className="h-4 w-4" />
            Add Certificate
          </Button>
        </form>

        {p.certifications.length > 0 && (
          <div className="divide-y divide-slate-800/80">
            {p.certifications.map((c) => (
              <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-white">{c.title}</p>
                  <p className="text-xs text-slate-400">
                    {c.issuer} {c.year ? `· ${c.year}` : ''} · User-provided
                  </p>
                </div>
                <button
                  onClick={() => removeCertification(c.id)}
                  aria-label={`Remove ${c.title}`}
                  className="p-1.5 text-slate-500 hover:text-rose-300 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <ConfirmDialog
        open={confirmReset}
        title="Reset all CareerBridge workspace data?"
        description="This permanently clears your profile, skills, roadmap, assessments, interviews, and portfolio evidence while keeping your login account active."
        confirmLabel="Reset everything"
        danger
        onConfirm={() => {
          resetAllData();
          setConfirmReset(false);
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
};
