import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import authVisual from '../../assets/images/careerbridge_auth_visual_1798612132478.jpg';
import { CareerBridgeLogo } from '../layout/CareerBridgeLogo';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const HIGHLIGHTS = [
  'Deterministic readiness scoring tied to real skill evidence',
  'Adaptive learning roadmaps personalized to your schedule',
  'Owner-isolated cloud profile synced across every session',
];

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  title,
  subtitle,
  children,
  footer,
}) => {
  return (
    <div className="min-h-screen bg-[#070B18] text-slate-100 relative overflow-hidden flex flex-col">
      {/* Subtle ambient background glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-blue-600/12 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-40 -right-40 h-[520px] w-[520px] rounded-full bg-violet-600/12 blur-[120px]"
      />

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 relative z-10">
        {/* Desktop left editorial panel */}
        <aside className="hidden lg:flex lg:col-span-5 xl:col-span-6 relative flex-col justify-between p-10 xl:p-14 border-r hairline-divider overflow-hidden bg-[#060A16]">
          <img
            src={authVisual}
            alt="Rising translucent career readiness pathways"
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#070B18] via-[#070B18]/45 to-[#070B18]/65"
          />

          <div className="relative z-10">
            <Link to="/" aria-label="CareerBridge home" className="inline-flex">
              <CareerBridgeLogo />
            </Link>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 max-w-lg space-y-6"
          >
            <p className="text-xs font-medium tracking-wider uppercase text-cyan-300/90">
              Career Readiness Platform
            </p>
            <h2 className="font-display text-3xl xl:text-4xl font-bold text-white leading-[1.12] tracking-tight">
              Turn skill gaps into a clear, measurable path to your target role.
            </h2>
            <p className="text-sm text-slate-300/90 leading-relaxed">
              Track verified skills, simulate career transitions, build portfolio proof, and practice interviews—all grounded in your private CareerBridge account.
            </p>

            <ul className="space-y-2.5 pt-2">
              {HIGHLIGHTS.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-slate-200/90">
                  <CheckCircle2 className="h-4 w-4 text-cyan-300 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          <div className="relative z-10 flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>Private account isolation & server-verified AI sessions</span>
          </div>
        </aside>

        {/* Right glassmorphism auth panel */}
        <main className="lg:col-span-7 xl:col-span-6 flex flex-col justify-between px-5 py-8 sm:px-10 lg:px-14">
          <div className="lg:hidden mb-6">
            <Link to="/" aria-label="CareerBridge home" className="inline-flex">
              <CareerBridgeLogo />
            </Link>
          </div>

          <div className="flex-1 flex items-center justify-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-[440px]"
            >
              <div className="relative rounded-2xl border border-slate-700/60 bg-[#0D1429]/75 backdrop-blur-xl shadow-2xl shadow-black/40 p-6 sm:p-8">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent"
                />

                <div className="mb-6">
                  <h1 className="font-display text-2xl font-bold text-white tracking-tight">
                    {title}
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
                    {subtitle}
                  </p>
                </div>

                {children}

                {footer && (
                  <div className="mt-6 pt-5 border-t hairline-divider text-center text-sm text-slate-400">
                    {footer}
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          <div className="mt-8 text-center text-xs text-slate-500">
            <Link to="/" className="hover:text-slate-300 transition-colors">
              ← Back to CareerBridge home
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
};
