import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Circle, FolderGit2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useCareerBridge } from '../app/CareerBridgeContext';
import { apiPost, ApiError } from '../services/api/aiClient';
import { normalizeSkillName } from '../services/scoring/engine';
import {
  Button,
  ErrorBanner,
  PageHeader,
  Panel,
  inputClass,
  labelClass,
} from '../components/ui/primitives';
import type { UserProjectItem } from '../types/career';
import { uid } from '../utils/cn';

interface RecommendedProject {
  title: string;
  difficulty: 'mini' | 'beginner' | 'intermediate' | 'capstone';
  estimatedHours: number;
  problemStatement: string;
  relevanceToCareer: string;
  skillsTargeted: string[];
  skillsCovered: string[];
  expectedFeatures: string[];
  suggestedTech: string[];
  milestones: string[];
  acceptanceCriteria: string[];
  extensions: string[];
  evidenceToCapture: string[];
}

export const ProjectsPage: React.FC = () => {
  const {
    state,
    activeCareer,
    readiness,
    addProject,
    updateProject,
    removeProject,
    addEvidence,
    toast,
  } = useCareerBridge();
  const [searchParams] = useSearchParams();

  const [level, setLevel] = useState<'mini' | 'beginner' | 'intermediate' | 'capstone'>('intermediate');
  const [focusSkill, setFocusSkill] = useState(
    searchParams.get('skill') || readiness.improvementSkills[0]?.skill || ''
  );
  const [recommendations, setRecommendations] = useState<RecommendedProject[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [manualTitle, setManualTitle] = useState('');
  const [manualDesc, setManualDesc] = useState('');
  const [manualSkills, setManualSkills] = useState('');

  const handleRecommend = async () => {
    setError(null);
    setLoading(true);
    const targets = focusSkill
      ? [focusSkill, ...readiness.improvementSkills.map((g) => g.skill).filter((s) => s !== focusSkill)].slice(0, 4)
      : readiness.improvementSkills.slice(0, 4).map((g) => g.skill);

    if (targets.length === 0) {
      setError('Add a skill gap or pick a target career first.');
      setLoading(false);
      return;
    }

    const careerLabel = activeCareer.specialisationName
      ? `${activeCareer.title} (${activeCareer.specialisationName})`
      : activeCareer.title;

    try {
      const { data } = await apiPost<{ projects: RecommendedProject[] }>('/api/ai/generate-projects', {
        careerTitle: careerLabel,
        targetSkills: targets,
        level,
        currentSkills: state.profile.skills.map((s) => s.canonicalName),
      });
      setRecommendations(data.projects);
      toast(`Generated ${data.projects.length} project ideas for ${careerLabel}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to generate project ideas.');
    } finally {
      setLoading(false);
    }
  };

  const saveRecommendation = (rec: RecommendedProject) => {
    addProject({
      title: rec.title,
      description: rec.problemStatement,
      difficulty: rec.difficulty,
      status: 'not_started',
      skills: rec.skillsTargeted,
      estimatedHours: rec.estimatedHours,
      milestones: rec.milestones.map((m) => ({ id: uid('ms'), text: m, done: false })),
      problemStatement: rec.problemStatement,
      expectedFeatures: rec.expectedFeatures,
      suggestedTech: rec.suggestedTech,
      acceptanceCriteria: rec.acceptanceCriteria,
      extensions: rec.extensions,
      evidenceToCapture: rec.evidenceToCapture,
      relevanceToCareer: rec.relevanceToCareer,
    });
    toast(`Saved "${rec.title}" to your project tracker.`);
  };

  const addManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    addProject({
      title: manualTitle.trim(),
      description: manualDesc.trim() || 'Self-defined portfolio project.',
      status: 'in_progress',
      skills: manualSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setManualTitle('');
    setManualDesc('');
    setManualSkills('');
    toast('Project added.');
  };

  const linkEvidence = (proj: UserProjectItem) => {
    const alreadyLinked = state.profile.evidence.some((e) => e.relatedId === proj.id);
    if (alreadyLinked) {
      toast(`"${proj.title}" is already linked in your Portfolio.`, 'info');
      return;
    }
    const primarySkill = proj.skills[0] || activeCareer.requirements[0]?.skill || 'Project work';
    addEvidence({
      skillName: primarySkill,
      canonicalName: normalizeSkillName(primarySkill),
      type: 'project',
      title: proj.title,
      description: proj.reflection || proj.description,
      date: new Date().toISOString(),
      url: proj.repoUrl || proj.demoUrl || undefined,
      relatedId: proj.id,
      verificationStatus: 'user_provided',
      confidenceContribution: 35,
      visibility: state.settings.portfolioDefaultVisibility,
    });
    toast(`Linked "${proj.title}" as project evidence in Portfolio & Skill Twin.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Smart project recommender & tracker"
        description="Build realistic, scoped projects targeting your specific skill gaps and link completed work directly to your portfolio and Skill Twin."
      />

      {/* AI Recommender */}
      <Panel className="p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white">Recommend portfolio projects</h2>
            <p className="text-xs text-slate-400">
              Scoped to close priority gaps for {activeCareer.title}. Projects build evidence but do not guarantee employment.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={focusSkill}
              onChange={(e) => setFocusSkill(e.target.value)}
              aria-label="Focus skill"
              className={`${inputClass} w-48`}
            >
              <option value="">Top priority gaps</option>
              {readiness.improvementSkills.map((g) => (
                <option key={g.skill} value={g.skill}>{g.skill}</option>
              ))}
            </select>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as typeof level)}
              aria-label="Project difficulty"
              className={`${inputClass} w-40`}
            >
              <option value="mini">Mini project</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="capstone">Capstone</option>
            </select>
            <Button onClick={handleRecommend} loading={loading}>
              <Sparkles className="h-4 w-4" />
              Recommend Projects
            </Button>
          </div>
        </div>

        {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

        {recommendations.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2">
            {recommendations.map((rec) => (
              <div
                key={rec.title}
                className="rounded-xl border border-slate-800 bg-slate-900/65 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5 text-xs">
                  <p className="text-cyan-300">
                    {rec.difficulty} · ~{rec.estimatedHours}h estimate
                  </p>
                  <h3 className="text-base font-semibold text-white">{rec.title}</h3>
                  <p className="text-slate-300 leading-relaxed">{rec.problemStatement}</p>
                  <p className="text-slate-400">
                    <span className="text-slate-200">Why relevant:</span> {rec.relevanceToCareer}
                  </p>
                  <p className="text-slate-400">
                    <span className="text-slate-200">Skills targeted:</span> {rec.skillsTargeted.join(', ')}
                  </p>
                  <p className="text-slate-400">
                    <span className="text-slate-200">Tech:</span> {rec.suggestedTech.join(', ')}
                  </p>
                </div>
                <Button size="sm" onClick={() => saveRecommendation(rec)}>
                  <Plus className="h-3.5 w-3.5" />
                  Save to Tracker
                </Button>
              </div>
            ))}
          </div>
        )}
      </Panel>

      {/* Manual add */}
      <Panel subtle className="p-5">
        <h2 className="text-sm font-semibold text-white mb-3">Log an existing or custom project</h2>
        <form onSubmit={addManual} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label htmlFor="mp-title" className={labelClass}>Project title</label>
            <input id="mp-title" value={manualTitle} onChange={(e) => setManualTitle(e.target.value)} placeholder="e.g., Campus Event API" className={inputClass} />
          </div>
          <div>
            <label htmlFor="mp-skills" className={labelClass}>Skills (comma-separated)</label>
            <input id="mp-skills" value={manualSkills} onChange={(e) => setManualSkills(e.target.value)} placeholder="React, SQL" className={inputClass} />
          </div>
          <div>
            <label htmlFor="mp-desc" className={labelClass}>Short description</label>
            <input id="mp-desc" value={manualDesc} onChange={(e) => setManualDesc(e.target.value)} placeholder="What did you build?" className={inputClass} />
          </div>
          <Button type="submit" variant="secondary">
            <FolderGit2 className="h-4 w-4" />
            Add Project
          </Button>
        </form>
      </Panel>

      {/* Tracked projects */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold text-white">
          Your projects ({state.profile.projects.length})
        </h2>
        {state.profile.projects.length === 0 ? (
          <p className="text-sm text-slate-500">No projects tracked yet. Generate recommendations above or add one manually.</p>
        ) : (
          state.profile.projects.map((proj) => (
            <Panel key={proj.id} className="p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-white">{proj.title}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {proj.skills.join(', ') || 'General'}
                    {proj.difficulty ? ` · ${proj.difficulty}` : ''}
                    {proj.estimatedHours ? ` · ~${proj.estimatedHours}h` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={proj.status}
                    onChange={(e) =>
                      updateProject(proj.id, { status: e.target.value as UserProjectItem['status'] })
                    }
                    aria-label={`Status for ${proj.title}`}
                    className="rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
                  >
                    <option value="not_started">Not started</option>
                    <option value="in_progress">In progress</option>
                    <option value="completed">Completed</option>
                  </select>
                  <button
                    onClick={() => removeProject(proj.id)}
                    aria-label={`Delete ${proj.title}`}
                    className="p-1.5 text-slate-500 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">{proj.description}</p>

              {proj.milestones && proj.milestones.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t hairline-divider">
                  <p className="text-xs font-medium text-slate-400">Milestones</p>
                  {proj.milestones.map((ms) => (
                    <button
                      key={ms.id}
                      type="button"
                      onClick={() =>
                        updateProject(proj.id, {
                          milestones: proj.milestones!.map((x) =>
                            x.id === ms.id ? { ...x, done: !x.done } : x
                          ),
                        })
                      }
                      className="flex items-center gap-2 text-xs text-left text-slate-300 hover:text-white cursor-pointer"
                    >
                      {ms.done ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Circle className="h-4 w-4 text-slate-600 shrink-0" />
                      )}
                      <span className={ms.done ? 'line-through text-slate-500' : ''}>{ms.text}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t hairline-divider">
                <input
                  value={proj.repoUrl || ''}
                  onChange={(e) => updateProject(proj.id, { repoUrl: e.target.value })}
                  placeholder="Repository URL (https://...)"
                  className={inputClass}
                />
                <input
                  value={proj.demoUrl || ''}
                  onChange={(e) => updateProject(proj.id, { demoUrl: e.target.value })}
                  placeholder="Live demo URL (https://...)"
                  className={inputClass}
                />
              </div>

              <textarea
                rows={2}
                value={proj.reflection || ''}
                onChange={(e) => updateProject(proj.id, { reflection: e.target.value })}
                placeholder="Reflection: key trade-offs, challenges, or evidence captured..."
                className={inputClass}
              />

              <div className="flex justify-end">
                <Button size="sm" variant="secondary" onClick={() => linkEvidence(proj)}>
                  Link as Portfolio Evidence
                </Button>
              </div>
            </Panel>
          ))
        )}
      </div>
    </div>
  );
};
