import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Plus, Trash2 } from 'lucide-react';
import { useCareerBridge } from '../app/CareerBridgeContext';
import {
  Button,
  PageHeader,
  Panel,
  ProgressBar,
  inputClass,
  labelClass,
} from '../components/ui/primitives';
import { ResumeImportPanel } from '../components/profile/ResumeImportPanel';
import { PROFICIENCY_LABELS, type SkillProficiency, type UserProfile } from '../types/career';
import { normalizeSkillName } from '../services/scoring/engine';

const STEPS = [
  'Personal Info',
  'Education',
  'Existing Skills',
  'Projects & Certs',
  'Target Career',
];

const SUGGESTED_QUICK_SKILLS = [
  'JavaScript',
  'TypeScript',
  'React',
  'HTML & CSS',
  'Python',
  'SQL & PostgreSQL',
  'Node.js & Express',
  'Git & Collaboration',
  'Docker & Containers',
  'Data Visualization',
  'Machine Learning Fundamentals',
  'Technical Communication',
];

export const OnboardingPage: React.FC = () => {
  const {
    state,
    allCareers,
    updateProfile,
    upsertSkill,
    removeSkill,
    addProject,
    removeProject,
    addCertification,
    removeCertification,
    setPrimaryCareer,
    recordReadinessSnapshot,
    toast,
  } = useCareerBridge();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [skillInput, setSkillInput] = useState('');
  const [skillLevel, setSkillLevel] = useState<SkillProficiency>(2);
  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [certTitle, setCertTitle] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [error, setError] = useState<string | null>(null);

  const p = state.profile;

  const handleAddSkill = (rawName?: string, lvl?: SkillProficiency) => {
    const name = (rawName ?? skillInput).trim();
    if (!name) return;
    upsertSkill(name, lvl ?? skillLevel, 'self_reported', 'onboarding', 'Added during onboarding');
    if (!rawName) setSkillInput('');
  };

  const handleAddProject = () => {
    if (!projTitle.trim()) return;
    addProject({
      title: projTitle.trim(),
      description: projDesc.trim() || 'Added during onboarding.',
      status: 'completed',
      skills: [],
    });
    setProjTitle('');
    setProjDesc('');
  };

  const handleAddCert = () => {
    if (!certTitle.trim() || !certIssuer.trim()) return;
    addCertification({
      title: certTitle.trim(),
      issuer: certIssuer.trim(),
      year: new Date().getFullYear().toString(),
      skills: [],
    });
    setCertTitle('');
    setCertIssuer('');
  };

  const next = () => {
    setError(null);
    if (step === 0 && !p.fullName.trim()) {
      setError('Please enter your name or display name to continue.');
      return;
    }
    if (step < STEPS.length - 1) {
      setStep(step + 1);
    } else {
      updateProfile({ onboardingCompleted: true }, 'Completed CareerBridge onboarding');
      recordReadinessSnapshot(p.primaryCareerId);
      toast('Profile saved! Your readiness analysis is ready.');
      navigate('/app/dashboard');
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <PageHeader
        title="Set up your CareerBridge profile"
        description="Your answers sync privately to your account and power deterministic skill-gap analysis, your roadmap, and personalized AI coaching."
      />

      {/* Stepper */}
      <div className="mb-6 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-300 font-medium">
            Step {step + 1} of {STEPS.length} · {STEPS[step]}
          </span>
          <span className="font-mono text-slate-400 tabular-nums">
            {Math.round(((step + 1) / STEPS.length) * 100)}%
          </span>
        </div>
        <ProgressBar value={((step + 1) / STEPS.length) * 100} height="h-1.5" />
        <div className="grid grid-cols-5 gap-1.5 pt-1">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`text-left text-[11px] sm:text-xs py-1 transition-colors cursor-pointer truncate ${
                idx === step
                  ? 'text-cyan-300 font-medium'
                  : idx < step
                    ? 'text-slate-300'
                    : 'text-slate-500'
              }`}
            >
              {idx + 1}. {label}
            </button>
          ))}
        </div>
      </div>

      <Panel className="p-6 sm:p-8 space-y-6">
        {step === 0 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ob-name" className={labelClass}>
                  Full name or display name *
                </label>
                <input
                  id="ob-name"
                  maxLength={120}
                  value={p.fullName}
                  onChange={(e) => updateProfile({ fullName: e.target.value })}
                  placeholder="e.g., Priya Nair"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="ob-status" className={labelClass}>
                  Current status
                </label>
                <select
                  id="ob-status"
                  value={p.status}
                  onChange={(e) => updateProfile({ status: e.target.value as UserProfile['status'] })}
                  className={inputClass}
                >
                  <option value="student">University / College Student</option>
                  <option value="graduate">Fresh Graduate</option>
                  <option value="employed">Employed Professional</option>
                  <option value="career_switcher">Career Switcher</option>
                  <option value="other">Other Self-Learner</option>
                </select>
              </div>
              <div>
                <label htmlFor="ob-exp" className={labelClass}>
                  Practical experience level
                </label>
                <select
                  id="ob-exp"
                  value={p.experienceLevel}
                  onChange={(e) => updateProfile({ experienceLevel: e.target.value as UserProfile['experienceLevel'] })}
                  className={inputClass}
                >
                  <option value="none">Coursework / Self-study</option>
                  <option value="intern">Internship experience</option>
                  <option value="junior">Junior / 1–2 years</option>
                  <option value="mid">Mid-level / 3+ years</option>
                </select>
              </div>
              <div>
                <label htmlFor="ob-bio" className={labelClass}>
                  Short headline (optional)
                </label>
                <input
                  id="ob-bio"
                  maxLength={1000}
                  value={p.bio || ''}
                  onChange={(e) => updateProfile({ bio: e.target.value })}
                  placeholder="e.g., Aspiring full-stack engineer"
                  className={inputClass}
                />
              </div>
            </div>

            <ResumeImportPanel />
          </div>
        )}

        {step === 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ob-edu" className={labelClass}>
                Education level
              </label>
              <input
                id="ob-edu"
                maxLength={120}
                value={p.educationLevel}
                onChange={(e) => updateProfile({ educationLevel: e.target.value })}
                placeholder="e.g., Undergraduate / B.Tech"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="ob-degree" className={labelClass}>
                Degree / field of study
              </label>
              <input
                id="ob-degree"
                maxLength={160}
                value={p.degree}
                onChange={(e) => updateProfile({ degree: e.target.value })}
                placeholder="e.g., Computer Science"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="ob-grad" className={labelClass}>
                Graduation year (or expected)
              </label>
              <input
                id="ob-grad"
                maxLength={16}
                value={p.graduationYear}
                onChange={(e) => updateProfile({ graduationYear: e.target.value })}
                placeholder="2026"
                className={inputClass}
              />
            </div>
            <div className="flex items-end">
              <p className="text-xs text-slate-400 leading-relaxed">
                Education details are optional and help tailor career recommendations and study pace.
              </p>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="Type a skill (e.g., JS, React.js, SQL, Python)..."
                aria-label="Add skill name"
                className={inputClass}
              />
              <select
                value={skillLevel}
                onChange={(e) => setSkillLevel(Number(e.target.value) as SkillProficiency)}
                aria-label="Select proficiency level"
                className={`${inputClass} sm:w-48`}
              >
                {([1, 2, 3, 4, 5] as SkillProficiency[]).map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl} — {PROFICIENCY_LABELS[lvl]}
                  </option>
                ))}
              </select>
              <Button type="button" onClick={() => handleAddSkill()}>
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>

            {skillInput.trim() && normalizeSkillName(skillInput) !== skillInput.trim() && (
              <p className="text-xs text-cyan-300">
                Will be mapped canonically to: {normalizeSkillName(skillInput)}
              </p>
            )}

            <div>
              <p className="text-xs text-slate-400 mb-2">Quick add common skills</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_QUICK_SKILLS.map((sk) => {
                  const exists = p.skills.some(
                    (s) => s.canonicalName.toLowerCase() === sk.toLowerCase()
                  );
                  return (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => handleAddSkill(sk, 2)}
                      disabled={exists}
                      className="rounded-lg border border-slate-700/80 bg-slate-900/70 hover:border-blue-400/50 px-2.5 py-1.5 text-xs text-slate-200 disabled:opacity-40 cursor-pointer"
                    >
                      {exists ? `Added: ${sk}` : `+ ${sk}`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t hairline-divider">
              <p className="text-xs font-medium text-slate-300">
                Your recorded skills ({p.skills.length})
              </p>
              {p.skills.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No skills added yet. You can add skills now or skip and complete them in Profile.
                </p>
              ) : (
                <div className="space-y-2">
                  {p.skills.map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white">{s.canonicalName}</p>
                        <p className="text-xs text-slate-400">
                          {PROFICIENCY_LABELS[s.level]} · {s.evidenceSource.replace('_', ' ')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={0}
                          max={5}
                          value={s.level}
                          onChange={(e) =>
                            upsertSkill(
                              s.canonicalName,
                              Number(e.target.value) as SkillProficiency,
                              s.evidenceSource,
                              'onboarding'
                            )
                          }
                          aria-label={`Adjust level for ${s.canonicalName}`}
                          className="w-24 accent-blue-500"
                        />
                        <span className="font-mono text-xs text-cyan-300 w-7 tabular-nums">
                          {s.level}/5
                        </span>
                        <button
                          type="button"
                          onClick={() => removeSkill(s.id)}
                          aria-label={`Remove ${s.canonicalName}`}
                          className="p-1.5 text-slate-500 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div className="space-y-3">
              <p className="text-sm font-medium text-white">Projects (optional)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={projTitle}
                  onChange={(e) => setProjTitle(e.target.value)}
                  placeholder="Project title"
                  className={inputClass}
                />
                <input
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  placeholder="Short summary"
                  className={inputClass}
                />
              </div>
              <Button type="button" size="sm" variant="secondary" onClick={handleAddProject}>
                <Plus className="h-3.5 w-3.5" />
                Add Project
              </Button>
              {p.projects.length > 0 && (
                <div className="space-y-2 pt-2">
                  {p.projects.map((proj) => (
                    <div
                      key={proj.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{proj.title}</p>
                        <p className="text-xs text-slate-400 truncate">{proj.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeProject(proj.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-300 cursor-pointer"
                        aria-label={`Remove ${proj.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3 pt-4 border-t hairline-divider">
              <p className="text-sm font-medium text-white">Certifications (optional)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={certTitle}
                  onChange={(e) => setCertTitle(e.target.value)}
                  placeholder="Certification name"
                  className={inputClass}
                />
                <input
                  value={certIssuer}
                  onChange={(e) => setCertIssuer(e.target.value)}
                  placeholder="Issuer (e.g., AWS, Coursera)"
                  className={inputClass}
                />
              </div>
              <Button type="button" size="sm" variant="secondary" onClick={handleAddCert}>
                <Plus className="h-3.5 w-3.5" />
                Add Certification
              </Button>
              {p.certifications.length > 0 && (
                <div className="space-y-2 pt-2">
                  {p.certifications.map((cert) => (
                    <div
                      key={cert.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{cert.title}</p>
                        <p className="text-xs text-slate-400 truncate">{cert.issuer} · {cert.year}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCertification(cert.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-300 cursor-pointer"
                        aria-label={`Remove ${cert.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div>
              <p className="text-sm text-slate-300 mb-3">
                Select your primary target career. You can compare alternatives or add custom roles anytime.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-1">
                {allCareers.map((career) => {
                  const selected = p.primaryCareerId === career.id;
                  return (
                    <button
                      key={career.id}
                      type="button"
                      onClick={() => setPrimaryCareer(career.id)}
                      className={`text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-blue-500/15 border-blue-400/50 text-white'
                          : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold">{career.title}</span>
                        {selected && <Check className="h-4 w-4 text-cyan-300 shrink-0" />}
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        {career.domain} · {career.requirements.length} required skills
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t hairline-divider">
              <div>
                <label htmlFor="ob-hours" className={labelClass}>
                  Weekly study availability (hours)
                </label>
                <input
                  id="ob-hours"
                  type="number"
                  min={1}
                  max={60}
                  value={p.weeklyHours}
                  onChange={(e) =>
                    updateProfile({ weeklyHours: Math.max(1, Math.min(60, Number(e.target.value) || 1)) })
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="ob-style" className={labelClass}>
                  Preferred learning format
                </label>
                <select
                  id="ob-style"
                  value={p.learningStyle}
                  onChange={(e) => updateProfile({ learningStyle: e.target.value as UserProfile['learningStyle'] })}
                  className={inputClass}
                >
                  <option value="hands-on">Hands-on projects & practice</option>
                  <option value="video">Video lessons</option>
                  <option value="reading">Reading & official docs</option>
                  <option value="mixed">Mixed approach</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {error && <p className="text-sm text-rose-300">{error}</p>}

        <div className="pt-4 border-t hairline-divider flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={() => (step === 0 ? navigate('/app/dashboard') : setStep(step - 1))}
          >
            <ArrowLeft className="h-4 w-4" />
            {step === 0 ? 'Skip for now' : 'Back'}
          </Button>
          <div className="flex items-center gap-2">
            {step > 0 && step < STEPS.length - 1 && (
              <Button type="button" variant="ghost" onClick={() => setStep(step + 1)}>
                Skip step
              </Button>
            )}
            <Button type="button" onClick={next}>
              {step === STEPS.length - 1 ? 'Finish & View Dashboard' : 'Continue'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Panel>
    </div>
  );
};
