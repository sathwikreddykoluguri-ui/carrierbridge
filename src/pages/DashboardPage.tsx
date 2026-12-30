import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Compass,
  FolderGit2,
  GitCompare,
  Map,
  Target,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from 'recharts';
import { useCareerBridge } from '../app/CareerBridgeContext';
import {
  AnimatedNumber,
  Button,
  EmptyState,
  MethodologyInfo,
  PageHeader,
  Panel,
  ProgressBar,
  ScoreRing,
} from '../components/ui/primitives';
import { formatShortDate } from '../utils/cn';

export const DashboardPage: React.FC = () => {
  const { state, activeCareer, readiness, setCoachOpen } = useCareerBridge();
  const hasBaseline = state.profile.skills.length > 0 || state.profile.onboardingCompleted;

  if (!hasBaseline) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Welcome to CareerBridge"
          description="Set up your baseline profile and choose a target career to generate your deterministic readiness score and study plan."
        />
        <EmptyState
          icon={<Compass className="h-6 w-6" />}
          title="Complete your profile to unlock your dashboard"
          description="CareerBridge never populates fake progress charts. Add your current skills and pick a target career—it takes about 2 minutes."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/app/onboarding">
                <Button size="lg">
                  Start Onboarding
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/app/careers">
                <Button size="lg" variant="secondary">
                  Browse Careers First
                </Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const roadmapTasks = state.roadmap?.phases.flatMap((p) => p.tasks) || [];
  const completedTasks = roadmapTasks.filter((t) => t.status === 'completed').length;
  const roadmapPct = roadmapTasks.length > 0 ? Math.round((completedTasks / roadmapTasks.length) * 100) : 0;
  const nextTask = roadmapTasks.find((t) => t.status === 'in_progress') || roadmapTasks.find((t) => t.status === 'not_started');

  const profileChecks = [
    Boolean(state.profile.fullName.trim()),
    Boolean(state.profile.degree.trim() || state.profile.educationLevel.trim()),
    state.profile.skills.length > 0,
    state.profile.projects.length > 0 || state.profile.certifications.length > 0,
    Boolean(state.profile.primaryCareerId),
  ];
  const profileCompletionPct = Math.round(
    (profileChecks.filter(Boolean).length / profileChecks.length) * 100
  );

  const radarData = readiness.dimensions.map((d) => ({
    subject: d.label,
    score: d.score ?? 0,
    assessed: d.score !== null,
  }));

  const recentAssessment = state.assessmentHistory[0];
  const completedProjects = state.profile.projects.filter((p) => p.status === 'completed').length;

  const historyForCareer = state.readinessHistory.filter((h) => h.careerId === activeCareer.id);
  const delta =
    historyForCareer.length >= 2
      ? historyForCareer[historyForCareer.length - 1].score - historyForCareer[0].score
      : null;

  const nextActionText = readiness.missingCriticalSkills[0]
    ? `Address critical gap: ${readiness.missingCriticalSkills[0].skill} (currently ${readiness.missingCriticalSkills[0].currentLevel}/${readiness.missingCriticalSkills[0].requiredLevel})`
    : nextTask
      ? `Continue roadmap task: ${nextTask.title}`
      : 'Strengthen confidence by adding project or assessment evidence for self-reported skills.';

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hello${state.profile.fullName ? `, ${state.profile.fullName}` : ''}`}
        description={`Targeting ${activeCareer.title}${activeCareer.specialisationName ? ` (${activeCareer.specialisationName})` : ''} · ${activeCareer.domain} · Reference profile estimate`}
        action={
          <>
            <Link to="/app/analysis">
              <Button variant="secondary" size="sm">
                <Target className="h-4 w-4" />
                Full Analysis
              </Button>
            </Link>
            <Link to="/app/roadmap">
              <Button size="sm">
                <Map className="h-4 w-4" />
                Open Roadmap
              </Button>
            </Link>
          </>
        }
      />

      {profileCompletionPct < 100 && (
        <Panel subtle className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-200">Profile completion</span>
              <span className="font-mono text-cyan-300 tabular-nums">{profileCompletionPct}%</span>
            </div>
            <ProgressBar value={profileCompletionPct} tone="cyan" height="h-1.5" label="Profile completion" />
          </div>
          <Link to="/app/profile" className="shrink-0">
            <Button size="sm" variant="secondary">Complete Profile</Button>
          </Link>
        </Panel>
      )}

      {/* Top summary row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <Panel className="lg:col-span-5 p-6 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">Career readiness</h2>
              <p className="text-xs text-slate-400">Estimate against selected reference profile</p>
            </div>
            <MethodologyInfo text={readiness.methodology} />
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <ScoreRing score={readiness.score} size={136} strokeWidth={11} label="Readiness" />
            <div className="flex-1 w-full space-y-3 text-sm">
              <div className="flex justify-between items-baseline">
                <span className="text-slate-400 text-xs">Evidence confidence</span>
                <span className="font-mono text-sm text-cyan-300 tabular-nums">{readiness.confidenceScore}%</span>
              </div>
              <ProgressBar value={readiness.confidenceScore} tone="cyan" height="h-1.5" label="Evidence confidence" />
              <div className="flex justify-between items-baseline pt-1">
                <span className="text-slate-400 text-xs">Evidence-backed skills</span>
                <span className="font-mono text-sm text-slate-200 tabular-nums">{readiness.evidenceCoveragePct}%</span>
              </div>
              {delta !== null && (
                <p className="text-xs text-emerald-300 font-mono tabular-nums">
                  {delta >= 0 ? `+${delta}` : delta} pts since first snapshot
                </p>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-400 pt-3 border-t hairline-divider">
            Next recommended step: <span className="text-slate-200">{nextActionText}</span>
          </p>
        </Panel>

        <Panel className="lg:col-span-4 p-6 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-base font-semibold text-white">Readiness radar</h2>
            <Link to="/app/analysis" className="text-xs text-cyan-300 hover:text-cyan-200">
              Inspect →
            </Link>
          </div>
          <div className="flex-1 min-h-[220px] w-full">
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="72%">
                <PolarGrid stroke="rgba(148,163,184,0.16)" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: '#94A3B8', fontSize: 10 }}
                />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar
                  dataKey="score"
                  stroke="#4F8CFF"
                  fill="#4F8CFF"
                  fillOpacity={0.28}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-slate-500">
            Unassessed dimensions appear at 0 until evidence is added.
          </p>
        </Panel>

        <Panel className="lg:col-span-3 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-white">Progress snapshot</h2>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Roadmap completion</span>
                <span className="font-mono text-slate-200 tabular-nums">{roadmapPct}%</span>
              </div>
              <ProgressBar value={roadmapPct} height="h-1.5" label="Roadmap completion" />
              <p className="text-[11px] text-slate-500 tabular-nums">
                {roadmapTasks.length > 0
                  ? `${completedTasks} of ${roadmapTasks.length} tasks done`
                  : 'No roadmap generated yet'}
              </p>
            </div>

            <div className="pt-3 border-t hairline-divider grid grid-cols-2 gap-3 text-center">
              <div>
                <AnimatedNumber value={state.profile.skills.length} className="text-xl font-semibold text-white" />
                <p className="text-[11px] text-slate-400">Skills logged</p>
              </div>
              <div>
                <AnimatedNumber value={completedProjects} className="text-xl font-semibold text-white" />
                <p className="text-[11px] text-slate-400">Projects done</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCoachOpen(true)}
            className="w-full rounded-xl border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/18 px-3 py-2.5 text-xs font-medium text-cyan-200 transition-colors cursor-pointer text-left"
          >
            Coach tip: ask for a weekly study plan tailored to your {state.profile.weeklyHours}h schedule →
          </button>
        </Panel>
      </div>

      {/* Priority skill gaps & next milestone */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Panel className="lg:col-span-7 p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">Priority skill gaps</h2>
              <p className="text-xs text-slate-400">Ranked by gap size, requirement weight, and core status</p>
            </div>
            <Link to="/app/analysis" className="text-xs text-cyan-300 hover:text-cyan-200">
              See all ({readiness.improvementSkills.length}) →
            </Link>
          </div>

          {readiness.improvementSkills.length === 0 ? (
            <p className="text-sm text-emerald-300">
              You meet all target levels for this reference profile. Consider adding assessments or projects to strengthen evidence confidence.
            </p>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {readiness.improvementSkills.slice(0, 5).map((gap) => (
                <Link
                  key={gap.skill}
                  to={`/app/analysis?skill=${encodeURIComponent(gap.skill)}`}
                  className="py-3 flex items-center justify-between gap-4 hover:bg-white/[0.02] -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {gap.skill}
                      <span className="ml-2 text-xs text-slate-400 font-normal">
                        · {gap.priority} priority
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">{gap.recommendedAction}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs text-cyan-300 tabular-nums">
                      {gap.currentLevel}/{gap.requiredLevel}
                    </p>
                    <p className="text-[11px] text-slate-500">gap {gap.gap}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Panel>

        <div className="lg:col-span-5 space-y-5">
          <Panel className="p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Upcoming milestone</h2>
              <Link to="/app/roadmap" className="text-xs text-cyan-300 hover:text-cyan-200">
                Roadmap →
              </Link>
            </div>
            {nextTask ? (
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-white">{nextTask.title}</p>
                <p className="text-xs text-slate-400">
                  {nextTask.skill} · {nextTask.estimatedHours}h estimate · {nextTask.type}
                </p>
                <p className="text-xs text-slate-500">{nextTask.objective}</p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-400">No active roadmap yet. Generate a phased plan from your priority gaps.</p>
                <Link to="/app/roadmap">
                  <Button size="sm" variant="secondary">Generate Roadmap</Button>
                </Link>
              </div>
            )}
          </Panel>

          <Panel className="p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Recent assessment</h2>
              <Link to="/app/assessments" className="text-xs text-cyan-300 hover:text-cyan-200">
                Take check →
              </Link>
            </div>
            {recentAssessment ? (
              <div>
                <p className="text-sm font-medium text-white">
                  {recentAssessment.skill} — <span className="font-mono text-cyan-300 tabular-nums">{recentAssessment.score}%</span>
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Level {recentAssessment.level}/5 · {formatShortDate(recentAssessment.createdAt)}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                No assessments completed yet. Run a short skill check to move skills beyond self-reported status.
              </p>
            )}
          </Panel>
        </div>
      </div>

      {/* Action shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { to: '/app/career-compare', icon: GitCompare, title: 'Compare Careers', desc: 'Simulate up to 3 roles side-by-side' },
          { to: '/app/job-match', icon: Briefcase, title: 'Job Match Analyser', desc: 'Paste a job description for match scoring' },
          { to: '/app/projects', icon: FolderGit2, title: 'Smart Projects', desc: 'Pick portfolio builds targeting your gaps' },
          { to: '/app/portfolio', icon: Award, title: 'Evidence Portfolio', desc: 'Review verified & user-entered proof' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.to} to={item.to} className="block">
              <Panel subtle className="p-4 h-full glass-hover flex items-start gap-3">
                <Icon className="h-4 w-4 text-cyan-300 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-white">{item.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
                </div>
              </Panel>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
