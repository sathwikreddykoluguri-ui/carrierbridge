import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, Check, Compass, Sparkles } from 'lucide-react';
import { useCareerBridge } from '../app/CareerBridgeContext';
import { CAREER_DOMAINS } from '../data/careerDomains';
import { resolveCareerProfile } from '../data/careerTaxonomy';
import { compareCareers } from '../services/scoring/engine';
import { apiPost, ApiError } from '../services/api/aiClient';
import {
  Button,
  ErrorBanner,
  PageHeader,
  Panel,
  ProgressBar,
  inputClass,
} from '../components/ui/primitives';

interface CompareAiRes {
  executiveComparison: string;
  highestLeverageSkills: string[];
  pathTradeoffs: Array<{
    careerTitle: string;
    bestFitIf: string;
    mainChallenge: string;
    firstMilestone: string;
  }>;
  recommendedDecisionStep: string;
  caveat: string;
}

export const CareerComparePage: React.FC = () => {
  const { state, allCareers, setPrimaryCareer, toast } = useCareerBridge();
  const navigate = useNavigate();
  const [domainFilter, setDomainFilter] = useState<string>('All');

  const initialSelection = useMemo(() => {
    const ids = [
      state.profile.primaryCareerId,
      ...state.profile.secondaryCareerIds,
      ...(state.profile.alternativeGoals || []).map((g) => g.careerId),
    ];
    const unique = Array.from(new Set(ids)).filter((id) =>
      allCareers.some((c) => c.id === id)
    );
    if (unique.length < 2) {
      for (const c of allCareers) {
        if (!unique.includes(c.id)) unique.push(c.id);
        if (unique.length === 3) break;
      }
    }
    return unique.slice(0, 3);
  }, [
    allCareers,
    state.profile.primaryCareerId,
    state.profile.secondaryCareerIds,
    state.profile.alternativeGoals,
  ]);

  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelection);

  const toggleCareer = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      if (prev.length >= 3) {
        toast('Compare up to 3 careers at once. Deselect one first.', 'info');
        return prev;
      }
      return [...prev, id];
    });
  };

  const filteredSelectorCareers = useMemo(() => {
    if (domainFilter === 'All') return allCareers;
    return allCareers.filter((c) => c.domainId === domainFilter);
  }, [allCareers, domainFilter]);

  const selectedCareers = useMemo(() => {
    const altMap = new Map(
      (state.profile.alternativeGoals || []).map((g) => [g.careerId, g])
    );
    return selectedIds
      .map((id) => {
        const base = allCareers.find((c) => c.id === id);
        if (!base) return null;
        if (id === state.profile.primaryCareerId) {
          return resolveCareerProfile(
            base,
            state.profile.primarySpecialisationId,
            state.profile.selectedTechnologies,
            state.profile.targetExperienceTier
          );
        }
        const alt = altMap.get(id);
        if (alt) {
          return resolveCareerProfile(
            base,
            alt.specialisationId,
            alt.technologies,
            alt.experienceTier
          );
        }
        return base;
      })
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  }, [
    selectedIds,
    allCareers,
    state.profile.primaryCareerId,
    state.profile.primarySpecialisationId,
    state.profile.selectedTechnologies,
    state.profile.targetExperienceTier,
    state.profile.alternativeGoals,
  ]);

  const comparison = useMemo(
    () => compareCareers(state.profile, selectedCareers, state.assessmentHistory),
    [state.profile, selectedCareers, state.assessmentHistory]
  );

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiBrief, setAiBrief] = useState<CompareAiRes | null>(null);

  const handleAnalyzeComparison = async () => {
    if (comparison.items.length < 2) {
      setAiError('Select at least 2 careers to run an AI comparison.');
      return;
    }
    setAiError(null);
    setAiLoading(true);
    try {
      const { data } = await apiPost<CompareAiRes>('/api/ai/compare-careers', {
        careers: comparison.items.map((item) => ({
          title: item.career.specialisationName
            ? `${item.career.title} (${item.career.specialisationName})`
            : item.career.title,
          domain: item.career.domain,
          readinessScore: item.result.score,
          estimatedGapHours: item.estimatedGapHours,
          transitionDifficulty: item.transitionDifficulty,
          criticalMissing: item.result.missingCriticalSkills.map((g) => g.skill).slice(0, 8),
          uniqueSkills: item.uniqueRequiredSkills.slice(0, 8),
        })),
        sharedSkills: comparison.sharedSkills.slice(0, 15),
        weeklyHours: state.profile.weeklyHours,
      });
      setAiBrief(data);
      toast('AI trade-off analysis generated.');
    } catch (err) {
      setAiError(err instanceof ApiError ? err.message : 'Unable to analyze career comparison.');
    } finally {
      setAiLoading(false);
    }
  };

  const savedAltIds = useMemo(
    () => (state.profile.alternativeGoals || []).map((g) => g.careerId),
    [state.profile.alternativeGoals]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Multi-career path simulator"
        description="Compare up to three roles (including saved alternative goals and specialisations) against your exact skill baseline."
        action={
          <Button size="sm" onClick={handleAnalyzeComparison} loading={aiLoading}>
            <Sparkles className="h-3.5 w-3.5" />
            AI Trade-off Analysis
          </Button>
        }
      />

      {aiError && (
        <ErrorBanner
          message={aiError}
          onRetry={handleAnalyzeComparison}
          onDismiss={() => setAiError(null)}
        />
      )}

      {aiBrief && (
        <Panel className="p-6 space-y-4">
          <div className="pb-3 border-b hairline-divider">
            <h2 className="text-base font-semibold text-white">AI comparison narrative</h2>
            <p className="text-xs text-slate-400">
              Built from your deterministic readiness scores (scores remain unchanged)
            </p>
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">{aiBrief.executiveComparison}</p>
          {aiBrief.highestLeverageSkills.length > 0 && (
            <p className="text-xs text-cyan-300">
              Highest-leverage skills: {aiBrief.highestLeverageSkills.join(' · ')}
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {aiBrief.pathTradeoffs.map((t) => (
              <div
                key={t.careerTitle}
                className="rounded-xl bg-slate-900/60 border border-slate-800 p-4 space-y-1.5 text-xs"
              >
                <p className="text-sm font-semibold text-white">{t.careerTitle}</p>
                <p className="text-slate-300">
                  <span className="text-emerald-300">Best fit if:</span> {t.bestFitIf}
                </p>
                <p className="text-slate-300">
                  <span className="text-amber-300">Main challenge:</span> {t.mainChallenge}
                </p>
                <p className="text-slate-400">
                  <span className="text-cyan-300">First milestone:</span> {t.firstMilestone}
                </p>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-300">
            <span className="font-medium text-white">Recommended decision step:</span>{' '}
            {aiBrief.recommendedDecisionStep}
          </p>
          <p className="text-xs text-slate-500">{aiBrief.caveat}</p>
        </Panel>
      )}

      {/* Selector with domain filter + saved alternative goals quick-pick */}
      <Panel subtle className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs font-medium text-slate-300">
            Select up to 3 roles to simulate ({selectedIds.length}/3 selected)
          </p>
          <select
            aria-label="Filter roles by domain"
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className={`${inputClass} sm:w-64 py-1.5 text-xs`}
          >
            <option value="All">All 22 domains ({allCareers.length} roles)</option>
            {CAREER_DOMAINS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {savedAltIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs pb-2 border-b hairline-divider">
            <span className="text-slate-500 inline-flex items-center gap-1">
              <Bookmark className="h-3 w-3 text-violet-300" />
              Saved goals:
            </span>
            {savedAltIds.map((id) => {
              const role = allCareers.find((c) => c.id === id);
              if (!role) return null;
              const active = selectedIds.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleCareer(id)}
                  className={`px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-violet-500/20 border-violet-400/50 text-violet-100'
                      : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-violet-400/40'
                  }`}
                >
                  {active ? '✓ ' : ''}
                  {role.title}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap gap-2 max-h-44 overflow-y-auto pr-1">
          {filteredSelectorCareers.map((c) => {
            const active = selectedIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleCareer(c.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-500/20 border-blue-400/50 text-white'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-100'
                }`}
              >
                {active && '✓ '}
                {c.title}
              </button>
            );
          })}
        </div>
      </Panel>

      {/* Shared skill overlap */}
      {comparison.sharedSkills.length > 0 && (
        <Panel subtle className="p-5">
          <h2 className="text-sm font-semibold text-white">
            Shared skills across selected roles ({comparison.sharedSkills.length})
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Investing in these overlapping skills improves readiness for every role you are comparing:
          </p>
          <p className="mt-2.5 text-sm text-cyan-200 leading-relaxed">
            {comparison.sharedSkills.join(' · ')}
          </p>
        </Panel>
      )}

      {/* Side-by-side comparison cards */}
      <div
        className={`grid grid-cols-1 gap-5 ${
          comparison.items.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'
        }`}
      >
        {comparison.items.map((item) => {
          const isPrimary = state.profile.primaryCareerId === item.career.id;
          return (
            <Panel key={item.career.id} className="p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="pb-4 border-b hairline-divider">
                  <p className="text-xs text-slate-400">
                    {item.career.domain} · Transition effort: {item.transitionDifficulty}
                  </p>
                  <h2 className="mt-1 text-xl font-semibold text-white">{item.career.title}</h2>
                  {item.career.specialisationName && (
                    <p className="text-xs text-violet-300 mt-0.5">
                      Track: {item.career.specialisationName}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-slate-400">Deterministic readiness</span>
                    <span className="font-mono text-2xl font-semibold text-white tabular-nums">
                      {item.result.score}%
                    </span>
                  </div>
                  <ProgressBar value={item.result.score} height="h-2" />
                  <p className="text-xs text-slate-400 tabular-nums">
                    Estimated gap study effort: ~{item.estimatedGapHours} hours (rough heuristic estimate)
                  </p>
                </div>

                <div className="space-y-1.5 text-xs">
                  <p className="font-medium text-slate-300">
                    Critical missing skills ({item.result.missingCriticalSkills.length})
                  </p>
                  {item.result.missingCriticalSkills.length === 0 ? (
                    <p className="text-emerald-300">No critical core skills missing.</p>
                  ) : (
                    <p className="text-slate-400">
                      {item.result.missingCriticalSkills
                        .slice(0, 5)
                        .map((g) => g.skill)
                        .join(' · ')}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 text-xs">
                  <p className="font-medium text-slate-300">
                    Unique to this role ({item.uniqueRequiredSkills.length})
                  </p>
                  <p className="text-slate-400">
                    {item.uniqueRequiredSkills.length > 0
                      ? item.uniqueRequiredSkills.slice(0, 6).join(' · ')
                      : 'All skills overlap with the other selected roles.'}
                  </p>
                </div>

                <div className="space-y-1 text-xs pt-3 border-t hairline-divider">
                  <p className="font-medium text-slate-300">Suggested first project</p>
                  <p className="text-slate-400 leading-relaxed">{item.firstProjectSuggestion}</p>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Button
                  variant={isPrimary ? 'secondary' : 'primary'}
                  size="sm"
                  onClick={() => {
                    setPrimaryCareer(item.career.id);
                    toast(`Switched primary target career to ${item.career.title}`);
                    navigate('/app/analysis');
                  }}
                >
                  {isPrimary ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                      Current Primary Role
                    </>
                  ) : (
                    <>
                      <Compass className="h-3.5 w-3.5" />
                      Choose This Career
                    </>
                  )}
                </Button>
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
};
