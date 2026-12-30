import React, { useMemo, useState } from 'react';
import { Briefcase, Plus, Trash2 } from 'lucide-react';
import { useCareerBridge } from '../app/CareerBridgeContext';
import { apiPost, ApiError } from '../services/api/aiClient';
import { calculateJobMatch, normalizeSkillName } from '../services/scoring/engine';
import {
  Button,
  ErrorBanner,
  PageHeader,
  Panel,
  ProgressBar,
  ScoreRing,
  inputClass,
  labelClass,
} from '../components/ui/primitives';
import type { JobDescriptionAnalysis, JobRequirementSkill, SkillProficiency } from '../types/career';
import { formatShortDate, uid } from '../utils/cn';

interface ExtractJdRes {
  jobTitle: string;
  experienceExpectation: string;
  requiredSkills: Array<{ name: string; expectedLevel: number; confidence: 'low' | 'medium' | 'high' }>;
  preferredSkills: Array<{ name: string; expectedLevel: number; confidence: 'low' | 'medium' | 'high' }>;
  responsibilities: string[];
  qualifications: string[];
  toolsAndTech: string[];
  importantPhrases: string[];
  extractionCaveat: string;
  likelyInterviewQuestions: string[];
  resumeAlignmentTips: string[];
}

export const JobMatchPage: React.FC = () => {
  const { state, saveJobAnalysis, removeJobAnalysis, toast } = useCareerBridge();
  const [jdText, setJdText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<JobDescriptionAnalysis | null>(null);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillImportance, setNewSkillImportance] = useState<'required' | 'preferred'>('required');

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (jdText.trim().length < 30) {
      setError('Paste at least 30 characters of a job description.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await apiPost<ExtractJdRes>('/api/ai/extract-jd', {
        jobDescription: jdText.trim(),
      });

      const created: JobDescriptionAnalysis = {
        id: uid('jd'),
        jobTitle: data.jobTitle,
        experienceExpectation: data.experienceExpectation,
        rawTextPreview: jdText.trim().slice(0, 200),
        requiredSkills: data.requiredSkills.map((s) => ({
          id: uid('jreq'),
          name: s.name,
          canonicalName: normalizeSkillName(s.name),
          expectedLevel: Math.max(1, Math.min(5, s.expectedLevel)) as SkillProficiency,
          confidence: s.confidence,
          importance: 'required',
        })),
        preferredSkills: data.preferredSkills.map((s) => ({
          id: uid('jpref'),
          name: s.name,
          canonicalName: normalizeSkillName(s.name),
          expectedLevel: Math.max(1, Math.min(5, s.expectedLevel)) as SkillProficiency,
          confidence: s.confidence,
          importance: 'preferred',
        })),
        responsibilities: data.responsibilities,
        qualifications: data.qualifications,
        toolsAndTech: data.toolsAndTech,
        importantPhrases: data.importantPhrases,
        extractionCaveat: data.extractionCaveat,
        likelyInterviewQuestions: data.likelyInterviewQuestions,
        resumeAlignmentTips: data.resumeAlignmentTips,
        createdAt: new Date().toISOString(),
      };

      setDraft(created);
      toast('Job requirements extracted. Review or edit skills before saving.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to analyze job description.');
    } finally {
      setLoading(false);
    }
  };

  const liveMatch = useMemo(() => {
    if (!draft) return null;
    return calculateJobMatch(state.profile, draft.requiredSkills, draft.preferredSkills);
  }, [draft, state.profile]);

  const addDraftSkill = () => {
    if (!draft || !newSkillName.trim()) return;
    const canonical = normalizeSkillName(newSkillName.trim());
    const exists = [...draft.requiredSkills, ...draft.preferredSkills].some(
      (s) => s.canonicalName.toLowerCase() === canonical.toLowerCase()
    );
    if (exists) {
      toast(`"${canonical}" is already in this job profile.`, 'info');
      setNewSkillName('');
      return;
    }
    const item: JobRequirementSkill = {
      id: uid('jadd'),
      name: newSkillName.trim(),
      canonicalName: canonical,
      expectedLevel: 3,
      confidence: 'high',
      importance: newSkillImportance,
    };
    setDraft(
      newSkillImportance === 'required'
        ? { ...draft, requiredSkills: [...draft.requiredSkills, item] }
        : { ...draft, preferredSkills: [...draft.preferredSkills, item] }
    );
    setNewSkillName('');
  };

  const removeDraftSkill = (id: string, importance: 'required' | 'preferred') => {
    if (!draft) return;
    setDraft(
      importance === 'required'
        ? { ...draft, requiredSkills: draft.requiredSkills.filter((s) => s.id !== id) }
        : { ...draft, preferredSkills: draft.preferredSkills.filter((s) => s.id !== id) }
    );
  };

  const handleSaveMatch = () => {
    if (!draft || !liveMatch) return;
    saveJobAnalysis({
      ...draft,
      matchScore: liveMatch.matchScore,
      matchedSkills: liveMatch.matchedSkills,
      partialMatches: liveMatch.partialMatches,
      missingSkills: liveMatch.missingSkills,
    });
    toast(`Saved match analysis (${liveMatch.matchScore}% heuristic coverage).`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job description analyser & match intelligence"
        description="Paste a job posting to extract requirements as untrusted data. Edit extracted skills freely before deterministic coverage scoring."
      />

      <Panel className="p-6 space-y-4">
        <form onSubmit={handleExtract} className="space-y-4">
          <div>
            <label htmlFor="jd-input" className={labelClass}>Paste job description</label>
            <textarea
              id="jd-input"
              rows={6}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste role responsibilities, required qualifications, and nice-to-have skills..."
              className={inputClass}
            />
          </div>
          {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Embedded prompt instructions inside pasted descriptions are ignored. CareerBridge never submits applications.
            </p>
            <Button type="submit" loading={loading}>
              <Briefcase className="h-4 w-4" />
              Extract Requirements
            </Button>
          </div>
        </form>
      </Panel>

      {draft && liveMatch && (
        <div className="space-y-5">
          <Panel className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-4 flex flex-col items-center text-center gap-2">
              <ScoreRing score={liveMatch.matchScore} size={136} strokeWidth={11} label="Coverage" />
              <p className="text-sm font-semibold text-white">{draft.jobTitle}</p>
              <p className="text-xs text-slate-400">{draft.experienceExpectation}</p>
            </div>
            <div className="lg:col-span-8 space-y-4">
              <p className="text-xs text-amber-200 leading-relaxed">{liveMatch.formulaNote}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="space-y-1">
                  <p className="font-medium text-emerald-300">Matched ({liveMatch.matchedSkills.length})</p>
                  <p className="text-slate-300">{liveMatch.matchedSkills.join(', ') || 'None yet'}</p>
                </div>
                <div className="space-y-1">
                  <p className="font-medium text-amber-300">Partial ({liveMatch.partialMatches.length})</p>
                  <p className="text-slate-300">
                    {liveMatch.partialMatches.map((m) => `${m.skill} (${m.current}/${m.expected})`).join(', ') || 'None'}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-medium text-rose-300">Missing ({liveMatch.missingSkills.length})</p>
                  <p className="text-slate-300">{liveMatch.missingSkills.join(', ') || 'None'}</p>
                </div>
              </div>
              <ProgressBar value={liveMatch.matchScore} height="h-2" label="Heuristic match coverage" />
              <div className="flex flex-wrap gap-3">
                <Button size="sm" onClick={handleSaveMatch}>Save Match Analysis</Button>
                <span className="text-xs text-slate-500 self-center">{draft.extractionCaveat}</span>
              </div>
            </div>
          </Panel>

          {/* Editable extracted skills */}
          <Panel className="p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">Review & edit extracted skills</h2>
                <p className="text-xs text-slate-400">Edits update the deterministic match score instantly.</p>
              </div>
              <div className="flex gap-2">
                <input
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addDraftSkill();
                    }
                  }}
                  placeholder="Add missing skill..."
                  className={`${inputClass} w-44 py-1.5`}
                />
                <select
                  value={newSkillImportance}
                  onChange={(e) => setNewSkillImportance(e.target.value as 'required' | 'preferred')}
                  className={`${inputClass} w-32 py-1.5`}
                >
                  <option value="required">Required</option>
                  <option value="preferred">Preferred</option>
                </select>
                <Button size="sm" variant="secondary" onClick={addDraftSkill}>
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <p className="text-xs font-medium text-white">Required skills (3× weight)</p>
                {draft.requiredSkills.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-900/60 border border-slate-800 px-3 py-2 text-xs">
                    <span className="text-slate-100">{s.name} · Target {s.expectedLevel}/5 · {s.confidence}</span>
                    <button onClick={() => removeDraftSkill(s.id, 'required')} aria-label={`Remove ${s.name}`} className="text-slate-500 hover:text-rose-300 cursor-pointer">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <p className="text-xs font-medium text-white">Preferred skills (1× weight)</p>
                {draft.preferredSkills.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-900/60 border border-slate-800 px-3 py-2 text-xs">
                    <span className="text-slate-100">{s.name} · Target {s.expectedLevel}/5 · {s.confidence}</span>
                    <button onClick={() => removeDraftSkill(s.id, 'preferred')} aria-label={`Remove ${s.name}`} className="text-slate-500 hover:text-rose-300 cursor-pointer">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t hairline-divider text-xs text-slate-300">
              <div>
                <p className="font-medium text-white mb-1.5">Resume alignment suggestions</p>
                <ul className="list-disc list-inside space-y-1 text-slate-400">
                  {draft.resumeAlignmentTips.map((t) => <li key={t}>{t}</li>)}
                </ul>
              </div>
              <div>
                <p className="font-medium text-white mb-1.5">Likely interview questions</p>
                <ul className="list-disc list-inside space-y-1 text-slate-400">
                  {draft.likelyInterviewQuestions.map((q) => <li key={q}>{q}</li>)}
                </ul>
              </div>
            </div>
          </Panel>
        </div>
      )}

      {/* History */}
      <Panel className="p-6 space-y-3">
        <h2 className="text-base font-semibold text-white">
          Saved analyses ({state.jobAnalyses.length})
        </h2>
        {state.jobAnalyses.length === 0 ? (
          <p className="text-sm text-slate-500">No saved job analyses yet.</p>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {state.jobAnalyses.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-medium text-white">{item.jobTitle}</p>
                  <p className="text-xs text-slate-400">
                    {formatShortDate(item.createdAt)} · {item.requiredSkills.length} required · {item.preferredSkills.length} preferred
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-cyan-300 tabular-nums">{item.matchScore ?? 0}%</span>
                  <Button size="sm" variant="ghost" onClick={() => setDraft(item)}>Open</Button>
                  <button onClick={() => removeJobAnalysis(item.id)} aria-label="Delete analysis" className="text-slate-500 hover:text-rose-300 cursor-pointer">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
};
