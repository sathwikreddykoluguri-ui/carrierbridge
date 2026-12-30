import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCareerBridge } from '../app/CareerBridgeContext';
import { apiPost, ApiError } from '../services/api/aiClient';
import {
  Button,
  ErrorBanner,
  MethodologyInfo,
  PageHeader,
  Panel,
  ProgressBar,
  ScoreRing,
} from '../components/ui/primitives';
import { CATEGORY_LABELS, PROFICIENCY_LABELS, type ReadinessDimension, type SkillGap } from '../types/career';

interface ExplainResponse {
  executiveSummary: string;
  priorityInsights: Array<{
    skill: string;
    whyItMatters: string;
    actionableAdvice: string;
    commonMistake: string;
  }>;
  strengthNarrative: string;
  recommendedFocusOrder: string[];
  honestCaveat: string;
}

export const AnalysisPage: React.FC = () => {
  const {
    state,
    allCareers,
    activeCareer,
    readiness,
    setPrimaryCareer,
    cacheGapExplanation,
    recordReadinessSnapshot,
    toast,
  } = useCareerBridge();

  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedGap, setSelectedGap] = useState<SkillGap | null>(null);
  const [selectedDim, setSelectedDim] = useState<ReadinessDimension | null>(null);
  const [explainLoading, setExplainLoading] = useState(false);
  const [explainError, setExplainError] = useState<string | null>(null);

  const cachedExplanation = state.gapExplanations[activeCareer.id];

  useEffect(() => {
    const qSkill = searchParams.get('skill');
    if (qSkill) {
      const match = readiness.gaps.find((g) => g.skill.toLowerCase() === qSkill.toLowerCase());
      if (match) setSelectedGap(match);
    }
  }, [searchParams, readiness.gaps]);

  const activeCareerLabel = activeCareer.specialisationName
    ? `${activeCareer.title} (${activeCareer.specialisationName})`
    : activeCareer.title;

  const closeSkillDrawer = React.useCallback(() => {
    setSelectedGap(null);
    if (searchParams.has('skill')) {
      const next = new URLSearchParams(searchParams);
      next.delete('skill');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (!selectedGap) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSkillDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedGap, closeSkillDrawer]);

  const handleExplainWithAi = async () => {
    setExplainError(null);
    setExplainLoading(true);
    try {
      const { data } = await apiPost<ExplainResponse>('/api/ai/explain-gaps', {
        careerTitle: activeCareerLabel,
        readinessScore: readiness.score,
        gaps: readiness.gaps.map((g) => ({
          skill: g.skill,
          currentLevel: g.currentLevel,
          requiredLevel: g.requiredLevel,
          weight: g.weight,
          priority: g.priority,
          evidence: g.evidenceSource,
        })),
        strongestSkills: readiness.strongestSkills.map((s) => s.skill),
        userContext: {
          status: state.profile.status,
          weeklyHours: state.profile.weeklyHours,
          learningStyle: state.profile.learningStyle,
        },
      });
      cacheGapExplanation({
        careerId: activeCareer.id,
        readinessScore: readiness.score,
        ...data,
        generatedAt: new Date().toISOString(),
      });
      recordReadinessSnapshot(activeCareer.id);
      toast('AI skill-gap explanation updated.');
    } catch (err) {
      setExplainError(err instanceof ApiError ? err.message : 'Unable to generate explanation.');
    } finally {
      setExplainLoading(false);
    }
  };

  const barData = readiness.gaps.map((g) => ({
    skill: g.skill.length > 16 ? `${g.skill.slice(0, 15)}…` : g.skill,
    Current: g.currentLevel,
    Required: g.requiredLevel,
  }));

  const radarData = readiness.dimensions.map((d) => ({
    subject: d.label,
    score: d.score ?? 0,
    status: d.status,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Skill-gap analysis & readiness radar"
        description="Deterministic evaluation against your selected reference career profile. Click any skill row or radar dimension to inspect evidence and next steps."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Target career"
              value={activeCareer.id}
              onChange={(e) => {
                setPrimaryCareer(e.target.value);
                setSelectedGap(null);
                setSelectedDim(null);
              }}
              className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
            >
              {allCareers.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
            <Button onClick={handleExplainWithAi} loading={explainLoading} size="sm">
              <Sparkles className="h-3.5 w-3.5" />
              Explain with AI
            </Button>
          </div>
        }
      />

      {/* Score & summary metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Panel className="lg:col-span-4 p-6 flex flex-col items-center justify-center text-center gap-3">
          <ScoreRing score={readiness.score} size={148} strokeWidth={12} label="Readiness" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-white">{activeCareerLabel}</p>
            <p className="text-xs text-slate-400">
              Estimate against reference profile (not a hiring probability)
            </p>
          </div>
          <MethodologyInfo text={readiness.methodology} />
        </Panel>

        <Panel className="lg:col-span-8 p-6 grid grid-cols-2 sm:grid-cols-4 gap-5 items-center">
          <div>
            <p className="text-xs text-slate-400">Confidence</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-cyan-300 tabular-nums">
              {readiness.confidenceScore}%
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Evidence strength</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Evidence coverage</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
              {readiness.evidenceCoveragePct}%
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Backed beyond self-report</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Critical gaps</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-rose-300 tabular-nums">
              {readiness.missingCriticalSkills.length}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">High-weight core gaps</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Strongest skills</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-emerald-300 tabular-nums">
              {readiness.strongestSkills.length}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Level 3+ or target met</p>
          </div>

          <div className="col-span-2 sm:col-span-4 pt-4 border-t hairline-divider grid grid-cols-1 sm:grid-cols-3 gap-4">
            {readiness.categoryBreakdown.map((cat) => (
              <div key={cat.category} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300 truncate">{cat.label}</span>
                  <span className="font-mono text-slate-400 tabular-nums">{cat.attainmentPct}%</span>
                </div>
                <ProgressBar value={cat.attainmentPct} height="h-1.5" />
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* AI Explanation output */}
      {explainError && <ErrorBanner message={explainError} onRetry={handleExplainWithAi} onDismiss={() => setExplainError(null)} />}
      {cachedExplanation && (
        <Panel className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b hairline-divider">
            <div>
              <h2 className="text-base font-semibold text-white">AI analysis narrative</h2>
              <p className="text-xs text-slate-400">
                Explains deterministic score {cachedExplanation.readinessScore}/100 (AI never modifies the score)
              </p>
            </div>
            <span className="text-xs text-slate-500">
              {new Date(cachedExplanation.generatedAt).toLocaleDateString()}
            </span>
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">{cachedExplanation.executiveSummary}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {cachedExplanation.priorityInsights.slice(0, 4).map((ins) => (
              <div key={ins.skill} className="rounded-xl bg-slate-900/60 border border-slate-800 p-4 space-y-1.5 text-xs">
                <p className="text-sm font-semibold text-white">{ins.skill}</p>
                <p className="text-slate-300"><span className="text-slate-400">Why:</span> {ins.whyItMatters}</p>
                <p className="text-slate-300"><span className="text-cyan-300">Next:</span> {ins.actionableAdvice}</p>
                <p className="text-slate-400"><span className="text-amber-300">Avoid:</span> {ins.commonMistake}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400">{cachedExplanation.honestCaveat}</p>
        </Panel>
      )}

      {/* Radar + Current vs Required Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Panel className="lg:col-span-5 p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-white">Career readiness radar</h2>
            <p className="text-xs text-slate-400">Select a dimension below to inspect its exact derivation.</p>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="74%">
                <PolarGrid stroke="rgba(148,163,184,0.18)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#CBD5E1', fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 10 }} />
                <Radar name="Dimension Score" dataKey="score" stroke="#22D3EE" fill="#4F8CFF" fillOpacity={0.3} />
                <Tooltip
                  contentStyle={{
                    background: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-1.5">
            {readiness.dimensions.map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => setSelectedDim(d)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs hover:bg-white/5 transition-colors cursor-pointer"
              >
                <span className="text-slate-200">{d.label}</span>
                <span className="font-mono tabular-nums text-slate-400">
                  {d.score === null ? 'Not assessed' : `${d.score}% (${d.status})`}
                </span>
              </button>
            ))}
          </div>
        </Panel>

        <Panel className="lg:col-span-7 p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-white">Current vs. required proficiency</h2>
            <p className="text-xs text-slate-400">0–5 scale across every skill requirement for {activeCareerLabel}</p>
          </div>
          <div className="h-[380px] w-full">
            <ResponsiveContainer width="100%" height={380}>
              <BarChart data={barData} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" horizontal={false} />
                <XAxis type="number" domain={[0, 5]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <YAxis type="category" dataKey="skill" width={120} tick={{ fill: '#CBD5E1', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Current" fill="#22D3EE" radius={[0, 4, 4, 0]} />
                <Bar dataKey="Required" fill="#6366F1" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      {/* Selected Radar Dimension Detail */}
      {selectedDim && (
        <Panel className="p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-cyan-300">Radar dimension detail</p>
              <h3 className="text-base font-semibold text-white">
                {selectedDim.label} —{' '}
                {selectedDim.score === null ? 'Not assessed' : `${selectedDim.score}%`}
              </h3>
            </div>
            <button onClick={() => setSelectedDim(null)} aria-label="Close detail" className="text-slate-400 hover:text-white cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="text-sm text-slate-300">{selectedDim.derivationNote}</p>
          <p className="text-xs text-slate-400">
            Contributing inputs: {selectedDim.contributingItems.join(' · ')}
          </p>
          <Link to={selectedDim.actionRoute}>
            <Button size="sm" variant="secondary">
              Improve this dimension
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </Panel>
      )}

      {/* Priority gap matrix table */}
      <Panel className="p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-white">Complete skill gap matrix</h2>
          <p className="text-xs text-slate-400">Click any row to open its full breakdown and recommended actions.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b hairline-divider text-left text-xs text-slate-500">
                <th className="py-2.5 pr-3 font-medium">Skill</th>
                <th className="py-2.5 px-3 font-medium">Category</th>
                <th className="py-2.5 px-3 font-medium text-right">Current</th>
                <th className="py-2.5 px-3 font-medium text-right">Target</th>
                <th className="py-2.5 px-3 font-medium text-right">Gap</th>
                <th className="py-2.5 px-3 font-medium">Evidence</th>
                <th className="py-2.5 pl-3 font-medium">Priority</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {readiness.gaps.map((g) => (
                <tr
                  key={g.skill}
                  onClick={() => setSelectedGap(g)}
                  className="hover:bg-white/[0.04] cursor-pointer transition-colors"
                >
                  <td className="py-3 pr-3 font-medium text-white whitespace-nowrap">
                    {g.skill}
                    {g.isCore && <span className="ml-1.5 text-[11px] text-cyan-300">Core</span>}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-400 whitespace-nowrap">{CATEGORY_LABELS[g.category]}</td>
                  <td className="py-3 px-3 text-right font-mono text-xs text-slate-200 tabular-nums">{g.currentLevel}/5</td>
                  <td className="py-3 px-3 text-right font-mono text-xs text-slate-300 tabular-nums">{g.requiredLevel}/5</td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                    <span className={g.gap === 0 ? 'text-emerald-300' : 'text-amber-300'}>{g.gap}</span>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-400 whitespace-nowrap">
                    {g.evidenceSource === 'none' ? 'None recorded' : g.evidenceSource.replace('_', ' ')}
                  </td>
                  <td className="py-3 pl-3 text-xs font-medium whitespace-nowrap">
                    <span
                      className={
                        g.priority === 'critical'
                          ? 'text-rose-300'
                          : g.priority === 'high'
                            ? 'text-amber-300'
                            : g.priority === 'medium'
                              ? 'text-cyan-300'
                              : g.priority === 'met'
                                ? 'text-emerald-300'
                                : 'text-slate-400'
                      }
                    >
                      {g.priority}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {/* Skill Detail Drawer */}
      {selectedGap && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-[2px]"
          onClick={closeSkillDrawer}
        >
          <aside
            className="w-full max-w-md h-full bg-[#0A1022] border-l border-slate-800 p-6 overflow-y-auto space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b hairline-divider">
              <div>
                <p className="text-xs text-cyan-300">{CATEGORY_LABELS[selectedGap.category]} · {selectedGap.priority} priority</p>
                <h2 className="mt-1 text-xl font-semibold text-white">{selectedGap.skill}</h2>
              </div>
              <button
                onClick={closeSkillDrawer}
                aria-label="Close skill detail"
                className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <p className="font-mono text-lg text-white tabular-nums">{selectedGap.currentLevel}/5</p>
                <p className="text-[11px] text-slate-400">{PROFICIENCY_LABELS[selectedGap.currentLevel]}</p>
              </div>
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <p className="font-mono text-lg text-cyan-300 tabular-nums">{selectedGap.requiredLevel}/5</p>
                <p className="text-[11px] text-slate-400">Target level</p>
              </div>
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                <p className="font-mono text-lg text-violet-300 tabular-nums">{selectedGap.weight}×</p>
                <p className="text-[11px] text-slate-400">Role weight</p>
              </div>
            </div>

            <div className="space-y-1.5 text-sm">
              <p className="text-xs font-medium text-slate-400">Why this skill matters</p>
              <p className="text-slate-200 leading-relaxed">{selectedGap.rationale}</p>
            </div>

            <div className="space-y-1.5 text-sm">
              <p className="text-xs font-medium text-slate-400">Evidence status</p>
              <p className="text-slate-300">
                Source: {selectedGap.evidenceSource === 'none' ? 'No record yet' : selectedGap.evidenceSource.replace('_', ' ')} · Confidence: {selectedGap.confidence}
              </p>
            </div>

            <div className="space-y-1.5 text-sm">
              <p className="text-xs font-medium text-slate-400">Recommended next step</p>
              <p className="text-slate-200 leading-relaxed">{selectedGap.recommendedAction}</p>
            </div>

            <div className="pt-4 border-t hairline-divider flex flex-col gap-2.5">
              <Link to={`/app/assessments?skill=${encodeURIComponent(selectedGap.skill)}`}>
                <Button className="w-full">Take {selectedGap.skill} Assessment</Button>
              </Link>
              <Link to="/app/roadmap">
                <Button className="w-full" variant="secondary">View Roadmap Tasks</Button>
              </Link>
              <Link to={`/app/projects?skill=${encodeURIComponent(selectedGap.skill)}`}>
                <Button className="w-full" variant="ghost">Browse Projects for This Skill</Button>
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
