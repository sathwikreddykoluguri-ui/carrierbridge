import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Pause,
  Play,
  RefreshCw,
  SkipForward,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { useCareerBridge } from '../app/CareerBridgeContext';
import { apiPost, ApiError } from '../services/api/aiClient';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Panel,
  ProgressBar,
  inputClass,
} from '../components/ui/primitives';
import type { Roadmap, RoadmapTask } from '../types/career';
import { uid } from '../utils/cn';

interface RoadmapApiRes {
  title: string;
  assumptions: string;
  phases: Array<{
    weekRange: string;
    theme: string;
    tasks: Array<{
      title: string;
      skill: string;
      type: RoadmapTask['type'];
      estimatedHours: number;
      objective: string;
      prerequisite: string;
      practiceActivity: string;
      completionCriteria: string;
      resourceSearchQuery: string;
      resourceProviderHint: string;
    }>;
  }>;
}

export const RoadmapPage: React.FC = () => {
  const { state, activeCareer, readiness, setRoadmap, logActivity, toast } = useCareerBridge();
  const [targetWeeks, setTargetWeeks] = useState(8);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmRegen, setConfirmRegen] = useState(false);
  const [skippingTaskId, setSkippingTaskId] = useState<string | null>(null);
  const [skipReason, setSkipReason] = useState('');
  const [adaptLoading, setAdaptLoading] = useState(false);
  const [adaptation, setAdaptation] = useState<{
    adaptationSummary: string;
    recommendations: Array<{
      taskId: string;
      action: 'keep' | 'accelerate' | 'add_prerequisite' | 'reschedule';
      rationale: string;
      suggestedAdjustment: string;
    }>;
    newSupportTask?: {
      title: string;
      skill: string;
      estimatedHours: number;
      objective: string;
      practiceActivity: string;
      resourceSearchQuery: string;
    };
    honestNote: string;
  } | null>(null);

  const roadmap = state.roadmap;
  const activeCareerLabel = activeCareer.specialisationName
    ? `${activeCareer.title} (${activeCareer.specialisationName})`
    : activeCareer.title;

  const handleAdaptRoadmap = async () => {
    if (!roadmap) return;
    const pending = roadmap.phases
      .flatMap((p) => p.tasks)
      .filter((t) => t.status === 'not_started' || t.status === 'in_progress');
    if (pending.length === 0) {
      setError('No pending tasks left to adapt.');
      return;
    }
    setError(null);
    setAdaptLoading(true);
    try {
      const { data } = await apiPost<NonNullable<typeof adaptation>>('/api/ai/adapt-roadmap', {
        careerTitle: roadmap.careerTitle,
        weeklyHours: state.profile.weeklyHours,
        completedTasks: roadmap.phases
          .flatMap((p) => p.tasks)
          .filter((t) => t.status === 'completed')
          .map((t) => t.title),
        skippedTasks: roadmap.phases
          .flatMap((p) => p.tasks)
          .filter((t) => t.status === 'skipped')
          .map((t) => ({ title: t.title, reason: t.skipReason })),
        pendingTasks: pending.slice(0, 20).map((t) => ({
          id: t.id,
          title: t.title,
          skill: t.skill,
          type: t.type,
          estimatedHours: t.estimatedHours,
        })),
        recentAssessments: state.assessmentHistory.slice(0, 5).map((a) => ({
          skill: a.skill,
          score: a.score,
          suggestedDelta: a.suggestedProficiencyDelta,
        })),
      });
      setAdaptation(data);
      toast('Adaptive roadmap suggestions ready for review.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to generate adaptive suggestions.');
    } finally {
      setAdaptLoading(false);
    }
  };

  const applySupportTask = () => {
    if (!roadmap || !adaptation?.newSupportTask) return;
    const s = adaptation.newSupportTask;
    const newTask: RoadmapTask = {
      id: uid('task'),
      title: s.title,
      skill: s.skill,
      type: 'review',
      estimatedHours: s.estimatedHours,
      objective: s.objective,
      prerequisite: 'Added by Adaptive Learning Engine',
      practiceActivity: s.practiceActivity,
      completionCriteria: 'Complete prerequisite practice cleanly before moving ahead.',
      resourceSearchQuery: s.resourceSearchQuery,
      resourceProviderHint: 'Search recommendation',
      status: 'not_started',
    };
    const nextPhases = roadmap.phases.map((ph, idx) =>
      idx === 0 ? { ...ph, tasks: [newTask, ...ph.tasks] } : ph
    );
    setRoadmap({ ...roadmap, phases: nextPhases, updatedAt: new Date().toISOString() });
    setAdaptation({ ...adaptation, newSupportTask: undefined });
    toast(`Added "${s.title}" to Phase 1.`);
  };

  const generateRoadmap = async () => {
    setError(null);
    const gapsToPlan = readiness.improvementSkills.slice(0, 10);
    if (gapsToPlan.length === 0) {
      setError('You have no open skill gaps for this career. Choose another target role or update your skill ratings.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await apiPost<RoadmapApiRes>('/api/ai/generate-roadmap', {
        careerTitle: activeCareerLabel,
        weeklyHours: state.profile.weeklyHours,
        learningStyle: state.profile.learningStyle,
        targetWeeks,
        gaps: gapsToPlan.map((g) => ({
          skill: g.skill,
          currentLevel: g.currentLevel,
          requiredLevel: g.requiredLevel,
          priority: g.priority === 'met' ? 'low' : g.priority,
        })),
        completedSkills: readiness.strongestSkills.map((s) => s.skill),
      });

      const created: Roadmap = {
        id: uid('rm'),
        careerId: activeCareer.id,
        careerTitle: activeCareerLabel,
        title: data.title,
        assumptions: data.assumptions,
        paused: false,
        weeklyHours: state.profile.weeklyHours,
        learningStyle: state.profile.learningStyle,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        phases: data.phases.map((ph) => ({
          id: uid('ph'),
          weekRange: ph.weekRange,
          theme: ph.theme,
          tasks: ph.tasks.map((t) => ({
            id: uid('task'),
            ...t,
            status: 'not_started',
          })),
        })),
      };

      // Archive previous completed task progress so history is never silently lost
      if (roadmap) {
        const prevCompleted = roadmap.phases
          .flatMap((p) => p.tasks)
          .filter((t) => t.status === 'completed');
        if (prevCompleted.length > 0) {
          logActivity(
            'profile_updated',
            `Archived ${prevCompleted.length} completed task${prevCompleted.length === 1 ? '' : 's'} from "${roadmap.title}" before regenerating.`
          );
        }
      }

      setRoadmap(created);
      setConfirmRegen(false);
      toast(`Roadmap created for ${activeCareerLabel}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to generate roadmap right now.');
    } finally {
      setLoading(false);
    }
  };

  const updateTask = (taskId: string, patch: Partial<RoadmapTask>) => {
    if (!roadmap) return;
    let taskTitle = '';
    const nextPhases = roadmap.phases.map((ph) => ({
      ...ph,
      tasks: ph.tasks.map((t) => {
        if (t.id !== taskId) return t;
        taskTitle = t.title;
        return { ...t, ...patch };
      }),
    }));
    setRoadmap({ ...roadmap, phases: nextPhases, updatedAt: new Date().toISOString() });
    if (patch.status === 'completed' && taskTitle) {
      logActivity('task_completed', `Completed roadmap task: ${taskTitle}`);
      toast('Task marked complete.');
    }
  };

  const allTasks = roadmap?.phases.flatMap((p) => p.tasks) || [];
  const completedCount = allTasks.filter((t) => t.status === 'completed').length;
  const skippedCount = allTasks.filter((t) => t.status === 'skipped').length;
  const pct = allTasks.length > 0 ? Math.round((completedCount / allTasks.length) * 100) : 0;
  const totalEstHours = Math.round(allTasks.reduce((a, t) => a + t.estimatedHours, 0));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Adaptive learning roadmap"
        description={`Sequenced from your priority gaps for ${activeCareerLabel}, paced around ${state.profile.weeklyHours} hrs/week (${state.profile.learningStyle}). Time frames are estimates, not guarantees.`}
        action={
          roadmap ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setRoadmap({ ...roadmap, paused: !roadmap.paused })}
              >
                {roadmap.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                {roadmap.paused ? 'Resume' : 'Pause'}
              </Button>
              <Button variant="secondary" size="sm" onClick={handleAdaptRoadmap} loading={adaptLoading}>
                <Sparkles className="h-3.5 w-3.5" />
                Adapt Plan
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setConfirmRegen(true)} loading={loading}>
                <RefreshCw className="h-3.5 w-3.5" />
                Regenerate
              </Button>
            </>
          ) : undefined
        }
      />

      {error && <ErrorBanner message={error} onRetry={generateRoadmap} onDismiss={() => setError(null)} />}

      {adaptation && (
        <Panel className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">Adaptive learning review</h2>
              <p className="text-xs text-slate-400">Suggestions require your confirmation before changing your roadmap.</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setAdaptation(null)}>Dismiss</Button>
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">{adaptation.adaptationSummary}</p>
          <div className="space-y-2">
            {adaptation.recommendations.slice(0, 6).map((rec) => (
              <div key={rec.taskId} className="rounded-xl bg-slate-900/60 border border-slate-800 p-3 text-xs">
                <p className="text-cyan-300 font-medium">{rec.action.replace('_', ' ')}</p>
                <p className="text-slate-200 mt-0.5">{rec.suggestedAdjustment}</p>
                <p className="text-slate-400 mt-0.5">{rec.rationale}</p>
              </div>
            ))}
          </div>
          {adaptation.newSupportTask && (
            <div className="rounded-xl bg-blue-950/35 border border-blue-500/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs space-y-1">
                <p className="text-sm font-semibold text-white">
                  Suggested prerequisite task: {adaptation.newSupportTask.title}
                </p>
                <p className="text-slate-300">
                  {adaptation.newSupportTask.skill} · ~{adaptation.newSupportTask.estimatedHours}h · {adaptation.newSupportTask.objective}
                </p>
              </div>
              <Button size="sm" onClick={applySupportTask}>Add to Phase 1</Button>
            </div>
          )}
          <p className="text-xs text-slate-500">{adaptation.honestNote}</p>
        </Panel>
      )}

      {!roadmap ? (
        <EmptyState
          icon={<RefreshCw className="h-6 w-6" />}
          title="Generate your personalized study plan"
          description="CareerBridge orders your open skill gaps into weekly milestones with clear learning objectives, practice activities, and search phrases—without fabricating resource links."
          action={
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <select
                value={targetWeeks}
                onChange={(e) => setTargetWeeks(Number(e.target.value))}
                aria-label="Target roadmap duration"
                className={`${inputClass} sm:w-40`}
              >
                <option value={4}>4-week sprint</option>
                <option value={8}>8-week plan</option>
                <option value={12}>12-week plan</option>
                <option value={16}>16-week plan</option>
              </select>
              <Button onClick={generateRoadmap} loading={loading} size="lg">
                Generate Roadmap
              </Button>
            </div>
          }
        />
      ) : (
        <>
          <Panel className="p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  {roadmap.title}
                  {roadmap.paused && <span className="ml-2 text-xs text-amber-300 font-normal">· Paused</span>}
                </h2>
                <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">{roadmap.assumptions}</p>
              </div>
              <div className="text-right font-mono tabular-nums">
                <p className="text-xl font-semibold text-white">{pct}%</p>
                <p className="text-[11px] text-slate-400">
                  {completedCount}/{allTasks.length} done · {skippedCount} skipped · ~{totalEstHours}h est.
                </p>
              </div>
            </div>
            <ProgressBar value={pct} height="h-2" label="Roadmap completion" />
          </Panel>

          <div className="space-y-6">
            {roadmap.phases.map((phase) => (
              <section key={phase.id} className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-white">
                    {phase.weekRange} · {phase.theme}
                  </h3>
                  <span className="text-xs text-slate-400 font-mono tabular-nums">
                    {phase.tasks.filter((t) => t.status === 'completed').length}/{phase.tasks.length} complete
                  </span>
                </div>

                <div className="space-y-3">
                  {phase.tasks.map((task) => {
                    const isDone = task.status === 'completed';
                    const isSkipped = task.status === 'skipped';
                    return (
                      <Panel
                        key={task.id}
                        subtle
                        className={`p-5 space-y-3 transition-opacity ${isDone || isSkipped ? 'opacity-75' : ''}`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <button
                              type="button"
                              aria-label={isDone ? `Undo ${task.title}` : `Complete ${task.title}`}
                              onClick={() =>
                                updateTask(task.id, {
                                  status: isDone ? 'not_started' : 'completed',
                                  completedAt: isDone ? undefined : new Date().toISOString(),
                                })
                              }
                              className="mt-0.5 text-cyan-300 hover:text-cyan-200 cursor-pointer shrink-0"
                            >
                              {isDone ? (
                                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                              ) : (
                                <Circle className="h-5 w-5 text-slate-500" />
                              )}
                            </button>
                            <div className="min-w-0">
                              <h4 className={`text-sm font-semibold ${isDone ? 'line-through text-slate-400' : 'text-white'}`}>
                                {task.title}
                              </h4>
                              <p className="text-xs text-slate-400 mt-0.5">
                                {task.skill} · {task.type} · ~{task.estimatedHours}h estimate · Status: {task.status.replace('_', ' ')}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {task.status === 'not_started' && (
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => updateTask(task.id, { status: 'in_progress' })}
                              >
                                Start
                              </Button>
                            )}
                            {task.status === 'completed' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => updateTask(task.id, { status: 'not_started', completedAt: undefined })}
                              >
                                <Undo2 className="h-3.5 w-3.5" />
                                Undo
                              </Button>
                            )}
                            {!isDone && !isSkipped && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setSkippingTaskId(task.id);
                                  setSkipReason('');
                                }}
                              >
                                <SkipForward className="h-3.5 w-3.5" />
                                Skip
                              </Button>
                            )}
                            {isSkipped && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => updateTask(task.id, { status: 'not_started', skipReason: undefined })}
                              >
                                Restore
                              </Button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-8 text-xs text-slate-300">
                          <p><span className="text-slate-500">Objective:</span> {task.objective}</p>
                          <p><span className="text-slate-500">Prerequisite:</span> {task.prerequisite}</p>
                          <p><span className="text-slate-500">Practice:</span> {task.practiceActivity}</p>
                          <p><span className="text-slate-500">Done when:</span> {task.completionCriteria}</p>
                        </div>

                        <div className="pl-8 pt-2 border-t hairline-divider flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <span className="text-slate-400">
                            Suggested search ({task.resourceProviderHint}):{' '}
                            <span className="text-cyan-200 font-mono text-[11px]">{task.resourceSearchQuery}</span>
                          </span>
                          {task.skipReason && (
                            <span className="text-amber-300">Skipped reason: {task.skipReason}</span>
                          )}
                        </div>

                        {skippingTaskId === task.id && (
                          <div className="pl-8 flex flex-col sm:flex-row gap-2 pt-2">
                            <input
                              value={skipReason}
                              onChange={(e) => setSkipReason(e.target.value)}
                              placeholder="Optional reason for skipping..."
                              className={inputClass}
                            />
                            <Button
                              size="sm"
                              onClick={() => {
                                updateTask(task.id, { status: 'skipped', skipReason: skipReason.trim() || 'User skipped' });
                                setSkippingTaskId(null);
                              }}
                            >
                              Confirm skip
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setSkippingTaskId(null)}>
                              Cancel
                            </Button>
                          </div>
                        )}
                      </Panel>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmRegen}
        title="Regenerate your learning roadmap?"
        description="Generating a fresh roadmap replaces your active task list. Any previously completed task count will be archived in your Activity Log."
        confirmLabel="Regenerate plan"
        onConfirm={generateRoadmap}
        onCancel={() => setConfirmRegen(false)}
      />
    </div>
  );
};
