import React, { useState } from 'react';
import { Mic, Send } from 'lucide-react';
import { useCareerBridge } from '../app/CareerBridgeContext';
import { apiPost, ApiError } from '../services/api/aiClient';
import {
  Button,
  ErrorBanner,
  PageHeader,
  Panel,
  inputClass,
  labelClass,
} from '../components/ui/primitives';
import type { InterviewMessageEval, InterviewSession } from '../types/career';
import { formatShortDate, uid } from '../utils/cn';

interface StartRes {
  openingNote: string;
  question: string;
  questionCategory: string;
  whatInterviewerLooksFor: string;
}

interface RespondRes {
  evaluation: InterviewMessageEval;
  isComplete: boolean;
  nextQuestion?: string;
  nextQuestionCategory?: string;
  finalSummary?: {
    overallFeedback: string;
    strongestAreas: string[];
    practicePriorities: string[];
    recommendedNextSteps: string[];
  };
}

export const InterviewPage: React.FC = () => {
  const { state, activeCareer, readiness, saveInterviewSession, toast } = useCareerBridge();

  const defaultRoleLabel = activeCareer.specialisationName
    ? `${activeCareer.title} (${activeCareer.specialisationName})`
    : activeCareer.title;
  const [roleTitle, setRoleTitle] = useState(defaultRoleLabel);
  const [level, setLevel] = useState<'intern' | 'entry' | 'intermediate'>('entry');
  const [mode, setMode] = useState<'technical' | 'behavioral' | 'project' | 'mixed'>('mixed');
  const [totalQuestions, setTotalQuestions] = useState(4);

  const [session, setSession] = useState<InterviewSession | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<{ text: string; category: string; hint?: string } | null>(null);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { data } = await apiPost<StartRes>('/api/ai/interview/start', {
        roleTitle: roleTitle.trim() || activeCareer.title,
        level,
        mode,
        focusSkills: readiness.gaps.slice(0, 5).map((g) => g.skill),
        projectContext: state.profile.projects[0]
          ? `${state.profile.projects[0].title}: ${state.profile.projects[0].description}`
          : undefined,
      });

      const created: InterviewSession = {
        id: uid('int'),
        roleTitle: roleTitle.trim() || activeCareer.title,
        level,
        mode,
        turns: [],
        createdAt: new Date().toISOString(),
      };
      setSession(created);
      setCurrentQuestion({
        text: data.question,
        category: data.questionCategory,
        hint: data.whatInterviewerLooksFor,
      });
      setAnswer('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to start mock interview.');
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !currentQuestion || !answer.trim()) return;
    setError(null);
    setLoading(true);

    const updatedHistory = [
      ...session.turns.map((t) => ({ question: t.question, answer: t.answer })),
      { question: currentQuestion.text, answer: answer.trim() },
    ];

    try {
      const { data } = await apiPost<RespondRes>('/api/ai/interview/respond', {
        roleTitle: session.roleTitle,
        level: session.level,
        mode: session.mode,
        questionNumber: updatedHistory.length,
        totalQuestions,
        history: updatedHistory,
      });

      const nextTurn = {
        question: currentQuestion.text,
        category: currentQuestion.category,
        answer: answer.trim(),
        evaluation: data.evaluation,
      };

      const nextSession: InterviewSession = {
        ...session,
        turns: [...session.turns, nextTurn],
        finalSummary: data.isComplete ? data.finalSummary : undefined,
        completedAt: data.isComplete ? new Date().toISOString() : undefined,
      };

      setSession(nextSession);
      setAnswer('');
      saveInterviewSession(nextSession);

      if (data.isComplete || !data.nextQuestion) {
        setCurrentQuestion(null);
        toast('Mock interview completed and saved.');
      } else {
        setCurrentQuestion({
          text: data.nextQuestion,
          category: data.nextQuestionCategory || mode,
        });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to evaluate answer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI interview simulator"
        description="Practice one question at a time with structured rubric feedback (clarity, depth, relevance). Feedback is constructive and does not predict real hiring outcomes."
      />

      {!session && (
        <Panel className="p-6">
          <h2 className="text-base font-semibold text-white mb-4">Configure a mock session</h2>
          <form onSubmit={startSession} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label htmlFor="int-role" className={labelClass}>Target role</label>
              <input id="int-role" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label htmlFor="int-level" className={labelClass}>Level</label>
              <select id="int-level" value={level} onChange={(e) => setLevel(e.target.value as typeof level)} className={inputClass}>
                <option value="intern">Intern</option>
                <option value="entry">Entry-level</option>
                <option value="intermediate">Intermediate</option>
              </select>
            </div>
            <div>
              <label htmlFor="int-mode" className={labelClass}>Interview mode</label>
              <select id="int-mode" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} className={inputClass}>
                <option value="mixed">Mixed</option>
                <option value="technical">Technical</option>
                <option value="behavioral">Behavioral</option>
                <option value="project">Project discussion</option>
              </select>
            </div>
            <div>
              <label htmlFor="int-count" className={labelClass}>Questions</label>
              <select id="int-count" value={totalQuestions} onChange={(e) => setTotalQuestions(Number(e.target.value))} className={inputClass}>
                <option value={3}>3 questions</option>
                <option value={4}>4 questions</option>
                <option value={6}>6 questions</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between pt-1">
              <p className="text-xs text-slate-500">Text-based mock interview (voice input not configured in this build).</p>
              <Button type="submit" loading={loading}>
                <Mic className="h-4 w-4" />
                Start Mock Interview
              </Button>
            </div>
          </form>
        </Panel>
      )}

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {session && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-white">
              {session.roleTitle} · {session.mode} · {session.level} ({currentQuestion ? `${session.turns.length}/${totalQuestions}` : `${session.turns.length}`} answered)
            </p>
            <Button variant="ghost" size="sm" onClick={() => { setSession(null); setCurrentQuestion(null); }}>
              New session
            </Button>
          </div>

          {session.turns.map((turn, idx) => (
            <Panel key={idx} subtle className="p-5 space-y-3">
              <p className="text-xs text-cyan-300">Question {idx + 1} · {turn.category}</p>
              <p className="text-sm font-medium text-white">{turn.question}</p>
              <p className="text-sm text-slate-300 bg-slate-900/60 rounded-xl p-3 border border-slate-800 whitespace-pre-wrap">
                {turn.answer}
              </p>
              {turn.evaluation && (
                <div className="pt-2 border-t hairline-divider space-y-2 text-xs">
                  <p className="font-mono text-slate-300 tabular-nums">
                    Rubric: Clarity {turn.evaluation.clarity}/5 · Depth {turn.evaluation.depth}/5 · Relevance {turn.evaluation.relevance}/5
                  </p>
                  <p className="text-emerald-300">Strengths: {turn.evaluation.strengths.join(' · ')}</p>
                  <p className="text-amber-300">Gaps: {turn.evaluation.gaps.join(' · ')}</p>
                  <p className="text-slate-300">
                    <span className="text-slate-400">Improved approach:</span> {turn.evaluation.improvedApproach}
                  </p>
                </div>
              )}
            </Panel>
          ))}

          {currentQuestion && (
            <Panel className="p-6 space-y-4">
              <div>
                <p className="text-xs text-cyan-300">
                  Question {session.turns.length + 1} of {totalQuestions} · {currentQuestion.category}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-white">{currentQuestion.text}</h3>
                {currentQuestion.hint && (
                  <p className="mt-1.5 text-xs text-slate-400">Focus: {currentQuestion.hint}</p>
                )}
              </div>
              <form onSubmit={submitAnswer} className="space-y-3">
                <textarea
                  rows={5}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Structure your answer clearly (context, reasoning, trade-offs, outcome)..."
                  className={inputClass}
                />
                <div className="flex justify-end">
                  <Button type="submit" loading={loading} disabled={!answer.trim()}>
                    <Send className="h-4 w-4" />
                    Submit Answer
                  </Button>
                </div>
              </form>
            </Panel>
          )}

          {session.finalSummary && (
            <Panel className="p-6 space-y-3">
              <h3 className="text-lg font-semibold text-white">Session summary</h3>
              <p className="text-sm text-slate-200 leading-relaxed">{session.finalSummary.overallFeedback}</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 text-xs">
                <div>
                  <p className="font-medium text-emerald-300 mb-1">Strongest areas</p>
                  <ul className="list-disc list-inside text-slate-300 space-y-1">
                    {session.finalSummary.strongestAreas.map((s) => <li key={s}>{s}</li>)}
                  </ul>
                </div>
                <div>
                  <p className="font-medium text-amber-300 mb-1">Practice priorities</p>
                  <ul className="list-disc list-inside text-slate-300 space-y-1">
                    {session.finalSummary.practicePriorities.map((s) => <li key={s}>{s}</li>)}
                  </ul>
                </div>
                <div>
                  <p className="font-medium text-cyan-300 mb-1">Next steps</p>
                  <ul className="list-disc list-inside text-slate-300 space-y-1">
                    {session.finalSummary.recommendedNextSteps.map((s) => <li key={s}>{s}</li>)}
                  </ul>
                </div>
              </div>
            </Panel>
          )}
        </div>
      )}

      {/* History */}
      <Panel className="p-6 space-y-3">
        <h2 className="text-base font-semibold text-white">
          Saved mock interviews ({state.interviewHistory.length})
        </h2>
        {state.interviewHistory.length === 0 ? (
          <p className="text-sm text-slate-500">No interview sessions saved yet.</p>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {state.interviewHistory.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-medium text-white">
                    {item.roleTitle} · {item.mode} ({item.level})
                  </p>
                  <p className="text-xs text-slate-400">
                    {formatShortDate(item.createdAt)} · {item.turns.length} turns
                  </p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => { setSession(item); setCurrentQuestion(null); }}>
                  View
                </Button>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
};
