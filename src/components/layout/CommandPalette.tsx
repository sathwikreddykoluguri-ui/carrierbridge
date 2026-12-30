import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Compass, Search, X } from 'lucide-react';
import { useCareerBridge } from '../../app/CareerBridgeContext';
import { searchCareers } from '../../data/careerTaxonomy';

export const NAV_ITEMS = [
  { group: 'Overview', label: 'Dashboard', to: '/app/dashboard' },
  { group: 'Overview', label: 'Skill-Gap Analysis', to: '/app/analysis' },
  { group: 'Overview', label: 'Skill Twin', to: '/app/skill-twin' },
  { group: 'Explore', label: 'Career Explorer', to: '/app/careers' },
  { group: 'Explore', label: 'Compare Careers', to: '/app/career-compare' },
  { group: 'Explore', label: 'Job Match Analyser', to: '/app/job-match' },
  { group: 'Build', label: 'Learning Roadmap', to: '/app/roadmap' },
  { group: 'Build', label: 'Resource Library', to: '/app/resources' },
  { group: 'Build', label: 'Skill Assessments', to: '/app/assessments' },
  { group: 'Build', label: 'Smart Projects', to: '/app/projects' },
  { group: 'Prepare', label: 'Interview Simulator', to: '/app/interview' },
  { group: 'Prepare', label: 'Evidence Portfolio', to: '/app/portfolio' },
  { group: 'Prepare', label: 'Progress & Analytics', to: '/app/analytics' },
  { group: 'Account', label: 'Profile', to: '/app/profile' },
  { group: 'Account', label: 'Onboarding Wizard', to: '/app/onboarding' },
  { group: 'Account', label: 'Settings & Privacy', to: '/app/settings' },
];

export const CommandPalette: React.FC = () => {
  const { commandOpen, setCommandOpen, allCareers, setPrimaryCareer, toast } = useCareerBridge();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const filteredNav = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NAV_ITEMS.slice(0, 8);
    return NAV_ITEMS.filter(
      (n) => n.label.toLowerCase().includes(q) || n.group.toLowerCase().includes(q)
    );
  }, [query]);

  const filteredCareers = useMemo(() => {
    const q = query.trim();
    if (!q) return allCareers.slice(0, 5);
    return searchCareers(allCareers, { query: q }).slice(0, 8);
  }, [query, allCareers]);

  const close = React.useCallback(() => {
    setCommandOpen(false);
    setQuery('');
  }, [setCommandOpen]);

  React.useEffect(() => {
    if (!commandOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandOpen, close]);

  if (!commandOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Quick navigation search"
      onClick={close}
    >
      <div
        className="w-full max-w-xl rounded-2xl glass-panel overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b hairline-divider">
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a screen or search 22 domains, roles, skills (e.g. k8s, aws, llm)..."
            className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
          <button
            onClick={close}
            aria-label="Close search"
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
          {filteredNav.length > 0 && (
            <div>
              <p className="px-3 py-1 text-xs font-medium text-slate-500">Pages</p>
              {filteredNav.map((item) => (
                <button
                  key={item.to}
                  onClick={() => {
                    navigate(item.to);
                    close();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-sm text-slate-200 hover:bg-white/6 hover:text-white transition-colors cursor-pointer"
                >
                  <span>
                    {item.label}
                    <span className="ml-2 text-xs text-slate-500">· {item.group}</span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                </button>
              ))}
            </div>
          )}

          {filteredCareers.length > 0 && (
            <div>
              <p className="px-3 py-1 text-xs font-medium text-slate-500">
                Switch target career
              </p>
              {filteredCareers.map((career) => (
                <button
                  key={career.id}
                  onClick={() => {
                    setPrimaryCareer(career.id);
                    toast(`Target career set to ${career.title}`, 'info');
                    navigate('/app/analysis');
                    close();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-sm text-slate-200 hover:bg-white/6 hover:text-white transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Compass className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                    <span className="truncate">{career.title}</span>
                    <span className="text-xs text-slate-500 truncate hidden sm:inline">
                      · {career.domain}
                    </span>
                  </span>
                  <span className="text-xs text-slate-400 shrink-0 ml-2">Analyze</span>
                </button>
              ))}
            </div>
          )}

          {filteredNav.length === 0 && filteredCareers.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-500">
              No matching screens or careers found.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
