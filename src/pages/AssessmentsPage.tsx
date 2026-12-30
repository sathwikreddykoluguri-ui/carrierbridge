import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Award, CheckCircle2 } from 'lucide-react';
import { useCareerBridge } from '../app/CareerBridgeContext';
import { apiPost, ApiError } from '../services/api/aiClient';
import { normalizeSkillName } from '../services/scoring/engine';
import {
  Button,
  ErrorBanner,
  PageHeader,
  Panel,
  ProgressBar,
  inputClass,
  labelClass,
} from '../components/ui/primitives';
import { PROFICIENCY_LABELS, type AssessmentAttempt, type AssessmentQuestion } from '../types/career';
import { formatShortDate, uid } from '../utils/cn';

interface GenerateRes {
  skill: string;
  level: number;
  scoringCriteria: string;
  questions: AssessmentQuestion[];
}

interface GradeRes {
  questionFeedback: Array<{
    id: string;
    scoreOutOf100: number;
    isCorrectOrStrong: boolean;
    feedback: string;
    misconceptionToFix: string;
  }>;
  overallSummary: string;
  recommendedNextAction: string;
  confidenceNote: string;
  suggestedProficiencyDelta: 'none' | 'reinforce_prerequisite' | 'ready_for_next';
}

export const AssessmentsPage: React.FC = () => {
  const { state, activeCareer, readiness, saveAssessmentAttempt, toast } = useCareerBridge();
  const [searchParams] = useSearchParams();

  const defaultSkill = searchParams.get('skill') || readiness.improvementSkills[0]?.skill || 'JavaScript';
  const [skill, setSkill] = useState(defaultSkill);
  const [level, setLevel] = useState(2);
  const [count, setCount] = useState(5);

  const [generating, setGenerating] = useState(false);
  const [grading, setGrading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeTest, setActiveTest] = useState<GenerateRes | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [latestResult, setLatestResult] = useState<AssessmentAttempt | null>(null);

  useEffect(() => {
    const q = searchParams.get('skill');
    if (q) setSkill(q);
  }, [searchParams]);

  const startAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skill.trim()) return;
    setError(null);
    setLatestResult(null);
    setGenerating(true);
    try {
      const { data } = await apiPost<GenerateRes>('/api/ai/generate-assessment', {
        skill: skill.trim(),
        level,
        questionCount: count,
        careerTitle: activeCareer.title,
      });
      setActiveTest(data);
      setAnswers({});
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to generate assessment.');
    } finally {
      setGenerating(false);
    }
  };

  const submitAssessment = async () => {
    if (!activeTest) return;
    setError(null);
    setGrading(true);
    try {
      const payload = {
        skill: activeTest.skill,
        level: activeTest.level,
        questions: activeTest.questions.map((q) => ({
          id: q.id,
          type: q.type,
          prompt: q.prompt,
          options: q.options,
          correctOptionIndex: q.correctOptionIndex,
          sampleAnswer: q.sampleAnswer,
          userAnswer: answers[q.id] || '(No answer provided)',
        })),
      };

      const { data } = await apiPost<GradeRes>('/api/ai/grade-assessment', payload);
      const qResults = activeTest.questions.map((q) => {
        const fb = data.questionFeedback.find((f) => f.id === q.id);
        const rawAnswer = answers[q.id] || '';
        const isDeterministicMcq =
          q.type === 'mcq' && typeof q.correctOptionIndex === 'number';
        const match = rawAnswer.match(/^(\d+):/);
        const chosenIdx = match ? Number(match[1]) : null;
        const deterministicScore = isDeterministicMcq
          ? chosenIdx === q.correctOptionIndex
            ? 100
            : 0
          : null;
        return {
          id: q.id,
          prompt: q.prompt,
          type: q.type,
          userAnswer: rawAnswer || '(No answer provided)',
          scoreOutOf100:
            deterministicScore !== null
              ? deterministicScore
              : Math.max(0, Math.min(100, Math.round(fb?.scoreOutOf100 ?? 0))),
          isCorrectOrStrong:
            deterministicScore !== null
              ? deterministicScore === 100
              : Boolean(fb?.isCorrectOrStrong),
          feedback: fb?.feedback || q.explanation,
          misconceptionToFix: fb?.misconceptionToFix || '',
          sampleAnswer: q.sampleAnswer,
        };
      });

      const avgScore =
        qResults.length > 0
          ? Math.round(qResults.reduce((acc, r) => acc + r.scoreOutOf100, 0) / qResults.length)
          : 0;

      const attempt: AssessmentAttempt = {
        id: uid('asmt'),
        skill: activeTest.skill,
        canonicalName: normalizeSkillName(activeTest.skill),
        level: activeTest.level,
        score: avgScore,
        scoringCriteria: activeTest.scoringCriteria,
        overallSummary: data.overallSummary,
        recommendedNextAction: data.recommendedNextAction,
        confidenceNote: data.confidenceNote,
        suggestedProficiencyDelta: data.suggestedProficiencyDelta,
        questionResults: qResults,
        createdAt: new Date().toISOString(),
      };

      saveAssessmentAttempt(attempt, true);
      setLatestResult(attempt);
      setActiveTest(null);
      toast(`Assessment graded (${avgScore}%). Evidence added to Skill Twin.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to grade submission right now.');
    } finally {
      setGrading(false);
    }
  };

  const skillOptions = Array.from(
    new Set([
      ...readiness.gaps.map((g) => g.skill),
      ...state.profile.skills.map((s) => s.canonicalName),
    ])
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI skill assessments"
        description="Answers stay hidden until you submit. Results are rubric-graded and recorded as system-generated assessment evidence."
      />

      {!activeTest && (
        <Panel className="p-6">
          <h2 className="text-base font-semibold text-white mb-4">Start a new skill check</h2>
          <form onSubmit={startAssessment} className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
            <div className="sm:col-span-2">
              <label htmlFor="asmt-skill" className={labelClass}>Skill to assess</label>
              <input
                id="asmt-skill"
                list="cb-skill-list"
                value={skill}
                onChange={(e) => setSkill(e.target.value)}
                placeholder="e.g., React, SQL & PostgreSQL, Python"
                className={inputClass}
              />
              <datalist id="cb-skill-list">
                {skillOptions.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
            <div>
              <label htmlFor="asmt-level" className={labelClass}>Target level</label>
              <select
                id="asmt-level"
                value={level}
                onChange={(e) => setLevel(Number(e.target.value))}
                className={inputClass}
              >
                {([1, 2, 3, 4, 5] as const).map((l) => (
                  <option key={l} value={l}>{l} — {PROFICIENCY_LABELS[l]}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="asmt-count" className={labelClass}>Questions</label>
              <select
                id="asmt-count"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className={inputClass}
              >
                <option value={3}>3 questions</option>
                <option value={5}>5 questions</option>
                <option value={7}>7 questions</option>
              </select>
            </div>
            <div className="sm:col-span-4 flex justify-end">
              <Button type="submit" loading={generating}>
                <Award className="h-4 w-4" />
                Generate Assessment
              </Button>
            </div>
          </form>
        </Panel>
      )}

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {/* Active Assessment */}
      {activeTest && (
        <Panel className="p-6 space-y-6">
          <div className="pb-4 border-b hairline-divider">
            <p className="text-xs text-cyan-300">
              In progress · Level {activeTest.level}/5 · {activeTest.questions.length} questions
            </p>
            <h2 className="mt-1 text-xl font-semibold text-white">{activeTest.skill} Assessment</h2>
            <p className="mt-1 text-xs text-slate-400">Rubric: {activeTest.scoringCriteria}</p>
          </div>

          <div className="space-y-6">
            {activeTest.questions.map((q, idx) => (
              <div key={q.id} className="space-y-3 pb-5 border-b hairline-divider last:border-b-0">
                <p className="text-xs text-slate-400">
                  Question {idx + 1} · {q.type.replace('_', ' ')}
                </p>
                <p className="text-sm font-medium text-white leading-relaxed whitespace-pre-wrap">{q.prompt}</p>

                {q.type === 'mcq' && q.options && q.options.length > 0 ? (
                  <div className="space-y-2">
                    {q.options.map((opt, oi) => {
                      const val = `${oi}: ${opt}`;
                      const checked = answers[q.id] === val;
                      return (
                        <label
                          key={oi}
                          className={`flex items-start gap-3 rounded-xl border p-3 text-sm cursor-pointer transition-colors ${
                            checked
                              ? 'bg-blue-500/15 border-blue-400/50 text-white'
                              : 'bg-slate-900/50 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            checked={checked}
                            onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: val }))}
                            className="mt-1"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <textarea
                    rows={3}
                    value={answers[q.id] || ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Write your concise explanation or solution..."
                    className={inputClass}
                  />
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <Button variant="ghost" onClick={() => setActiveTest(null)}>
              Cancel attempt
            </Button>
            <Button onClick={submitAssessment} loading={grading}>
              <CheckCircle2 className="h-4 w-4" />
              Submit & Grade
            </Button>
          </div>
        </Panel>
      )}

      {/* Latest Graded Result */}
      {latestResult && (
        <Panel className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b hairline-divider">
            <div>
              <p className="text-xs text-emerald-300">Graded & logged to Skill Twin</p>
              <h2 className="text-xl font-semibold text-white">
                {latestResult.skill} — {latestResult.score}%
              </h2>
            </div>
            <span className="text-xs text-slate-400">Level {latestResult.level}/5</span>
          </div>
          <ProgressBar
            value={latestResult.score}
            tone={latestResult.score >= 70 ? 'emerald' : latestResult.score >= 45 ? 'amber' : 'rose'}
          />
          <p className="text-sm text-slate-200 leading-relaxed">{latestResult.overallSummary}</p>
          <p className="text-xs text-cyan-300">Next action: {latestResult.recommendedNextAction}</p>
          <p className="text-xs text-slate-500">{latestResult.confidenceNote}</p>

          <div className="space-y-3 pt-2">
            {latestResult.questionResults.map((qr, idx) => (
              <div key={qr.id} className="rounded-xl bg-slate-900/60 border border-slate-800 p-4 space-y-1.5 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="font-medium text-white">Q{idx + 1}: {qr.prompt.slice(0, 100)}</span>
                  <span className="font-mono text-cyan-300 tabular-nums shrink-0">{qr.scoreOutOf100}/100</span>
                </div>
                <p className="text-slate-400">Your answer: <span className="text-slate-200">{qr.userAnswer}</span></p>
                <p className="text-slate-300">{qr.feedback}</p>
                {qr.misconceptionToFix && (
                  <p className="text-amber-300">Review: {qr.misconceptionToFix}</p>
                )}
                <p className="text-slate-500">Reference answer: {qr.sampleAnswer}</p>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {/* Assessment History */}
      <Panel className="p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">
          Assessment history ({state.assessmentHistory.length})
        </h2>
        {state.assessmentHistory.length === 0 ? (
          <p className="text-sm text-slate-500">No assessments recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {state.assessmentHistory.map((item) => (
              <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-medium text-white">
                    {item.skill} · Level {item.level}/5
                  </p>
                  <p className="text-xs text-slate-400">
                    {formatShortDate(item.createdAt)} · {item.questionResults.length} questions
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-mono text-cyan-300 tabular-nums">{item.score}%</span>
                  <Button size="sm" variant="ghost" onClick={() => setLatestResult(item)}>
                    Review
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
};
