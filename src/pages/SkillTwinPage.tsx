import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { useCareerBridge } from '../app/CareerBridgeContext';
import { apiPost, ApiError } from '../services/api/aiClient';
import { Button, EmptyState, ErrorBanner, PageHeader, Panel, ProgressBar } from '../components/ui/primitives';
import { PROFICIENCY_LABELS } from '../types/career';
import { formatShortDate } from '../utils/cn';

interface TwinBriefRes {
  profileSummary: string;
  confidenceStrengths: string[];
  verificationPriorities: Array<{
    skill: string;
    currentGapInProof: string;
    fastestVerificationStep: string;
  }>;
  honestCaveat: string;
}

export const SkillTwinPage: React.FC = () => {
  const { state, readiness, toast } = useCareerBridge();
  const { skills } = state.profile;
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefError, setBriefError] = useState<string | null>(null);
  const [brief, setBrief] = useState<TwinBriefRes | null>(null);

  const selfReportedCount = skills.filter((s) => s.evidenceSource === 'self_reported').length;
  const backedCount = skills.length - selfReportedCount;

  const generateBrief = async () => {
    setBriefError(null);
    setBriefLoading(true);
    try {
      const { data } = await apiPost<TwinBriefRes>('/api/ai/skill-twin-brief', {
        careerTitle: readiness.careerTitle,
        skills: skills.map((s) => ({
          name: s.canonicalName,
          level: s.level,
          evidenceSource: s.evidenceSource,
          confidence: s.confidence,
        })),
        recentEvents: state.skillTwinEvents.slice(0, 6).map((e) => `${e.skill}: ${e.changeSummary}`),
      });
      setBrief(data);
      toast('Skill Twin AI brief ready.');
    } catch (err) {
      setBriefError(err instanceof ApiError ? err.message : 'Unable to generate Skill Twin brief.');
    } finally {
      setBriefLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Skill Twin"
        description="Your living skills profile summarizing current demonstrated capabilities, evidence strength, and the history of why each skill changed. Updated only through confirmed actions, assessments, or added evidence."
        action={
          <>
            {skills.length > 0 && (
              <Button variant="secondary" size="sm" onClick={generateBrief} loading={briefLoading}>
                <Sparkles className="h-3.5 w-3.5" />
                Analyze Twin with AI
              </Button>
            )}
            <Link to="/app/assessments">
              <Button size="sm">
                Strengthen Evidence
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </>
        }
      />

      {briefError && <ErrorBanner message={briefError} onRetry={generateBrief} onDismiss={() => setBriefError(null)} />}

      {brief && (
        <Panel className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">AI Skill Twin brief</h2>
          <p className="text-sm text-slate-200 leading-relaxed">{brief.profileSummary}</p>
          {brief.confidenceStrengths.length > 0 && (
            <p className="text-xs text-emerald-300">
              Evidence strengths: {brief.confidenceStrengths.join(' · ')}
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {brief.verificationPriorities.map((vp) => (
              <div key={vp.skill} className="rounded-xl bg-slate-900/60 border border-slate-800 p-4 space-y-1 text-xs">
                <p className="text-sm font-semibold text-white">{vp.skill}</p>
                <p className="text-slate-400">Proof gap: {vp.currentGapInProof}</p>
                <p className="text-cyan-300">Fastest check: {vp.fastestVerificationStep}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500">{brief.honestCaveat}</p>
        </Panel>
      )}

      {skills.length === 0 ? (
        <EmptyState
          icon={<Activity className="h-6 w-6" />}
          title="Your living skills profile is empty"
          description="Add skills in Onboarding or Profile, or complete an assessment to start tracking demonstrated capabilities."
          action={
            <Link to="/app/onboarding">
              <Button>Start Onboarding</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Panel className="p-5">
              <p className="text-xs text-slate-400">Tracked capabilities</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">{skills.length}</p>
              <p className="text-[11px] text-slate-500 mt-1">Living profile records</p>
            </Panel>
            <Panel className="p-5">
              <p className="text-xs text-slate-400">Evidence-backed skills</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-cyan-300 tabular-nums">{backedCount}</p>
              <p className="text-[11px] text-slate-500 mt-1">Project, assessment, or cert linked</p>
            </Panel>
            <Panel className="p-5">
              <p className="text-xs text-slate-400">Self-reported only</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-amber-300 tabular-nums">{selfReportedCount}</p>
              <p className="text-[11px] text-slate-500 mt-1">Add evidence to raise confidence</p>
            </Panel>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <Panel className="lg:col-span-7 p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-white">Demonstrated skill ledger</h2>
                <p className="text-xs text-slate-400">
                  Each row distinguishes declared proficiency from backing evidence and confidence.
                </p>
              </div>
              <div className="space-y-3">
                {skills.map((s) => {
                  const evItems = state.profile.evidence.filter(
                    (e) => e.canonicalName.toLowerCase() === s.canonicalName.toLowerCase()
                  );
                  const gapRef = readiness.gaps.find(
                    (g) => g.canonicalName.toLowerCase() === s.canonicalName.toLowerCase()
                  );
                  const nextHint =
                    s.evidenceSource === 'self_reported'
                      ? 'Complete a skill assessment or link a project to raise confidence.'
                      : s.evidenceSource === 'project'
                        ? 'Take a short skill assessment to add a second evidence source.'
                        : s.evidenceSource === 'assessment'
                          ? 'Attach a practical project demonstrating this skill in production.'
                          : 'Strong multi-source backing recorded.';

                  return (
                    <div
                      key={s.id}
                      className="rounded-xl border border-slate-800 bg-slate-900/55 p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <span className="text-sm font-semibold text-white">{s.canonicalName}</span>
                          <span className="ml-2 text-xs text-slate-400">
                            · {PROFICIENCY_LABELS[s.level]} · {s.evidenceSource.replace('_', ' ')}
                          </span>
                        </div>
                        <span className="font-mono text-xs text-cyan-300 tabular-nums">
                          {s.level}/5 · {s.confidence} confidence
                        </span>
                      </div>
                      <ProgressBar
                        value={(s.level / 5) * 100}
                        tone={s.confidence === 'high' ? 'emerald' : s.confidence === 'medium' ? 'cyan' : 'amber'}
                        height="h-1.5"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                        <span>{nextHint}</span>
                        {evItems.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-emerald-300">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {evItems.length} evidence item{evItems.length === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>
                      {gapRef && gapRef.gap > 0 && (
                        <p className="text-[11px] text-slate-500">
                          Target for {readiness.careerTitle}: {gapRef.requiredLevel}/5
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </Panel>

            <Panel className="lg:col-span-5 p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-white">Change activity history</h2>
                <p className="text-xs text-slate-400">Transparent audit trail of why your living skills profile updated.</p>
              </div>
              {state.skillTwinEvents.length === 0 ? (
                <p className="text-xs text-slate-500">No change events logged yet.</p>
              ) : (
                <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                  {state.skillTwinEvents.map((ev) => (
                    <div key={ev.id} className="pb-3 border-b hairline-divider last:border-b-0 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-white">{ev.skill}</span>
                        <span className="text-slate-500">{formatShortDate(ev.timestamp)}</span>
                      </div>
                      <p className="text-slate-300 mt-0.5">{ev.changeSummary}</p>
                      <p className="text-slate-500 mt-0.5">
                        Source: {ev.source} · {ev.reason}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          </div>
        </>
      )}
    </div>
  );
};
