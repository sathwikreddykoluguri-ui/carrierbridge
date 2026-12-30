import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Atom,
  Blocks,
  Bookmark,
  Brain,
  Building2,
  Car,
  Check,
  Cloud,
  Code2,
  Compass,
  Cpu,
  Database,
  ExternalLink,
  Gamepad2,
  HeartPulse,
  Landmark,
  LineChart,
  Megaphone,
  Microchip,
  Network,
  Palette,
  Plus,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Workflow,
  X,
  CheckCircle2,
} from 'lucide-react';
import { useCareerBridge } from '../app/CareerBridgeContext';
import { CAREER_DOMAINS, DOMAIN_CATEGORIES, getDomainById } from '../data/careerDomains';
import {
  ENRICHED_CURATED_CAREERS,
  POPULAR_CAREER_IDS,
  getAllAvailableTechnologies,
  resolveCareerProfile,
  searchCareers,
} from '../data/careerTaxonomy';
import { apiPost, ApiError } from '../services/api/aiClient';
import { normalizeSkillName } from '../services/scoring/engine';
import {
  Button,
  ErrorBanner,
  PageHeader,
  Panel,
  inputClass,
  labelClass,
} from '../components/ui/primitives';
import {
  CATEGORY_LABELS,
  EXPERIENCE_TIER_LABELS,
  type CareerExperienceTier,
  type CareerProfile,
  type SkillCategory,
  type SkillProficiency,
} from '../types/career';
import { uid } from '../utils/cn';

type ExplorerTab = 'domains' | 'role' | 'discovery' | 'custom';

interface CustomCareerApiRes {
  title: string;
  domain: string;
  summary: string;
  requirements: Array<{
    skill: string;
    category: SkillCategory;
    requiredLevel: number;
    weight: number;
    isCore: boolean;
    rationale: string;
  }>;
  responsibilities: string[];
  interviewTopics: string[];
  suggestedProjects: string[];
  assumptions: string;
}

interface DiscoveryApiRes {
  summary: string;
  recommendations: Array<{
    careerId: string;
    careerTitle: string;
    specialisationId?: string;
    specialisationName?: string;
    fitReason: string;
    suggestedFirstStep: string;
    matchTier: 'strong' | 'good' | 'stretch';
  }>;
  caveat: string;
}

function DomainIcon({ iconKey, className }: { iconKey: string; className?: string }) {
  switch (iconKey) {
    case 'brain':
      return <Brain className={className} />;
    case 'cloud':
      return <Cloud className={className} />;
    case 'workflow':
      return <Workflow className={className} />;
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'chart':
      return <LineChart className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'smartphone':
      return <Smartphone className={className} />;
    case 'palette':
      return <Palette className={className} />;
    case 'blocks':
      return <Blocks className={className} />;
    case 'network':
      return <Network className={className} />;
    case 'database':
      return <Database className={className} />;
    case 'check':
      return <CheckCircle2 className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'gamepad':
      return <Gamepad2 className={className} />;
    case 'building':
      return <Building2 className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'atom':
      return <Atom className={className} />;
    case 'landmark':
      return <Landmark className={className} />;
    case 'heart':
      return <HeartPulse className={className} />;
    case 'chip':
      return <Microchip className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'megaphone':
      return <Megaphone className={className} />;
    default:
      return <Compass className={className} />;
  }
}

const EXPERIENCE_TIERS: CareerExperienceTier[] = [
  'beginner',
  'student',
  'fresher',
  'intermediate',
  'advanced',
];

export const CareersPage: React.FC = () => {
  const {
    allCareers,
    state,
    selectCareerHierarchy,
    trackRecentCareer,
    saveAlternativeGoal,
    removeAlternativeGoal,
    toggleSecondaryCareer,
    addCustomCareer,
    updateCustomCareer,
    removeCustomCareer,
    toast,
  } = useCareerBridge();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<ExplorerTab>('domains');

  // Search & multi-faceted filters
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [domainFilter, setDomainFilter] = useState<string>('All');
  const [techFilter, setTechFilter] = useState<string>('All');
  const [specFilter, setSpecFilter] = useState<string>('');

  // 5-level selection drilldown state
  const [selectedId, setSelectedId] = useState(state.profile.primaryCareerId);
  const [chosenSpecId, setChosenSpecId] = useState<string | undefined>(
    state.profile.primarySpecialisationId
  );
  const [chosenTechs, setChosenTechs] = useState<string[]>(
    state.profile.selectedTechnologies || []
  );
  const [chosenTier, setChosenTier] = useState<CareerExperienceTier>(
    state.profile.targetExperienceTier || 'fresher'
  );

  // AI discovery state
  const [discoveryInterests, setDiscoveryInterests] = useState('');
  const [discoveryLoading, setDiscoveryLoading] = useState(false);
  const [discoveryError, setDiscoveryError] = useState<string | null>(null);
  const [discoveryResult, setDiscoveryResult] = useState<DiscoveryApiRes | null>(null);

  // Custom career form state
  const [customTitle, setCustomTitle] = useState('');
  const [customDomainId, setCustomDomainId] = useState(CAREER_DOMAINS[0].id);
  const [customSpec, setCustomSpec] = useState('');
  const [customTechInput, setCustomTechInput] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customLoading, setCustomLoading] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);

  const availableTechs = useMemo(() => getAllAvailableTechnologies(allCareers), [allCareers]);

  const roleCountsByDomain = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of allCareers) {
      if (c.domainId) map.set(c.domainId, (map.get(c.domainId) || 0) + 1);
    }
    return map;
  }, [allCareers]);

  const filteredDomains = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CAREER_DOMAINS.filter((d) => {
      if (categoryFilter !== 'All' && d.category !== categoryFilter) return false;
      if (!q) return true;
      const inDomain =
        d.name.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.aliases.some((a) => a.toLowerCase().includes(q));
      const hasMatchingRole = searchCareers(
        allCareers.filter((c) => c.domainId === d.id),
        { query: q, technology: techFilter, specialisation: specFilter }
      ).length > 0;
      return inDomain || hasMatchingRole;
    });
  }, [allCareers, categoryFilter, query, techFilter, specFilter]);

  const filteredRoles = useMemo(
    () =>
      searchCareers(allCareers, {
        query,
        domainId: domainFilter,
        category: categoryFilter,
        technology: techFilter,
        specialisation: specFilter,
      }),
    [allCareers, query, domainFilter, categoryFilter, techFilter, specFilter]
  );

  const selectedBase = useMemo(
    () => allCareers.find((c) => c.id === selectedId) || allCareers[0],
    [allCareers, selectedId]
  );

  const resolvedSelected = useMemo(
    () =>
      resolveCareerProfile(
        selectedBase,
        selectedBase.specialisations?.some((s) => s.id === chosenSpecId)
          ? chosenSpecId
          : undefined,
        chosenTechs,
        chosenTier
      ),
    [selectedBase, chosenSpecId, chosenTechs, chosenTier]
  );

  const techChoicesForSelected = useMemo(() => {
    const chosenSpec = selectedBase.specialisations?.find((s) => s.id === chosenSpecId);
    return Array.from(
      new Set([
        ...(chosenSpec?.technologies || []),
        ...(selectedBase.technologies || []),
        ...chosenTechs,
      ])
    ).slice(0, 20);
  }, [selectedBase, chosenSpecId, chosenTechs]);

  const recentCareers = useMemo(() => {
    const ids = state.profile.recentCareerIds || [];
    return ids
      .map((id) => allCareers.find((c) => c.id === id))
      .filter((c): c is CareerProfile => Boolean(c))
      .slice(0, 5);
  }, [state.profile.recentCareerIds, allCareers]);

  const popularCareers = useMemo(
    () =>
      POPULAR_CAREER_IDS.map((id) => allCareers.find((c) => c.id === id))
        .filter((c): c is CareerProfile => Boolean(c))
        .slice(0, 6),
    [allCareers]
  );

  const alternativeGoals = state.profile.alternativeGoals || [];

  const isExactPrimaryMatch =
    state.profile.primaryCareerId === selectedBase.id &&
    (state.profile.primarySpecialisationId || undefined) ===
      (resolvedSelected.specialisationId || undefined) &&
    (state.profile.targetExperienceTier || 'fresher') === chosenTier;

  const isSavedAlternative = alternativeGoals.some((g) => g.careerId === selectedBase.id);

  const openRole = (careerId: string, specId?: string) => {
    const target = allCareers.find((c) => c.id === careerId);
    if (!target) return;
    setSelectedId(target.id);
    setChosenSpecId(
      specId && target.specialisations?.some((s) => s.id === specId)
        ? specId
        : state.profile.primaryCareerId === target.id
          ? state.profile.primarySpecialisationId
          : undefined
    );
    setChosenTechs(
      state.profile.primaryCareerId === target.id
        ? state.profile.selectedTechnologies || []
        : []
    );
    if (target.domainId) {
      setDomainFilter(target.domainId);
    }
    trackRecentCareer(target.id);
    setActiveTab('role');
  };

  const toggleTech = (tech: string) => {
    setChosenTechs((prev) =>
      prev.includes(tech) ? prev.filter((t) => t !== tech) : [...prev, tech].slice(0, 20)
    );
  };

  const handleSetPrimary = (goTo?: string) => {
    selectCareerHierarchy({
      careerId: selectedBase.id,
      domainId: selectedBase.domainId,
      specialisationId: resolvedSelected.specialisationId,
      selectedTechnologies: chosenTechs,
      experienceTier: chosenTier,
    });
    toast(
      `Primary target set: ${selectedBase.title}${
        resolvedSelected.specialisationName ? ` (${resolvedSelected.specialisationName})` : ''
      }`
    );
    if (goTo) navigate(goTo);
  };

  const handleToggleAlternative = () => {
    if (isSavedAlternative) {
      removeAlternativeGoal(selectedBase.id);
      toast(`Removed ${selectedBase.title} from alternative goals.`, 'info');
      return;
    }
    saveAlternativeGoal({
      careerId: selectedBase.id,
      domainId: selectedBase.domainId,
      specialisationId: resolvedSelected.specialisationId,
      technologies: chosenTechs,
      experienceTier: chosenTier,
    });
    toast(`Saved ${selectedBase.title} as an alternative goal.`);
  };

  const clearFilters = () => {
    setQuery('');
    setCategoryFilter('All');
    setDomainFilter('All');
    setTechFilter('All');
    setSpecFilter('');
  };

  const hasActiveFilters =
    Boolean(query.trim()) ||
    categoryFilter !== 'All' ||
    domainFilter !== 'All' ||
    techFilter !== 'All' ||
    Boolean(specFilter.trim());

  const handleDiscoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDiscoveryError(null);
    if (discoveryInterests.trim().length < 5) {
      setDiscoveryError('Describe your interests or goals in at least a short sentence.');
      return;
    }
    setDiscoveryLoading(true);
    try {
      const catalog = ENRICHED_CURATED_CAREERS.map((c) => ({
        id: c.id,
        title: c.title,
        domain: c.domain,
        specialisations: (c.specialisations || []).map((s) => ({ id: s.id, name: s.name })),
        topSkills: c.requirements.slice(0, 6).map((r) => r.skill),
      }));
      const { data } = await apiPost<DiscoveryApiRes>('/api/ai/discover-careers', {
        interests: discoveryInterests.trim(),
        currentSkills: state.profile.skills.map((s) => s.canonicalName).slice(0, 25),
        experienceTier: chosenTier,
        catalog,
      });
      setDiscoveryResult(data);
      toast('Career discovery suggestions ready.');
    } catch (err) {
      setDiscoveryError(
        err instanceof ApiError ? err.message : 'Unable to run career discovery right now.'
      );
    } finally {
      setDiscoveryLoading(false);
    }
  };

  const handleGenerateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError(null);
    if (customTitle.trim().length < 2) {
      setCustomError('Enter a target role title.');
      return;
    }
    const domainObj = getDomainById(customDomainId);
    const techList = customTechInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 15);

    setCustomLoading(true);
    try {
      const { data } = await apiPost<CustomCareerApiRes>('/api/ai/custom-career', {
        roleTitle: customTitle.trim(),
        domain: domainObj?.name,
        specialisation: customSpec.trim() || undefined,
        technologies: techList.length > 0 ? techList : undefined,
        description: customDesc.trim() || undefined,
      });

      const created: CareerProfile = {
        id: uid('custom_career'),
        title: data.title,
        domain: domainObj?.name || data.domain,
        domainId: domainObj?.id,
        specialisationName: customSpec.trim() || undefined,
        summary: data.summary,
        isCustom: true,
        isProvisional: true,
        technologies: techList.length > 0 ? techList : undefined,
        sourceLabel: `AI-extracted provisional profile · Review before scoring`,
        requirements: data.requirements.map((r) => ({
          skill: r.skill,
          canonicalName: normalizeSkillName(r.skill),
          category: r.category,
          requiredLevel: Math.max(1, Math.min(5, r.requiredLevel)) as SkillProficiency,
          weight: Math.max(1, Math.min(5, r.weight)),
          isCore: r.isCore,
          rationale: r.rationale,
        })),
        responsibilities: data.responsibilities,
        beginnerToAdvancedPath: [
          'Review and edit provisional requirements before generating your roadmap.',
        ],
        suggestedProjects: data.suggestedProjects,
        interviewTopics: data.interviewTopics,
        entryExpectations: data.assumptions,
        intermediateExpectations: 'Adjust skill levels based on the specific employers you target.',
      };

      addCustomCareer(created);
      setSelectedId(created.id);
      setChosenSpecId(undefined);
      setChosenTechs(techList);
      setCustomTitle('');
      setCustomSpec('');
      setCustomTechInput('');
      setCustomDesc('');
      setActiveTab('role');
      toast(`Created provisional profile: ${created.title}`);
    } catch (err) {
      setCustomError(
        err instanceof ApiError ? err.message : 'Unable to generate custom career profile.'
      );
    } finally {
      setCustomLoading(false);
    }
  };

  const removeReqFromCustom = (career: CareerProfile, skillName: string) => {
    updateCustomCareer(career.id, {
      requirements: career.requirements.filter((r) => r.skill !== skillName),
    });
  };

  const activeDomainObj = getDomainById(domainFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Career explorer"
        description="Browse 22 career domains, drill down to your exact role, specialisation, tech stack, and experience tier — or discover your path with AI."
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate('/app/career-compare')}
            >
              Compare ({state.profile.secondaryCareerIds.length + 1})
            </Button>
            <Button
              size="sm"
              onClick={() => setActiveTab('custom')}
            >
              <Plus className="h-4 w-4" />
              Custom Role
            </Button>
          </div>
        }
      />

      {/* Primary tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-900/90 border border-slate-800 w-fit">
        {(
          [
            { id: 'domains', label: `Domains (${CAREER_DOMAINS.length})` },
            { id: 'role', label: 'Role & Specialisation' },
            { id: 'discovery', label: 'AI Discovery' },
            { id: 'custom', label: 'Custom Career' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-blue-500/20 text-white'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Global Search & Multi-faceted Filters (shared by Domains and Role tabs) */}
      {(activeTab === 'domains' || activeTab === 'role') && (
        <Panel subtle className="p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="relative md:col-span-5">
              <Search className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (e.target.value.trim().length >= 2 && activeTab === 'domains') {
                    // keep browsing domains or let user click role tab; matches show inside domain cards
                  }
                }}
                placeholder="Search roles, skills, or aliases (e.g. k8s, aws, llm, soc, fhir)..."
                className={`${inputClass} pl-10`}
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setDomainFilter('All');
              }}
              className={`${inputClass} md:col-span-2`}
            >
              {DOMAIN_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All categories' : cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by domain"
              value={domainFilter}
              onChange={(e) => {
                setDomainFilter(e.target.value);
                if (e.target.value !== 'All') setActiveTab('role');
              }}
              className={`${inputClass} md:col-span-3`}
            >
              <option value="All">All 22 domains</option>
              {CAREER_DOMAINS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by technology"
              value={techFilter}
              onChange={(e) => {
                setTechFilter(e.target.value);
                if (e.target.value !== 'All') setActiveTab('role');
              }}
              className={`${inputClass} md:col-span-2`}
            >
              <option value="All">Any tech</option>
              {availableTechs.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-slate-400">
              <span className="text-slate-500">Popular:</span>
              {popularCareers.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => openRole(c.id)}
                  className="text-cyan-300/90 hover:text-cyan-200 underline-offset-4 hover:underline cursor-pointer"
                >
                  {c.title}
                </button>
              ))}
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Reset filters
              </button>
            )}
          </div>

          {(recentCareers.length > 0 || alternativeGoals.length > 0) && (
            <div className="pt-2.5 border-t hairline-divider flex flex-wrap gap-x-6 gap-y-2 text-xs">
              {recentCareers.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-slate-400">
                  <span className="text-slate-500">Recently viewed:</span>
                  {recentCareers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => openRole(c.id)}
                      className="text-slate-200 hover:text-white cursor-pointer"
                    >
                      {c.title}
                    </button>
                  ))}
                </div>
              )}
              {alternativeGoals.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-slate-400">
                  <span className="text-slate-500">Saved goals:</span>
                  {alternativeGoals.map((g) => {
                    const role = allCareers.find((c) => c.id === g.careerId);
                    if (!role) return null;
                    return (
                      <button
                        key={g.careerId}
                        type="button"
                        onClick={() => openRole(g.careerId, g.specialisationId)}
                        className="inline-flex items-center gap-1 text-violet-300 hover:text-violet-200 cursor-pointer"
                      >
                        <Bookmark className="h-3 w-3" />
                        {role.title}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </Panel>
      )}

      {/* TAB 1: 22-Domain Interactive Grid */}
      {activeTab === 'domains' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <p className="tabular-nums">
              Showing {filteredDomains.length} of {CAREER_DOMAINS.length} domains ·{' '}
              {allCareers.length} curated &amp; custom roles
            </p>
            {query.trim() && (
              <button
                type="button"
                onClick={() => setActiveTab('role')}
                className="text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                View {filteredRoles.length} matching roles →
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredDomains.map((domain) => {
              const count = roleCountsByDomain.get(domain.id) || 0;
              const isPrimaryDomain = state.profile.primaryDomainId === domain.id;
              return (
                <Panel
                  key={domain.id}
                  subtle
                  className={`p-5 flex flex-col justify-between gap-4 transition-colors hover:border-blue-400/40 ${
                    isPrimaryDomain ? 'border-cyan-400/45 bg-cyan-500/5' : ''
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="h-10 w-10 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-center text-cyan-300 shrink-0">
                        <DomainIcon iconKey={domain.iconKey} className="h-5 w-5" />
                      </div>
                      <span className="text-[11px] font-medium text-slate-500 text-right">
                        {domain.category}
                      </span>
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-white">{domain.name}</h2>
                      <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                        {domain.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t hairline-divider text-xs">
                    <span className="text-slate-400 tabular-nums">
                      {count} {count === 1 ? 'role' : 'roles'}
                      {isPrimaryDomain ? ' · Current domain' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDomainFilter(domain.id);
                        const firstInDomain = allCareers.find((c) => c.domainId === domain.id);
                        if (firstInDomain) {
                          setSelectedId(firstInDomain.id);
                          setChosenSpecId(undefined);
                          setChosenTechs([]);
                          trackRecentCareer(firstInDomain.id);
                        }
                        setActiveTab('role');
                      }}
                      className="inline-flex items-center gap-1 font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
                    >
                      Explore
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </Panel>
              );
            })}
          </div>

          {filteredDomains.length === 0 && (
            <Panel subtle className="p-10 text-center space-y-3">
              <p className="text-sm text-slate-300">No domains match your search.</p>
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Clear search &amp; filters
              </Button>
            </Panel>
          )}
        </div>
      )}

      {/* TAB 2: 5-Level Drilldown (Domain → Role → Specialisation → Tech Stack → Experience Tier) */}
      {activeTab === 'role' && (
        <div className="space-y-4">
          {/* Breadcrumb path */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <button
              type="button"
              onClick={() => {
                setDomainFilter('All');
                setActiveTab('domains');
              }}
              className="hover:text-white cursor-pointer"
            >
              All Domains
            </button>
            <span>/</span>
            <span className="text-slate-200">
              {activeDomainObj?.name || (domainFilter === 'All' ? 'All Roles' : selectedBase.domain)}
            </span>
            <span>/</span>
            <span className="text-cyan-300">{selectedBase.title}</span>
            {resolvedSelected.specialisationName && (
              <>
                <span>/</span>
                <span className="text-violet-300">{resolvedSelected.specialisationName}</span>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Level 2: Role list */}
            <div className="lg:col-span-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                <span>Level 2 · Roles ({filteredRoles.length})</span>
                <input
                  value={specFilter}
                  onChange={(e) => setSpecFilter(e.target.value)}
                  placeholder="Filter specialisation"
                  className="bg-transparent text-right text-xs text-slate-300 placeholder:text-slate-600 focus:outline-none w-36 border-b border-slate-800 focus:border-blue-500"
                />
              </div>

              <div className="space-y-2 max-h-[760px] overflow-y-auto pr-1">
                {filteredRoles.map((career) => {
                  const isActive = career.id === selectedBase.id;
                  const isPrimary = state.profile.primaryCareerId === career.id;
                  const isSaved = alternativeGoals.some((g) => g.careerId === career.id);
                  return (
                    <button
                      key={career.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(career.id);
                        setChosenSpecId(
                          state.profile.primaryCareerId === career.id
                            ? state.profile.primarySpecialisationId
                            : undefined
                        );
                        setChosenTechs(
                          state.profile.primaryCareerId === career.id
                            ? state.profile.selectedTechnologies || []
                            : []
                        );
                        trackRecentCareer(career.id);
                      }}
                      className={`w-full text-left rounded-2xl p-4 border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-blue-500/12 border-blue-400/45'
                          : 'glass-panel-subtle hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold text-white">{career.title}</span>
                        {isPrimary ? (
                          <span className="text-[11px] text-cyan-300 shrink-0">Primary</span>
                        ) : isSaved ? (
                          <span className="text-[11px] text-violet-300 shrink-0">Saved</span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        {career.domain} · {career.requirements.length} skills
                        {career.specialisations?.length
                          ? ` · ${career.specialisations.length} tracks`
                          : ''}
                        {career.isProvisional ? ' · Provisional' : ''}
                      </p>
                    </button>
                  );
                })}
                {filteredRoles.length === 0 && (
                  <div className="text-center py-8 space-y-2">
                    <p className="text-sm text-slate-500">No roles match your filters.</p>
                    <Button variant="ghost" size="sm" onClick={clearFilters}>
                      Reset filters
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Levels 3–5 + Career Detail Panel */}
            <Panel className="lg:col-span-8 p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b hairline-divider">
                <div>
                  <p className="text-xs text-cyan-300">
                    {selectedBase.domain} · {selectedBase.sourceLabel}
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold text-white">
                    {selectedBase.title}
                    {resolvedSelected.specialisationName && (
                      <span className="text-violet-300 font-normal text-lg">
                        {' '}
                        · {resolvedSelected.specialisationName}
                      </span>
                    )}
                  </h2>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                    {resolvedSelected.summary}
                  </p>
                </div>
                {selectedBase.isCustom && (
                  <button
                    onClick={() => {
                      removeCustomCareer(selectedBase.id);
                      setSelectedId(ENRICHED_CURATED_CAREERS[0].id);
                      toast('Custom career removed.', 'info');
                    }}
                    className="p-2 text-slate-400 hover:text-rose-300 cursor-pointer shrink-0"
                    aria-label="Delete custom career"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Level 3: Specialisation */}
              {selectedBase.specialisations && selectedBase.specialisations.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Level 3 · Specialisation track
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setChosenSpecId(undefined)}
                      className={`text-left rounded-xl p-3 border transition-colors cursor-pointer ${
                        !chosenSpecId
                          ? 'bg-violet-500/12 border-violet-400/45 text-white'
                          : 'bg-slate-900/50 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <p className="text-xs font-semibold">General {selectedBase.title}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Baseline requirements without narrowing to a sub-track.
                      </p>
                    </button>
                    {selectedBase.specialisations.map((s) => {
                      const active = chosenSpecId === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setChosenSpecId(s.id)}
                          className={`text-left rounded-xl p-3 border transition-colors cursor-pointer ${
                            active
                              ? 'bg-violet-500/12 border-violet-400/45 text-white'
                              : 'bg-slate-900/50 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <p className="text-xs font-semibold">{s.name}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{s.summary}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Level 4: Multi-select Technologies & Tools */}
              {techChoicesForSelected.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Level 4 · Focus technologies &amp; tools ({chosenTechs.length} selected)
                    </h3>
                    {chosenTechs.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setChosenTechs([])}
                        className="text-[11px] text-slate-500 hover:text-slate-200 cursor-pointer"
                      >
                        Clear selection
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {techChoicesForSelected.map((tech) => {
                      const active = chosenTechs.includes(tech);
                      return (
                        <button
                          key={tech}
                          type="button"
                          onClick={() => toggleTech(tech)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                            active
                              ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-100'
                              : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700'
                          }`}
                        >
                          {active ? '✓ ' : ''}
                          {tech}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Level 5: Experience Tier */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Level 5 · Target experience tier
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {EXPERIENCE_TIERS.map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setChosenTier(tier)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        chosenTier === tier
                          ? 'bg-blue-500/20 border-blue-400/50 text-white'
                          : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {EXPERIENCE_TIER_LABELS[tier]}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500">
                  {chosenTier === 'beginner'
                    ? 'Beginner shifts target proficiency levels down by 1 (minimum 1/5) for an approachable starting baseline.'
                    : chosenTier === 'advanced'
                      ? 'Advanced shifts target proficiency levels up by 1 (maximum 5/5) to reflect senior-level depth.'
                      : 'Student, Fresher, and Intermediate use the standard curated target baseline for this role.'}
                </p>
              </div>

              {/* Action bar */}
              <div className="flex flex-wrap gap-2.5 pt-2">
                <Button
                  onClick={() => handleSetPrimary()}
                  variant={isExactPrimaryMatch ? 'secondary' : 'primary'}
                >
                  {isExactPrimaryMatch ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-300" />
                      Active Primary Target
                    </>
                  ) : (
                    'Set as primary target'
                  )}
                </Button>
                <Button variant="secondary" onClick={handleToggleAlternative}>
                  <Bookmark
                    className={`h-4 w-4 ${isSavedAlternative ? 'text-violet-300' : ''}`}
                  />
                  {isSavedAlternative ? 'Saved alternative' : 'Save alternative goal'}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    toggleSecondaryCareer(selectedBase.id);
                    toast('Updated comparison list.', 'info');
                  }}
                >
                  {state.profile.secondaryCareerIds.includes(selectedBase.id)
                    ? 'Remove from compare'
                    : 'Add to compare'}
                </Button>
                <Button variant="ghost" onClick={() => handleSetPrimary('/app/analysis')}>
                  Analyze gaps
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="ghost" onClick={() => handleSetPrimary('/app/roadmap')}>
                  Open roadmap
                </Button>
              </div>

              {/* Skill Requirements Table */}
              <div className="pt-2 border-t hairline-divider">
                <h3 className="text-sm font-semibold text-white mb-3">
                  Resolved skill requirements ({resolvedSelected.requirements.length})
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b hairline-divider text-left text-xs text-slate-500">
                        <th className="py-2 pr-3 font-medium">Skill</th>
                        <th className="py-2 px-3 font-medium">Category</th>
                        <th className="py-2 px-3 font-medium text-right">Target</th>
                        <th className="py-2 px-3 font-medium text-right">Weight</th>
                        <th className="py-2 px-3 font-medium text-right">Est. hrs</th>
                        {selectedBase.isCustom && <th className="py-2 pl-2" />}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {resolvedSelected.requirements.map((r) => (
                        <tr key={r.skill} className="align-top">
                          <td className="py-2.5 pr-3">
                            <p className="text-slate-100 font-medium">
                              {r.skill}
                              {r.isCore && (
                                <span className="ml-2 text-[11px] text-cyan-300">Core</span>
                              )}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">{r.rationale}</p>
                            {(r.prerequisites?.length || r.evidenceTypes?.length) && (
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {r.evidenceTypes?.length
                                  ? `Proof: ${r.evidenceTypes.join(', ')}`
                                  : ''}
                                {r.prerequisites?.length
                                  ? ` · Prereq: ${r.prerequisites.join(', ')}`
                                  : ''}
                              </p>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-xs text-slate-400 whitespace-nowrap">
                            {CATEGORY_LABELS[r.category]}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-200 tabular-nums whitespace-nowrap">
                            {r.requiredLevel}/5
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-400 tabular-nums">
                            {r.weight}×
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap">
                            {r.estimatedHours ?? r.requiredLevel * 10}h
                          </td>
                          {selectedBase.isCustom && (
                            <td className="py-2.5 pl-2">
                              <button
                                onClick={() => removeReqFromCustom(selectedBase, r.skill)}
                                aria-label={`Remove ${r.skill}`}
                                className="text-slate-500 hover:text-rose-300 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Preferred skills, concepts, certifications */}
              {(resolvedSelected.preferredSkills?.length ||
                resolvedSelected.concepts?.length ||
                resolvedSelected.recommendedCertifications?.length) && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t hairline-divider text-xs">
                  {resolvedSelected.preferredSkills?.length ? (
                    <div className="space-y-1.5">
                      <h3 className="text-sm font-semibold text-white">Preferred skills</h3>
                      <p className="text-slate-400 leading-relaxed">
                        {resolvedSelected.preferredSkills.join(' · ')}
                      </p>
                    </div>
                  ) : null}
                  {resolvedSelected.concepts?.length ? (
                    <div className="space-y-1.5">
                      <h3 className="text-sm font-semibold text-white">Core concepts</h3>
                      <p className="text-slate-400 leading-relaxed">
                        {resolvedSelected.concepts.join(' · ')}
                      </p>
                    </div>
                  ) : null}
                  {resolvedSelected.recommendedCertifications?.length ? (
                    <div className="space-y-1.5">
                      <h3 className="text-sm font-semibold text-white">
                        Certifications (optional)
                      </h3>
                      <ul className="space-y-1 list-disc list-inside text-slate-400">
                        {resolvedSelected.recommendedCertifications.map((cert) => (
                          <li key={cert}>{cert}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              )}

              {/* Responsibilities, projects, interview topics */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t hairline-divider text-xs text-slate-300">
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-white">Typical responsibilities</h3>
                  <ul className="space-y-1.5 list-disc list-inside text-slate-400">
                    {resolvedSelected.responsibilities.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-white">Common interview topics</h3>
                  <ul className="space-y-1.5 list-disc list-inside text-slate-400">
                    {resolvedSelected.interviewTopics.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                {resolvedSelected.suggestedProjects.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-white">Suggested portfolio projects</h3>
                    <ul className="space-y-1.5 list-disc list-inside text-slate-400">
                      {resolvedSelected.suggestedProjects.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {resolvedSelected.beginnerToAdvancedPath.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-white">Learning progression</h3>
                    <ol className="space-y-1.5 list-decimal list-inside text-slate-400">
                      {resolvedSelected.beginnerToAdvancedPath.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>

              {/* Learning resources */}
              {resolvedSelected.learningResources && resolvedSelected.learningResources.length > 0 && (
                <div className="pt-4 border-t hairline-divider space-y-2 text-xs">
                  <h3 className="text-sm font-semibold text-white">Reference learning guides</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {resolvedSelected.learningResources.map((res) => (
                      <div
                        key={res.title}
                        className="rounded-xl bg-slate-900/50 border border-slate-800 p-3 flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-medium text-slate-200">{res.title}</p>
                          <p className="text-[11px] text-slate-500">
                            {res.provider}
                            {res.searchPhrase ? ` · Search: "${res.searchPhrase}"` : ''}
                          </p>
                        </div>
                        {res.url && (
                          <a
                            href={res.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-cyan-300 hover:text-cyan-200 shrink-0"
                            aria-label={`Open ${res.title}`}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Expectations & related paths */}
              <div className="pt-4 border-t hairline-divider space-y-3 text-xs text-slate-400">
                <p>
                  <span className="text-slate-200 font-medium">Entry-level expectation:</span>{' '}
                  {resolvedSelected.entryExpectations}
                </p>
                <p>
                  <span className="text-slate-200 font-medium">Intermediate expectation:</span>{' '}
                  {resolvedSelected.intermediateExpectations}
                </p>

                {selectedBase.relatedCareerIds && selectedBase.relatedCareerIds.length > 0 && (
                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    <span className="text-slate-500">Related paths:</span>
                    {selectedBase.relatedCareerIds.map((rid) => {
                      const related = allCareers.find((c) => c.id === rid);
                      if (!related) return null;
                      return (
                        <button
                          key={rid}
                          type="button"
                          onClick={() => openRole(rid)}
                          className="px-2.5 py-1 rounded-lg bg-slate-900/70 border border-slate-800 text-slate-200 hover:border-cyan-400/50 hover:text-white cursor-pointer"
                        >
                          {related.title}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </Panel>
          </div>
        </div>
      )}

      {/* TAB 3: AI Career Discovery (strictly grounded in curated catalogue) */}
      {activeTab === 'discovery' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Panel className="lg:col-span-5 p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-cyan-300" />
                AI Career Discovery
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Describe what you enjoy building or solving. Gemini recommends roles and exact
                specialisations strictly from CareerBridge&apos;s curated 22-domain catalog.
              </p>
            </div>

            <form onSubmit={handleDiscoverySubmit} className="space-y-4">
              <div>
                <label htmlFor="disc-interests" className={labelClass}>
                  What excites you or what do you want to build? *
                </label>
                <textarea
                  id="disc-interests"
                  rows={5}
                  value={discoveryInterests}
                  onChange={(e) => setDiscoveryInterests(e.target.value)}
                  placeholder="e.g., I enjoy Python, working with data, security defense, and deploying scalable cloud services..."
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="disc-tier" className={labelClass}>
                  Current target level
                </label>
                <select
                  id="disc-tier"
                  value={chosenTier}
                  onChange={(e) => setChosenTier(e.target.value as CareerExperienceTier)}
                  className={inputClass}
                >
                  {EXPERIENCE_TIERS.map((tier) => (
                    <option key={tier} value={tier}>
                      {EXPERIENCE_TIER_LABELS[tier]}
                    </option>
                  ))}
                </select>
              </div>

              <p className="text-[11px] text-slate-500 tabular-nums">
                Uses your {state.profile.skills.length} logged profile skills as grounding context.
              </p>

              {discoveryError && (
                <ErrorBanner
                  message={discoveryError}
                  onDismiss={() => setDiscoveryError(null)}
                />
              )}

              <Button type="submit" loading={discoveryLoading} className="w-full">
                <Sparkles className="h-4 w-4" />
                Find matching roles
              </Button>
            </form>
          </Panel>

          <div className="lg:col-span-7 space-y-4">
            {discoveryResult ? (
              <>
                <Panel subtle className="p-5 space-y-2">
                  <h3 className="text-sm font-semibold text-white">Discovery summary</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {discoveryResult.summary}
                  </p>
                  <p className="text-xs text-slate-500">{discoveryResult.caveat}</p>
                </Panel>

                <div className="space-y-3">
                  {discoveryResult.recommendations.map((rec) => {
                    const matched = allCareers.find((c) => c.id === rec.careerId);
                    return (
                      <Panel key={`${rec.careerId}-${rec.specialisationId || 'base'}`} className="p-5 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h4 className="text-base font-semibold text-white">
                              {rec.careerTitle}
                              {rec.specialisationName && (
                                <span className="text-violet-300 font-normal">
                                  {' '}
                                  · {rec.specialisationName}
                                </span>
                              )}
                            </h4>
                            {matched && (
                              <p className="text-xs text-slate-400">{matched.domain}</p>
                            )}
                          </div>
                          <span
                            className={`text-xs font-medium capitalize ${
                              rec.matchTier === 'strong'
                                ? 'text-emerald-300'
                                : rec.matchTier === 'good'
                                  ? 'text-cyan-300'
                                  : 'text-amber-300'
                            }`}
                          >
                            {rec.matchTier} match
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">{rec.fitReason}</p>
                        <p className="text-xs text-slate-400">
                          <span className="text-slate-200 font-medium">First step:</span>{' '}
                          {rec.suggestedFirstStep}
                        </p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <Button
                            size="sm"
                            onClick={() => openRole(rec.careerId, rec.specialisationId)}
                          >
                            Explore track
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              saveAlternativeGoal({
                                careerId: rec.careerId,
                                domainId: matched?.domainId,
                                specialisationId: rec.specialisationId,
                                experienceTier: chosenTier,
                              });
                              toast(`Saved ${rec.careerTitle} as an alternative goal.`);
                            }}
                          >
                            <Bookmark className="h-3.5 w-3.5" />
                            Save goal
                          </Button>
                        </div>
                      </Panel>
                    );
                  })}
                </div>
              </>
            ) : (
              <Panel subtle className="p-10 text-center space-y-2">
                <Compass className="h-8 w-8 text-slate-600 mx-auto" />
                <p className="text-sm text-slate-300">
                  Your grounded recommendations will appear here.
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Every recommendation maps directly to an editable CareerBridge role and
                  specialisation so you can jump straight into gap analysis or comparison.
                </p>
              </Panel>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Custom Career Creation (domain + specialisation + technologies + provisional review) */}
      {activeTab === 'custom' && (
        <Panel className="p-6 max-w-3xl space-y-5">
          <div>
            <h2 className="text-base font-semibold text-white">Create a custom target career</h2>
            <p className="text-xs text-slate-400 mt-1">
              AI extracts provisional requirements tagged to your chosen domain and tech stack.
              Review, edit, or delete any requirement before scoring.
            </p>
          </div>
          <form onSubmit={handleGenerateCustom} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cc-title" className={labelClass}>
                  Target role title *
                </label>
                <input
                  id="cc-title"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g., Solutions Engineer, Robotics Intern"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cc-domain" className={labelClass}>
                  Career domain
                </label>
                <select
                  id="cc-domain"
                  value={customDomainId}
                  onChange={(e) => setCustomDomainId(e.target.value)}
                  className={inputClass}
                >
                  {CAREER_DOMAINS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cc-spec" className={labelClass}>
                  Specialisation focus (optional)
                </label>
                <input
                  id="cc-spec"
                  value={customSpec}
                  onChange={(e) => setCustomSpec(e.target.value)}
                  placeholder="e.g., RAG Systems, AWS Security"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cc-tech" className={labelClass}>
                  Technologies &amp; tools (comma-separated)
                </label>
                <input
                  id="cc-tech"
                  value={customTechInput}
                  onChange={(e) => setCustomTechInput(e.target.value)}
                  placeholder="e.g., Python, Terraform, PostgreSQL"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="cc-desc" className={labelClass}>
                Job description excerpt or notes (optional)
              </label>
              <textarea
                id="cc-desc"
                rows={4}
                value={customDesc}
                onChange={(e) => setCustomDesc(e.target.value)}
                placeholder="Paste a real role summary to tailor provisional skill requirements..."
                className={inputClass}
              />
            </div>

            {customError && (
              <ErrorBanner message={customError} onDismiss={() => setCustomError(null)} />
            )}

            <div className="flex items-center gap-3">
              <Button type="submit" loading={customLoading}>
                Generate provisional profile
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setActiveTab('role')}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Panel>
      )}
    </div>
  );
};
