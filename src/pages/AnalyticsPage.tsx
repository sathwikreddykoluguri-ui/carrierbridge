import React from 'react';
import { Award, BarChart3, Flame } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCareerBridge } from '../app/CareerBridgeContext';
import { computeActivityStreak } from '../services/scoring/engine';
import { Button, PageHeader, Panel, ProgressBar } from '../components/ui/primitives';
import { formatShortDate } from '../utils/cn';

export const AnalyticsPage: React.FC = () => {
  const { state, activeCareer, readiness, recordReadinessSnapshot, toast } = useCareerBridge();

  const streak = computeActivityStreak(state.activityLog.map((a) => a.date));
  const last7Days = new Date();
  last7Days.setDate(last7Days.getDate() - 7);
  const completedThisWeek = state.activityLog.filter(
    (a) => a.type === 'task_completed' && new Date(a.timestamp) >= last7Days
  ).length;

  const history = state.readinessHistory
    .filter((h) => h.careerId === activeCareer.id)
    .map((h) => ({ date: h.date.slice(5), score: h.score, confidence: h.confidenceScore }));

  const assessmentTrend = [...state.assessmentHistory]
    .reverse()
    .map((a, idx) => ({ label: `#${idx + 1} ${a.skill.slice(0, 8)}`, score: a.score }));

  const badges = [
    {
      label: 'Baseline Set',
      earned: state.profile.skills.length >= 3,
      desc: 'Log at least 3 skills in your profile',
    },
    {
      label: 'First Assessment',
      earned: state.assessmentHistory.length >= 1,
      desc: 'Complete 1 AI skill assessment',
    },
    {
      label: 'Builder Milestone',
      earned: state.profile.projects.some((p) => p.status === 'completed'),
      desc: 'Mark at least 1 portfolio project completed',
    },
    {
      label: 'Interview Practice',
      earned: state.interviewHistory.some((i) => Boolean(i.completedAt)),
      desc: 'Finish 1 mock interview session',
    },
  ];

  const coachMessage =
    readiness.missingCriticalSkills.length > 0
      ? `Your highest-leverage small step right now is closing "${readiness.missingCriticalSkills[0].skill}" (${readiness.missingCriticalSkills[0].currentLevel}/${readiness.missingCriticalSkills[0].requiredLevel}). Even one focused 60-minute session or short assessment moves you forward.`
      : 'You have no critical missing skills for this target role. Focus on strengthening evidence confidence with projects and interview simulations.';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Progress coach & analytics"
        description="Real metrics derived strictly from stored activity. No fabricated streaks, time totals, or historical trends."
        action={
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              recordReadinessSnapshot(activeCareer.id);
              toast('Readiness snapshot saved for today.');
            }}
          >
            Save Today&apos;s Snapshot
          </Button>
        }
      />

      {/* Progress Coach summary */}
      <Panel className="p-6 space-y-2">
        <p className="text-xs text-cyan-300">Progress coach insight · {activeCareer.title}</p>
        <p className="text-sm sm:text-base text-slate-100 leading-relaxed">{coachMessage}</p>
        <p className="text-xs text-slate-400">
          Weekly task goal: {completedThisWeek}/{state.settings.weeklyGoalTasks} completed in the past 7 days · Evidence items logged: {state.profile.evidence.length}
        </p>
      </Panel>

      {/* Optional gamification */}
      {state.settings.gamificationEnabled && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Panel className="lg:col-span-4 p-6 space-y-3">
            <div className="flex items-center gap-2 text-amber-300">
              <Flame className="h-5 w-5" />
              <h2 className="text-base font-semibold text-white">Real activity streak</h2>
            </div>
            <p className="font-mono text-3xl font-semibold text-white tabular-nums">
              {streak} day{streak === 1 ? '' : 's'}
            </p>
            <p className="text-xs text-slate-400">
              Calculated from logged tasks, assessments, projects, interviews, and evidence updates.
            </p>
            <ProgressBar
              value={completedThisWeek}
              max={state.settings.weeklyGoalTasks}
              tone="cyan"
              label="Weekly goal progress"
            />
          </Panel>

          <Panel className="lg:col-span-8 p-6 space-y-3">
            <div className="flex items-center gap-2 text-cyan-300">
              <Award className="h-5 w-5" />
              <h2 className="text-base font-semibold text-white">Milestone badges</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {badges.map((b) => (
                <div
                  key={b.label}
                  className={`rounded-xl border p-3.5 text-xs ${
                    b.earned
                      ? 'bg-emerald-950/30 border-emerald-500/35 text-emerald-100'
                      : 'bg-slate-900/50 border-slate-800 text-slate-400'
                  }`}
                >
                  <p className="text-sm font-semibold text-white">
                    {b.label} {b.earned && <span className="text-xs text-emerald-300 font-normal">· Earned</span>}
                  </p>
                  <p className="mt-0.5">{b.desc}</p>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">Readiness score history</h2>
          {history.length < 2 ? (
            <div className="h-[220px] flex flex-col items-center justify-center text-center text-xs text-slate-500 px-6">
              <BarChart3 className="h-6 w-6 mb-2 text-slate-600" />
              <p>
                {history.length === 0
                  ? 'No snapshots recorded yet. Save today’s snapshot above to begin tracking real history.'
                  : '1 snapshot recorded. Come back after updating skills or assessments to view a real trend line.'}
              </p>
            </div>
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={history}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="date" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#0F172A', border: '1px solid #334155', borderRadius: '10px', fontSize: '12px' }} />
                  <Line type="monotone" dataKey="score" stroke="#4F8CFF" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="confidence" stroke="#22D3EE" strokeWidth={2} dot={{ r: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">Assessment performance</h2>
          {assessmentTrend.length === 0 ? (
            <div className="h-[220px] flex flex-col items-center justify-center text-center text-xs text-slate-500 px-6">
              <BarChart3 className="h-6 w-6 mb-2 text-slate-600" />
              <p>No assessments completed yet. Results will plot here once you submit a skill check.</p>
            </div>
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={assessmentTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#0F172A', border: '1px solid #334155', borderRadius: '10px', fontSize: '12px' }} />
                  <Line type="monotone" dataKey="score" stroke="#8B5CF6" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
      </div>

      {/* Activity log */}
      <Panel className="p-6 space-y-3">
        <h2 className="text-base font-semibold text-white">
          Recorded activity ({state.activityLog.length})
        </h2>
        {state.activityLog.length === 0 ? (
          <p className="text-sm text-slate-500">No logged activity yet.</p>
        ) : (
          <div className="divide-y divide-slate-800/80 max-h-[340px] overflow-y-auto">
            {state.activityLog.slice(0, 20).map((entry) => (
              <div key={entry.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-200">{entry.label}</span>
                <span className="text-slate-500 whitespace-nowrap">{formatShortDate(entry.timestamp)}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
};
