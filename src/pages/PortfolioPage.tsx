import React, { useState } from 'react';
import { Award, ExternalLink, Eye, EyeOff, Plus, Printer, Sparkles, Trash2 } from 'lucide-react';
import { useCareerBridge } from '../app/CareerBridgeContext';
import { apiPost, ApiError } from '../services/api/aiClient';
import { normalizeSkillName } from '../services/scoring/engine';
import {
  Button,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Panel,
  inputClass,
  labelClass,
} from '../components/ui/primitives';
import type { SkillEvidenceItem } from '../types/career';
import { formatShortDate, safeExternalUrl } from '../utils/cn';

interface PortfolioAiRes {
  coverageSummary: string;
  strongestProofAreas: string[];
  missingProofSkills: string[];
  packagingTips: string[];
  honestCaveat: string;
}

export const PortfolioPage: React.FC = () => {
  const {
    state,
    activeCareer,
    addEvidence,
    removeEvidence,
    toggleEvidenceVisibility,
    toast,
  } = useCareerBridge();

  const [skillName, setSkillName] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState<SkillEvidenceItem['type']>('project');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiReview, setAiReview] = useState<PortfolioAiRes | null>(null);

  const handleAnalyzePortfolio = async () => {
    setAiError(null);
    setAiLoading(true);
    try {
      const { data } = await apiPost<PortfolioAiRes>('/api/ai/analyze-portfolio', {
        careerTitle: activeCareer.title,
        requiredSkills: activeCareer.requirements.map((r) => r.skill),
        evidenceItems: state.profile.evidence.map((e) => ({
          skill: e.canonicalName,
          type: e.type,
          title: e.title,
          verificationStatus: e.verificationStatus,
          hasUrl: Boolean(e.url),
        })),
      });
      setAiReview(data);
      toast('Portfolio AI review completed.');
    } catch (err) {
      setAiError(err instanceof ApiError ? err.message : 'Unable to review portfolio right now.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillName.trim() || !title.trim()) return;
    addEvidence({
      skillName: skillName.trim(),
      canonicalName: normalizeSkillName(skillName.trim()),
      type,
      title: title.trim(),
      description: description.trim() || 'User-provided skill evidence.',
      date: new Date().toISOString(),
      url: url.trim() || undefined,
      verificationStatus: 'user_provided',
      confidenceContribution: type === 'project' || type === 'repository' ? 35 : 20,
      visibility: state.settings.portfolioDefaultVisibility,
    });
    setSkillName('');
    setTitle('');
    setUrl('');
    setDescription('');
    toast('Evidence added as user-provided.');
  };

  const verificationLabel = (status: SkillEvidenceItem['verificationStatus']) => {
    if (status === 'system_assessment') return 'System-generated assessment';
    if (status === 'externally_verified') return 'Externally verified';
    return 'User-provided (not verified by CareerBridge)';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Skill evidence portfolio"
        description="A transparent ledger of projects, assessments, certifications, and links backing your demonstrated capabilities."
        action={
          <div className="flex items-center gap-2 no-print">
            <Button variant="secondary" size="sm" onClick={handleAnalyzePortfolio} loading={aiLoading}>
              <Sparkles className="h-3.5 w-3.5" />
              Review with AI
            </Button>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </Button>
          </div>
        }
      />

      {aiError && <ErrorBanner message={aiError} onRetry={handleAnalyzePortfolio} onDismiss={() => setAiError(null)} />}

      {aiReview && (
        <Panel className="p-6 space-y-3 no-print">
          <h2 className="text-base font-semibold text-white">AI portfolio proof review</h2>
          <p className="text-sm text-slate-200 leading-relaxed">{aiReview.coverageSummary}</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-2">
            <div>
              <p className="font-medium text-emerald-300 mb-1">Strongest proof</p>
              <ul className="list-disc list-inside text-slate-300 space-y-1">
                {aiReview.strongestProofAreas.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </div>
            <div>
              <p className="font-medium text-amber-300 mb-1">Missing proof skills</p>
              <ul className="list-disc list-inside text-slate-300 space-y-1">
                {aiReview.missingProofSkills.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </div>
            <div>
              <p className="font-medium text-cyan-300 mb-1">Presentation tips</p>
              <ul className="list-disc list-inside text-slate-300 space-y-1">
                {aiReview.packagingTips.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </div>
          </div>
          <p className="text-xs text-slate-500">{aiReview.honestCaveat}</p>
        </Panel>
      )}

      <Panel subtle className="p-5 no-print">
        <h2 className="text-sm font-semibold text-white mb-3">Add skill evidence</h2>
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label htmlFor="ev-skill" className={labelClass}>Skill *</label>
            <input id="ev-skill" value={skillName} onChange={(e) => setSkillName(e.target.value)} placeholder="e.g., React" className={inputClass} />
          </div>
          <div>
            <label htmlFor="ev-title" className={labelClass}>Evidence title *</label>
            <input id="ev-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Issue Tracker App" className={inputClass} />
          </div>
          <div>
            <label htmlFor="ev-type" className={labelClass}>Evidence type</label>
            <select id="ev-type" value={type} onChange={(e) => setType(e.target.value as SkillEvidenceItem['type'])} className={inputClass}>
              <option value="project">Project</option>
              <option value="repository">Public Repository / Demo</option>
              <option value="work_experience">Work Experience</option>
              <option value="certification">Certification</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label htmlFor="ev-url" className={labelClass}>Optional URL</label>
            <input id="ev-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://github.com/..." className={inputClass} />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="ev-desc" className={labelClass}>Short description</label>
            <input id="ev-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Summarize what you built, proved, or delivered..." className={inputClass} />
          </div>
          <Button type="submit">
            <Plus className="h-4 w-4" />
            Add Evidence
          </Button>
        </form>
      </Panel>

      {state.profile.evidence.length === 0 ? (
        <EmptyState
          icon={<Award className="h-6 w-6" />}
          title="No portfolio evidence recorded yet"
          description="Complete a skill assessment, link a project from the Projects page, or add your own repository URLs above."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.profile.evidence.map((item) => {
            const safeHref = safeExternalUrl(item.url);
            return (
              <Panel key={item.id} className="p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs text-cyan-300">
                      {item.canonicalName} · {item.type.replace('_', ' ')} · {formatShortDate(item.date)}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-white">{item.title}</h3>
                  </div>
                  <div className="flex items-center gap-1 no-print shrink-0">
                    <button
                      onClick={() => toggleEvidenceVisibility(item.id)}
                      aria-label={`Toggle visibility for ${item.title}`}
                      title={`Currently ${item.visibility}`}
                      className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                    >
                      {item.visibility === 'public' ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => removeEvidence(item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="p-1.5 text-slate-500 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-300 leading-relaxed">{item.description}</p>

                <div className="pt-2 border-t hairline-divider flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className={item.verificationStatus === 'system_assessment' ? 'text-emerald-300' : 'text-slate-400'}>
                    {verificationLabel(item.verificationStatus)} · {item.visibility}
                  </span>
                  {safeHref && (
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200"
                    >
                      Open link
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
};
