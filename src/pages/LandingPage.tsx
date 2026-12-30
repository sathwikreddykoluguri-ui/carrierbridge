import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, Lock, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { CareerBridgeLogo } from '../components/layout/CareerBridgeLogo';
import { Button, Panel, ProgressBar, ScoreRing } from '../components/ui/primitives';
import { ENRICHED_CURATED_CAREERS } from '../data/careerTaxonomy';
import { CAREER_DOMAINS } from '../data/careerDomains';

const SAMPLE_PREVIEW_DATA = [
  {
    id: 'full-stack-developer',
    role: 'Full Stack Developer',
    score: 68,
    confidence: 62,
    skills: [
      { name: 'React & TypeScript', cur: 3, req: 4 },
      { name: 'SQL & PostgreSQL', cur: 2, req: 3 },
      { name: 'REST API Design', cur: 3, req: 3 },
      { name: 'Testing Fundamentals', cur: 1, req: 2 },
    ],
    nextTask: 'Build validated Express endpoints with PostgreSQL joins',
  },
  {
    id: 'ai-ml-engineer',
    role: 'AI / ML Engineer',
    score: 54,
    confidence: 48,
    skills: [
      { name: 'Python', cur: 3, req: 4 },
      { name: 'Machine Learning', cur: 2, req: 4 },
      { name: 'Model Evaluation', cur: 1, req: 3 },
      { name: 'LLM & Prompting', cur: 3, req: 3 },
    ],
    nextTask: 'Compare baseline vs cross-validated model metrics',
  },
  {
    id: 'data-analyst',
    role: 'Data Analyst',
    score: 76,
    confidence: 71,
    skills: [
      { name: 'SQL & PostgreSQL', cur: 3, req: 4 },
      { name: 'Data Visualization', cur: 4, req: 4 },
      { name: 'Spreadsheets & Excel', cur: 4, req: 4 },
      { name: 'Metric Definition', cur: 2, req: 3 },
    ],
    nextTask: 'Design a Day-7 retention cohort report with guardrails',
  },
];

const FAQS = [
  {
    q: 'How is the readiness score calculated?',
    a: 'Every readiness score is computed deterministically in application code using weighted attainment: Σ(weight × min(current ÷ required, 1)) ÷ Σ(weight) × 100. AI explains the results and suggests actions, but never invents or overrides your numeric score.',
  },
  {
    q: 'Where is my profile and progress stored?',
    a: 'Your profile, skills, roadmaps, assessments, and portfolio items are saved privately under your authenticated CareerBridge account in Firestore with strict owner-only access rules. Other users cannot view or modify your data.',
  },
  {
    q: 'Do you fabricate resource links or job match guarantees?',
    a: 'No. Only official, verified documentation links are clickable URLs. Additional study suggestions provide honest search phrases rather than guessed links, and readiness or job-match scores are clearly labelled as reference estimates—never hiring probabilities.',
  },
  {
    q: 'How are uploaded resumes and pasted job descriptions protected?',
    a: 'Resume extraction requires explicit consent before sending content to the server-side Gemini endpoint. Both resumes and job descriptions are wrapped as untrusted data with prompt-injection protections, and extracted skills are shown for your review before anything is saved.',
  },
];

export const LandingPage: React.FC = () => {
  const [previewIdx, setPreviewIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const preview = SAMPLE_PREVIEW_DATA[previewIdx];

  return (
    <div className="min-h-screen bg-[#070B18] text-slate-100">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 border-b hairline-divider bg-[#070B18]/80 backdrop-blur-md">
        <div className="max-w-[1200px] mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-8">
          <a href="#top" aria-label="CareerBridge home" className="whitespace-nowrap shrink-0">
            <CareerBridgeLogo />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300" aria-label="Landing navigation">
            <a href="#capabilities" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#roles" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Roles
            </a>
            <a href="#faq" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link to="/login" className="text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap">
              Sign In
            </Link>
            <Link to="/register" className="shrink-0">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 space-y-6"
            >
              <p className="text-xs font-medium text-cyan-300 tracking-wide">
                Deterministic readiness scoring · Adaptive study roadmaps
              </p>
              <h1
                className="font-display font-bold tracking-tight text-white leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.6rem)', textWrap: 'balance' }}
              >
                Bridge the gap between where you are and the career you want.
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                CareerBridge turns your current skills, projects, and target role into a transparent skill-gap analysis, adaptive weekly roadmap, practice assessments, and interview prep—all in one workspace.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to="/app/onboarding">
                  <Button size="lg">
                    Build My Readiness Plan
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/app/dashboard">
                  <Button size="lg" variant="secondary">
                    Open Workspace
                  </Button>
                </Link>
              </div>

              <p className="text-xs text-slate-400">
                {ENRICHED_CURATED_CAREERS.length} curated roles across {CAREER_DOMAINS.length} domains · Private cloud sync · Server-side Gemini AI
              </p>
            </motion.div>

            {/* Interactive Product Preview (clearly labelled illustrative sample) */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <Panel className="p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b hairline-divider">
                  <div>
                    <h2 className="text-sm font-semibold text-white">Interactive readiness preview</h2>
                    <p className="text-xs text-slate-400">Illustrative sample data · Switch role to preview</p>
                  </div>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900/90 border border-slate-800">
                    {SAMPLE_PREVIEW_DATA.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setPreviewIdx(idx)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          previewIdx === idx
                            ? 'bg-blue-500/25 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {idx === 0 ? 'Full Stack' : idx === 1 ? 'AI / ML' : 'Analyst'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <ScoreRing score={preview.score} size={132} strokeWidth={11} label="Sample score" />
                  <div className="flex-1 w-full space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-base font-semibold text-white">{preview.role}</span>
                      <span className="text-xs font-mono text-slate-400 tabular-nums">
                        {preview.confidence}% evidence confidence
                      </span>
                    </div>
                    {preview.skills.map((sk) => (
                      <div key={sk.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-300">{sk.name}</span>
                          <span className="font-mono text-slate-400 tabular-nums">
                            {sk.cur}/{sk.req}
                          </span>
                        </div>
                        <ProgressBar
                          value={Math.min(sk.cur / sk.req, 1) * 100}
                          tone={sk.cur >= sk.req ? 'emerald' : sk.cur + 1 >= sk.req ? 'cyan' : 'brand'}
                          height="h-1.5"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t hairline-divider flex items-center justify-between gap-4 text-xs">
                  <span className="text-slate-400">
                    Next focus: <span className="text-slate-200">{preview.nextTask}</span>
                  </span>
                  <Link to="/app/career-compare" className="text-cyan-300 hover:text-cyan-200 whitespace-nowrap shrink-0">
                    Compare roles →
                  </Link>
                </div>
              </Panel>
            </motion.div>
          </div>
        </section>

        {/* Capabilities — Asymmetric Bento */}
        <section id="capabilities" className="max-w-[1200px] mx-auto px-5 sm:px-8 py-16 border-t hairline-divider">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-white">
              Built for evidence-based career preparation
            </h2>
            <p className="mt-3 text-slate-400 text-base leading-relaxed">
              Separate self-reported skills from project- and assessment-backed capabilities, with transparent math at every step.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Panel className="md:col-span-2 p-7 glass-hover">
              <p className="text-xs font-mono text-cyan-300">01. Skill-Gap Analysis & Readiness Radar</p>
              <h3 className="mt-2 text-xl font-semibold text-white">
                Know exactly which skills hold your readiness back
              </h3>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed max-w-xl">
                CareerBridge normalizes skill aliases, compares your current 0–5 proficiency against weighted role requirements, and maps gaps across technical knowledge, projects, assessments, and communication—marking unassessed dimensions honestly.
              </p>
            </Panel>

            <Panel className="p-7 glass-hover">
              <p className="text-xs font-mono text-violet-300">02. Multi-Career Simulator</p>
              <h3 className="mt-2 text-xl font-semibold text-white">
                Compare up to three target paths
              </h3>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                See shared skill overlap, unique missing skills, and estimated study hours on the same consistent baseline.
              </p>
            </Panel>

            <Panel className="p-7 glass-hover">
              <p className="text-xs font-mono text-blue-300">03. Adaptive Roadmap</p>
              <h3 className="mt-2 text-xl font-semibold text-white">
                Weekly milestones tailored to your schedule
              </h3>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Generate phased study tasks matched to your weekly hours and learning format, with status tracking, notes, and rescheduling.
              </p>
            </Panel>

            <Panel className="md:col-span-2 p-7 glass-hover">
              <p className="text-xs font-mono text-cyan-300">04. Assessments, Projects, Job Match & Interview Prep</p>
              <h3 className="mt-2 text-xl font-semibold text-white">
                Close gaps and prove them in your portfolio
              </h3>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed max-w-xl">
                Generate calibrated skill checks with rubric feedback, scope realistic portfolio projects, paste real job descriptions for editable match scoring, and practice role-specific mock interviews one question at a time.
              </p>
            </Panel>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="max-w-[1200px] mx-auto px-5 sm:px-8 py-16 border-t hairline-divider">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-white">
              How the CareerBridge workflow runs
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                step: '01. Profile your baseline',
                body: 'Enter your current skills, projects, and weekly study hours—or import a resume with explicit consent and review every extracted skill before saving.',
              },
              {
                step: '02. Diagnose & compare',
                body: 'Measure deterministic readiness against curated reference roles or custom AI-extracted profiles, then inspect priority gaps on the Readiness Radar.',
              },
              {
                step: '03. Build verifiable evidence',
                body: 'Work through your adaptive roadmap, take skill assessments, complete projects, practice interviews, and log evidence into your Skill Twin and portfolio.',
              },
            ].map((item) => (
              <div key={item.step} className="space-y-2.5 pt-4 border-t border-slate-800">
                <h3 className="text-base font-semibold text-white">{item.step}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Curated Roles */}
        <section id="roles" className="max-w-[1200px] mx-auto px-5 sm:px-8 py-16 border-t hairline-divider">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-white">
                {ENRICHED_CURATED_CAREERS.length} curated roles across {CAREER_DOMAINS.length} domains
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Editable starting baselines spanning software, AI/data, cloud, security, healthcare, finance, and design—with specialisations and custom role discovery.
              </p>
            </div>
            <Link to="/app/careers">
              <Button variant="secondary" size="sm">
                Explore All {ENRICHED_CURATED_CAREERS.length} Roles
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ENRICHED_CURATED_CAREERS.slice(0, 12).map((c) => (
              <Link key={c.id} to="/app/careers" className="block">
                <Panel subtle className="p-4 h-full glass-hover">
                  <p className="text-sm font-semibold text-white">{c.title}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {c.domain} · {c.requirements.length} skills
                  </p>
                </Panel>
              </Link>
            ))}
          </div>
        </section>

        {/* Trust & Privacy */}
        <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-16 border-t hairline-divider">
          <Panel className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            <div>
              <ShieldCheck className="h-6 w-6 text-cyan-300 mb-3" />
              <h2 className="font-display text-2xl font-semibold text-white">
                Transparent math and honest AI boundaries
              </h2>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                Readiness and job-match scores are deterministic calculations you can inspect anytime. Gemini runs strictly on the server for extraction, explanations, planning, and coaching—never exposing API keys to the browser or inventing resource URLs, certificates, or hiring probabilities.
              </p>
            </div>
            <div className="space-y-3 text-sm text-slate-300">
              <div className="flex items-start gap-3">
                <Lock className="h-4 w-4 text-blue-400 shrink-0 mt-1" />
                <p>Uploaded resumes and pasted job descriptions are treated as untrusted data and require consent before AI extraction.</p>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-1" />
                <p>Workspace data is isolated privately per authenticated account in Firestore with full JSON export and account deletion controls.</p>
              </div>
            </div>
          </Panel>
        </section>

        {/* FAQ */}
        <section id="faq" className="max-w-[1200px] mx-auto px-5 sm:px-8 py-16 border-t hairline-divider">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-white mb-8">
            Frequently asked questions
          </h2>
          <div className="divide-y divide-slate-800/80 border-y border-slate-800/80">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-base font-medium text-white">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-400 transition-transform shrink-0 ${
                        isOpen ? 'rotate-180 text-cyan-300' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 text-sm text-slate-400 leading-relaxed max-w-3xl">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-14 text-center space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
              Ready to map your real skill gaps?
            </h2>
            <p className="text-sm text-slate-400">
              Takes about 2 minutes to set up your baseline and unlock your workspace.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link to="/app/onboarding">
                <Button size="lg">
                  Start CareerBridge
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="ghost">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t hairline-divider py-10">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <CareerBridgeLogo />
          <div className="flex items-center gap-6">
            <Link to="/app/dashboard" className="hover:text-slate-300">Dashboard</Link>
            <Link to="/app/careers" className="hover:text-slate-300">Careers</Link>
            <Link to="/app/settings" className="hover:text-slate-300">Privacy & Settings</Link>
          </div>
          <span>© {new Date().getFullYear()} CareerBridge</span>
        </div>
      </footer>
    </div>
  );
};
