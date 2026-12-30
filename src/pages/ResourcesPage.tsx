import React, { useMemo, useState } from 'react';
import { Bookmark, ExternalLink, Search, Sparkles } from 'lucide-react';
import { useCareerBridge } from '../app/CareerBridgeContext';
import { CURATED_RESOURCES } from '../data/curatedResources';
import { apiPost, ApiError } from '../services/api/aiClient';
import {
  Button,
  ErrorBanner,
  PageHeader,
  Panel,
  inputClass,
} from '../components/ui/primitives';
import type { LearningResource } from '../types/career';
import { safeExternalUrl, uid } from '../utils/cn';

interface SuggestApiRes {
  recommendations: Array<{
    title: string;
    provider: string;
    format: LearningResource['format'];
    difficulty: LearningResource['difficulty'];
    whyRecommended: string;
    estimatedTime: string;
    searchPhrase: string;
    costNote: string;
  }>;
}

export const ResourcesPage: React.FC = () => {
  const {
    state,
    readiness,
    toggleBookmarkResource,
    addSuggestedResources,
    toast,
  } = useCareerBridge();

  const [query, setQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState('all');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [selectedGapSkill, setSelectedGapSkill] = useState(
    readiness.improvementSkills[0]?.skill || ''
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const combined = useMemo(
    () => [...state.aiSuggestedResources, ...CURATED_RESOURCES],
    [state.aiSuggestedResources]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return combined.filter((r) => {
      if (onlyBookmarked && !state.bookmarkedResourceIds.includes(r.id)) return false;
      if (formatFilter !== 'all' && r.format !== formatFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.provider.toLowerCase().includes(q) ||
        r.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [combined, query, formatFilter, onlyBookmarked, state.bookmarkedResourceIds]);

  const handleSuggest = async () => {
    const skill = selectedGapSkill || readiness.gaps[0]?.skill;
    if (!skill) {
      setError('Select a target skill first.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const gap = readiness.gaps.find((g) => g.skill === skill);
      const { data } = await apiPost<SuggestApiRes>('/api/ai/suggest-resources', {
        skill,
        currentLevel: gap?.currentLevel ?? 0,
        targetLevel: gap?.requiredLevel ?? 3,
        learningStyle: state.profile.learningStyle,
      });

      const items: LearningResource[] = data.recommendations.map((rec) => ({
        id: uid('ai_res'),
        title: rec.title,
        provider: rec.provider,
        format: rec.format,
        difficulty: rec.difficulty,
        skills: [skill],
        costLabel: 'Check provider pricing',
        whyRecommended: rec.whyRecommended,
        estimatedTime: rec.estimatedTime,
        searchPhrase: rec.searchPhrase,
        isVerifiedSource: false,
      }));
      addSuggestedResources(items);
      toast(`Added ${items.length} search-based recommendations for ${skill}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to fetch suggestions right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning resource library"
        description="Official verified documentation links alongside honest unverified search phrases. CareerBridge never invents resource URLs."
      />

      {/* AI Search-Phrase Recommender */}
      <Panel subtle className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-white">Suggest study paths for a specific skill gap</h2>
          <p className="text-xs text-slate-400">
            Returns unverified search phrases and provider hints tailored to your {state.profile.learningStyle} format.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            value={selectedGapSkill}
            onChange={(e) => setSelectedGapSkill(e.target.value)}
            aria-label="Choose skill for suggestions"
            className={`${inputClass} w-52`}
          >
            {readiness.gaps.map((g) => (
              <option key={g.skill} value={g.skill}>
                {g.skill} ({g.currentLevel}/{g.requiredLevel})
              </option>
            ))}
          </select>
          <Button onClick={handleSuggest} loading={loading} size="sm">
            <Sparkles className="h-3.5 w-3.5" />
            Suggest Resources
          </Button>
        </div>
      </Panel>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by skill, provider, or title..."
            className={`${inputClass} pl-10`}
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            aria-label="Filter by format"
            className={`${inputClass} w-40`}
          >
            <option value="all">All formats</option>
            <option value="documentation">Documentation</option>
            <option value="course">Course</option>
            <option value="tutorial">Tutorial</option>
            <option value="video">Video</option>
            <option value="practice">Practice</option>
            <option value="book">Book</option>
          </select>
          <Button
            variant={onlyBookmarked ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setOnlyBookmarked((v) => !v)}
          >
            <Bookmark className="h-3.5 w-3.5" />
            Saved ({state.bookmarkedResourceIds.length})
          </Button>
        </div>
      </div>

      {/* Resource grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((res) => {
          const bookmarked = state.bookmarkedResourceIds.includes(res.id);
          const safeHref = safeExternalUrl(res.verifiedUrl);
          return (
            <Panel key={res.id} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">
                      {res.provider} · {res.format} · {res.difficulty} · {res.costLabel}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-white">{res.title}</h3>
                  </div>
                  <button
                    type="button"
                    aria-label={bookmarked ? `Remove bookmark for ${res.title}` : `Bookmark ${res.title}`}
                    onClick={() => toggleBookmarkResource(res.id)}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      bookmarked ? 'text-cyan-300 bg-cyan-500/10' : 'text-slate-500 hover:text-slate-200'
                    }`}
                  >
                    <Bookmark className="h-4 w-4" fill={bookmarked ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <p className="text-sm text-slate-300 leading-relaxed">{res.whyRecommended}</p>
                <p className="text-xs text-slate-500">
                  Skills: {res.skills.join(', ')} · Est. time: {res.estimatedTime}
                </p>
              </div>

              <div className="pt-3 border-t hairline-divider flex items-center justify-between gap-3 text-xs">
                {safeHref ? (
                  <>
                    <span className="text-emerald-300">Verified official link</span>
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 font-medium"
                    >
                      Open docs
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </>
                ) : (
                  <div className="w-full">
                    <span className="text-amber-300">Unverified suggestion · search phrase:</span>
                    <p className="mt-1 font-mono text-[11px] text-slate-200 bg-slate-900/70 rounded-lg px-2.5 py-1.5">
                      {res.searchPhrase}
                    </p>
                  </div>
                )}
              </div>
            </Panel>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <p className="text-center text-sm text-slate-500 py-10">No resources match your current filters.</p>
      )}
    </div>
  );
};
