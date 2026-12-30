import type {
  AssessmentAttempt,
  CareerProfile,
  ConfidenceLevel,
  EvidenceSource,
  GapPriority,
  JobRequirementSkill,
  ReadinessDimension,
  ReadinessResult,
  SkillCategory,
  SkillGap,
  SkillProficiency,
  UserProfile,
  UserSkill,
} from '../../types/career';
import { CATEGORY_LABELS } from '../../types/career';

const SYNONYMS: Record<string, string> = {
  js: 'JavaScript',
  javascript: 'JavaScript',
  es6: 'JavaScript',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  reactjs: 'React',
  'react.js': 'React',
  react: 'React',
  'react native': 'React Native / Mobile UI',
  rn: 'React Native / Mobile UI',
  postgres: 'SQL & PostgreSQL',
  postgresql: 'SQL & PostgreSQL',
  sql: 'SQL & PostgreSQL',
  mysql: 'SQL & PostgreSQL',
  node: 'Node.js & Express',
  nodejs: 'Node.js & Express',
  'node.js': 'Node.js & Express',
  express: 'Node.js & Express',
  expressjs: 'Node.js & Express',
  'node.js & express': 'Node.js & Express',
  html: 'HTML & CSS',
  css: 'HTML & CSS',
  'html/css': 'HTML & CSS',
  'html & css': 'HTML & CSS',
  tailwind: 'HTML & CSS',
  git: 'Git & Collaboration',
  github: 'Git & Collaboration',
  'git & collaboration': 'Git & Collaboration',
  rest: 'REST API Design',
  'rest api': 'REST API Design',
  'rest apis': 'REST API Design',
  'rest api design': 'REST API Design',
  docker: 'Docker & Containers',
  containers: 'Docker & Containers',
  'docker & containers': 'Docker & Containers',
  py: 'Python',
  python: 'Python',
  python3: 'Python',
  ml: 'Machine Learning Fundamentals',
  'machine learning': 'Machine Learning Fundamentals',
  'machine learning fundamentals': 'Machine Learning Fundamentals',
  stats: 'Statistics & Probability',
  statistics: 'Statistics & Probability',
  a11y: 'Accessibility (WCAG)',
  wcag: 'Accessibility (WCAG)',
  accessibility: 'Accessibility (WCAG)',
  linux: 'Linux & CLI',
  bash: 'Linux & CLI',
  shell: 'Linux & CLI',
  terraform: 'Infrastructure as Code',
  iac: 'Infrastructure as Code',
  cicd: 'CI/CD Pipelines',
  'ci/cd': 'CI/CD Pipelines',
  excel: 'Spreadsheets & Excel',
  spreadsheets: 'Spreadsheets & Excel',
  figma: 'Wireframing & Prototyping',
  communication: 'Technical Communication',
  'technical communication': 'Technical Communication',
  testing: 'Testing Fundamentals',
  jest: 'Testing Fundamentals',
  vitest: 'Testing Fundamentals',
  security: 'Web Security Basics',
  owasp: 'Web Security Basics',
  aws: 'AWS Core Services',
  'amazon web services': 'AWS Core Services',
  azure: 'Azure Core Services',
  'microsoft azure': 'Azure Core Services',
  gcp: 'GCP Core Services',
  'google cloud': 'GCP Core Services',
  'google cloud platform': 'GCP Core Services',
  k8s: 'Kubernetes & Orchestration',
  kubernetes: 'Kubernetes & Orchestration',
  helm: 'Kubernetes & Orchestration',
  llm: 'LLM & Prompt Engineering',
  llms: 'LLM & Prompt Engineering',
  genai: 'LLM & Prompt Engineering',
  'generative ai': 'LLM & Prompt Engineering',
  'prompt engineering': 'LLM & Prompt Engineering',
  rag: 'RAG & Vector Search',
  pgvector: 'RAG & Vector Search',
  pytorch: 'Deep Learning & PyTorch',
  dl: 'Deep Learning & PyTorch',
  'deep learning': 'Deep Learning & PyTorch',
  nlp: 'NLP & Transformers',
  cv: 'Computer Vision & OpenCV',
  opencv: 'Computer Vision & OpenCV',
  siem: 'Threat Monitoring & SIEM',
  splunk: 'Threat Monitoring & SIEM',
  soc: 'Threat Monitoring & SIEM',
  sentinel: 'Threat Monitoring & SIEM',
  networking: 'Networking Fundamentals',
  'tcp/ip': 'Networking Fundamentals',
  dns: 'Networking Fundamentals',
  nextjs: 'Next.js & SSR',
  'next.js': 'Next.js & SSR',
  fastapi: 'Django / FastAPI',
  django: 'Django / FastAPI',
  flutter: 'Flutter & Dart',
  dart: 'Flutter & Dart',
  swift: 'Swift & SwiftUI',
  swiftui: 'Swift & SwiftUI',
  kotlin: 'Kotlin & Jetpack Compose',
  solidity: 'Solidity / Smart Contracts',
  evm: 'Solidity / Smart Contracts',
  ros: 'ROS 2 & Simulation',
  ros2: 'ROS 2 & Simulation',
  'ros 2': 'ROS 2 & Simulation',
  playwright: 'UI Testing',
  cypress: 'UI Testing',
  selenium: 'UI Testing',
  qa: 'Testing Fundamentals',
  sdet: 'Testing Fundamentals',
  dbt: 'SQL & PostgreSQL',
  snowflake: 'Data Modeling & ETL',
  bigquery: 'SQL & PostgreSQL',
  etl: 'Data Modeling & ETL',
  airflow: 'Data Modeling & ETL',
  fhir: 'REST API Design',
  'hl7 fhir': 'REST API Design',
};

export function normalizeSkillName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  const key = cleaned.toLowerCase();
  if (SYNONYMS[key]) return SYNONYMS[key];
  return cleaned;
}

export function findMatchingUserSkill(
  skills: UserSkill[],
  requirementSkill: string,
  canonicalName?: string
): UserSkill | undefined {
  const targetCanon = normalizeSkillName(canonicalName || requirementSkill).toLowerCase();
  const targetRaw = requirementSkill.trim().toLowerCase();

  return skills.find((s) => {
    const sCanon = normalizeSkillName(s.canonicalName || s.name).toLowerCase();
    const sRaw = s.name.trim().toLowerCase();
    return sCanon === targetCanon || sRaw === targetRaw || sCanon === targetRaw || sRaw === targetCanon;
  });
}

function evidenceMultiplier(source: EvidenceSource | 'none'): number {
  switch (source) {
    case 'multiple':
      return 1.0;
    case 'assessment':
      return 0.92;
    case 'project':
      return 0.85;
    case 'certification':
      return 0.72;
    case 'self_reported':
      return 0.48;
    default:
      return 0;
  }
}

function computePriority(gap: number, weight: number, isCore: boolean): GapPriority {
  if (gap <= 0) return 'met';
  const severity = gap * weight * (isCore ? 1.25 : 1.0);
  if (isCore && (gap >= 2 || severity >= 9)) return 'critical';
  if (severity >= 7.5) return 'high';
  if (severity >= 3.5) return 'medium';
  return 'low';
}

function suggestedActionForGap(gap: SkillGap): string {
  if (gap.priority === 'met') {
    if (gap.evidenceSource === 'self_reported') {
      return `Add project or assessment evidence for ${gap.skill} to raise assessment confidence.`;
    }
    return `Maintain proficiency in ${gap.skill} by applying it in portfolio or interview work.`;
  }
  if (gap.currentLevel === 0) {
    return `Start foundational learning in ${gap.skill} to reach level 2 (Beginner) before tackling larger projects.`;
  }
  if (gap.evidenceSource === 'self_reported' && gap.gap <= 1) {
    return `Take a short ${gap.skill} skill assessment to validate your current level and pinpoint edge gaps.`;
  }
  return `Build a focused practice exercise or mini-project targeting ${gap.skill} (level ${gap.currentLevel} → ${gap.requiredLevel}).`;
}

export const READINESS_METHODOLOGY =
  'Weighted attainment = Σ(weight × min(current ÷ required, 1)) ÷ Σ(weight) × 100. Missing skills count as 0. Confidence reflects evidence backing (self-reported vs. project, assessment, certification) and never inflates numeric proficiency.';

export function calculateReadiness(
  profile: UserProfile,
  career: CareerProfile,
  assessments: AssessmentAttempt[] = []
): ReadinessResult {
  const safeReqs = career.requirements.filter(
    (r) => Number.isFinite(r.weight) && r.weight > 0 && Number.isFinite(r.requiredLevel) && r.requiredLevel >= 0
  );

  let totalWeight = 0;
  let weightedSum = 0;
  let confidenceWeightSum = 0;
  let skillsWithStrongEvidence = 0;

  const gaps: SkillGap[] = safeReqs.map((r) => {
    const matched = findMatchingUserSkill(profile.skills, r.skill, r.canonicalName);
    const currentLevel = (matched ? Math.max(0, Math.min(5, matched.level)) : 0) as SkillProficiency;
    const requiredLevel = Math.max(0, Math.min(5, r.requiredLevel)) as SkillProficiency;
    const weight = Math.max(1, Math.min(5, r.weight));

    const attainmentRatio = requiredLevel === 0 ? 1 : Math.min(currentLevel / requiredLevel, 1);
    totalWeight += weight;
    weightedSum += weight * attainmentRatio;

    const evidenceSource: EvidenceSource | 'none' = matched ? matched.evidenceSource : 'none';
    const confidence: ConfidenceLevel | 'none' = matched ? matched.confidence : 'none';

    confidenceWeightSum += weight * evidenceMultiplier(evidenceSource);
    if (evidenceSource !== 'none' && evidenceSource !== 'self_reported') {
      skillsWithStrongEvidence += 1;
    }

    const gapVal = Math.max(0, requiredLevel - currentLevel);
    const priority = computePriority(gapVal, weight, r.isCore);

    const draft: SkillGap = {
      skill: r.skill,
      canonicalName: r.canonicalName || normalizeSkillName(r.skill),
      category: r.category,
      currentLevel,
      requiredLevel,
      weight,
      gap: gapVal,
      attainmentRatio,
      evidenceSource,
      confidence,
      priority,
      isCore: r.isCore,
      rationale: r.rationale,
      recommendedAction: '',
    };
    draft.recommendedAction = suggestedActionForGap(draft);
    return draft;
  });

  const rawScore = totalWeight > 0 ? (weightedSum / totalWeight) * 100 : 0;
  const score = Math.round(Math.max(0, Math.min(100, rawScore)));
  const confidenceScore =
    totalWeight > 0 ? Math.round(Math.max(0, Math.min(100, (confidenceWeightSum / totalWeight) * 100))) : 0;
  const evidenceCoveragePct =
    safeReqs.length > 0 ? Math.round((skillsWithStrongEvidence / safeReqs.length) * 100) : 0;

  const priorityRank: Record<GapPriority, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
    met: 4,
  };

  const sortedGaps = [...gaps].sort((a, b) => {
    const pDiff = priorityRank[a.priority] - priorityRank[b.priority];
    if (pDiff !== 0) return pDiff;
    return b.gap * b.weight - a.gap * a.weight;
  });

  const strongestSkills = [...gaps]
    .filter((g) => g.currentLevel >= 3 || g.attainmentRatio >= 1)
    .sort((a, b) => b.attainmentRatio - a.attainmentRatio || b.currentLevel - a.currentLevel)
    .slice(0, 6);

  const improvementSkills = sortedGaps.filter((g) => g.gap > 0);
  const missingCriticalSkills = sortedGaps.filter((g) => g.priority === 'critical' || (g.isCore && g.currentLevel === 0));

  // Category breakdown
  const catMap = new Map<SkillCategory, { wTotal: number; wAtt: number; count: number; gapCount: number }>();
  for (const g of gaps) {
    const entry = catMap.get(g.category) || { wTotal: 0, wAtt: 0, count: 0, gapCount: 0 };
    entry.wTotal += g.weight;
    entry.wAtt += g.weight * g.attainmentRatio;
    entry.count += 1;
    if (g.gap > 0) entry.gapCount += 1;
    catMap.set(g.category, entry);
  }

  const categoryBreakdown = Array.from(catMap.entries()).map(([category, v]) => ({
    category,
    label: CATEGORY_LABELS[category],
    attainmentPct: v.wTotal > 0 ? Math.round((v.wAtt / v.wTotal) * 100) : 0,
    skillCount: v.count,
    gapCount: v.gapCount,
  }));

  // Career Readiness Radar dimensions (strictly truthful — null when not assessed)
  const techGaps = gaps.filter((g) => ['core', 'tools', 'architecture', 'data', 'cloud', 'security', 'design'].includes(g.category));
  const techWeight = techGaps.reduce((acc, g) => acc + g.weight, 0);
  const techScore = techWeight > 0
    ? Math.round((techGaps.reduce((acc, g) => acc + g.weight * g.attainmentRatio, 0) / techWeight) * 100)
    : null;

  const coreGaps = gaps.filter((g) => g.isCore);
  const coreWeight = coreGaps.reduce((acc, g) => acc + g.weight, 0);
  const roleKnowledgeScore = coreWeight > 0
    ? Math.round((coreGaps.reduce((acc, g) => acc + g.weight * g.attainmentRatio, 0) / coreWeight) * 100)
    : null;

  const completedProjects = profile.projects.filter((p) => p.status === 'completed');
  const relevantProjects = profile.projects.filter((p) =>
    p.skills.some((ps) => gaps.some((g) => normalizeSkillName(ps).toLowerCase() === g.canonicalName.toLowerCase()))
  );
  const projectScore =
    profile.projects.length === 0
      ? null
      : Math.min(100, Math.round(completedProjects.length * 30 + relevantProjects.length * 15));

  const experienceBaseMap: Record<UserProfile['experienceLevel'], number | null> = {
    none: null,
    intern: 45,
    junior: 70,
    mid: 90,
  };
  const expScore =
    experienceBaseMap[profile.experienceLevel] ??
    (completedProjects.length > 0 ? Math.min(60, completedProjects.length * 20) : null);

  const relevantAssessments = assessments.filter((a) =>
    gaps.some((g) => normalizeSkillName(a.skill).toLowerCase() === g.canonicalName.toLowerCase())
  );
  const problemSolvingScore =
    relevantAssessments.length > 0
      ? Math.round(relevantAssessments.reduce((acc, a) => acc + a.score, 0) / relevantAssessments.length)
      : null;

  const softGap = gaps.find((g) => g.category === 'soft');
  const commScore =
    softGap && softGap.evidenceSource !== 'none'
      ? Math.round(softGap.attainmentRatio * 100)
      : null;

  const credScore =
    profile.certifications.length > 0
      ? Math.min(100, profile.certifications.length * 35)
      : null;

  const dimensions: ReadinessDimension[] = [
    {
      key: 'technical',
      label: 'Technical Skills',
      score: techScore,
      status: techScore === null ? 'not_assessed' : evidenceCoveragePct >= 50 ? 'assessed' : 'partial',
      derivationNote: 'Weighted attainment across technical requirement categories for this role.',
      contributingItems: techGaps.map((g) => `${g.skill} (${g.currentLevel}/${g.requiredLevel})`),
      actionRoute: '/app/analysis',
    },
    {
      key: 'role_knowledge',
      label: 'Role Core',
      score: roleKnowledgeScore,
      status: roleKnowledgeScore === null ? 'not_assessed' : 'assessed',
      derivationNote: 'Attainment strictly across skills marked as Core for the target career.',
      contributingItems: coreGaps.map((g) => `${g.skill} (${g.currentLevel}/${g.requiredLevel})`),
      actionRoute: '/app/careers',
    },
    {
      key: 'projects',
      label: 'Projects',
      score: projectScore,
      status: projectScore === null ? 'not_assessed' : completedProjects.length >= 2 ? 'assessed' : 'partial',
      derivationNote: 'Based on logged completed projects and overlap with target role skills.',
      contributingItems:
        profile.projects.length > 0
          ? profile.projects.map((p) => `${p.title} (${p.status.replace('_', ' ')})`)
          : ['No projects added yet'],
      actionRoute: '/app/projects',
    },
    {
      key: 'experience',
      label: 'Practical Experience',
      score: expScore,
      status: expScore === null ? 'not_assessed' : 'partial',
      derivationNote: 'Reflects declared experience tier and completed hands-on project output.',
      contributingItems: [`Experience tier: ${profile.experienceLevel}`, `${completedProjects.length} completed projects`],
      actionRoute: '/app/profile',
    },
    {
      key: 'problem_solving',
      label: 'Assessments',
      score: problemSolvingScore,
      status: problemSolvingScore === null ? 'not_assessed' : 'assessed',
      derivationNote: 'Average score across completed CareerBridge skill checks matching this role.',
      contributingItems:
        relevantAssessments.length > 0
          ? relevantAssessments.map((a) => `${a.skill}: ${a.score}%`)
          : ['No role-relevant assessments completed yet'],
      actionRoute: '/app/assessments',
    },
    {
      key: 'communication',
      label: 'Communication',
      score: commScore,
      status: commScore === null ? 'not_assessed' : softGap?.evidenceSource === 'self_reported' ? 'partial' : 'assessed',
      derivationNote: 'Only assessed when a communication skill is recorded on your profile.',
      contributingItems: softGap ? [`${softGap.skill} (${softGap.currentLevel}/${softGap.requiredLevel})`] : ['Not yet assessed'],
      actionRoute: '/app/interview',
    },
    {
      key: 'credentials',
      label: 'Credentials',
      score: credScore,
      status: credScore === null ? 'not_assessed' : 'partial',
      derivationNote: 'Counts user-entered certifications (does not verify external issuers or prove expertise).',
      contributingItems:
        profile.certifications.length > 0
          ? profile.certifications.map((c) => `${c.title} (${c.issuer})`)
          : ['No certifications recorded'],
      actionRoute: '/app/portfolio',
    },
  ];

  return {
    careerId: career.id,
    careerTitle: career.title,
    score,
    totalWeight,
    weightedAttainment: Math.round(weightedSum * 100) / 100,
    confidenceScore,
    evidenceCoveragePct,
    strongestSkills,
    improvementSkills,
    missingCriticalSkills,
    gaps: sortedGaps,
    categoryBreakdown,
    dimensions,
    methodology: READINESS_METHODOLOGY,
    computedAt: new Date().toISOString(),
  };
}

export interface CareerComparisonSummary {
  career: CareerProfile;
  result: ReadinessResult;
  estimatedGapHours: number;
  transitionDifficulty: 'Low' | 'Moderate' | 'High';
  uniqueRequiredSkills: string[];
  firstProjectSuggestion: string;
}

export function compareCareers(
  profile: UserProfile,
  selectedCareers: CareerProfile[],
  assessments: AssessmentAttempt[] = []
): {
  items: CareerComparisonSummary[];
  sharedSkills: string[];
} {
  const results = selectedCareers.map((c) => ({
    career: c,
    result: calculateReadiness(profile, c, assessments),
  }));

  // Skills present across ALL selected careers
  const skillSets = selectedCareers.map(
    (c) => new Set(c.requirements.map((r) => normalizeSkillName(r.canonicalName || r.skill)))
  );
  const sharedSkills =
    skillSets.length > 1
      ? Array.from(skillSets[0]).filter((skill) => skillSets.every((s) => s.has(skill)))
      : [];

  const items: CareerComparisonSummary[] = results.map(({ career, result }, idx) => {
    const otherSkills = new Set<string>();
    skillSets.forEach((s, j) => {
      if (j !== idx) s.forEach((sk) => otherSkills.add(sk));
    });

    const uniqueRequiredSkills = career.requirements
      .map((r) => normalizeSkillName(r.canonicalName || r.skill))
      .filter((sk) => !otherSkills.has(sk));

    // Estimate roughly 12 hours per gap point (weighted moderately by core priority)
    const estimatedGapHours = Math.round(
      result.gaps.reduce((acc, g) => acc + g.gap * (g.isCore ? 14 : 9), 0)
    );

    const transitionDifficulty: 'Low' | 'Moderate' | 'High' =
      result.score >= 70 ? 'Low' : result.score >= 45 ? 'Moderate' : 'High';

    return {
      career,
      result,
      estimatedGapHours,
      transitionDifficulty,
      uniqueRequiredSkills,
      firstProjectSuggestion: career.suggestedProjects[0] || `Starter portfolio project for ${career.title}`,
    };
  });

  return { items, sharedSkills };
}

export function calculateJobMatch(
  profile: UserProfile,
  requiredSkills: JobRequirementSkill[],
  preferredSkills: JobRequirementSkill[]
): {
  matchScore: number;
  matchedSkills: string[];
  partialMatches: Array<{ skill: string; current: number; expected: number }>;
  missingSkills: string[];
  formulaNote: string;
} {
  // Required skills have weight 3, preferred skills have weight 1
  const all = [
    ...requiredSkills.map((s) => ({ ...s, w: 3 })),
    ...preferredSkills.map((s) => ({ ...s, w: 1 })),
  ];

  if (all.length === 0) {
    return {
      matchScore: 0,
      matchedSkills: [],
      partialMatches: [],
      missingSkills: [],
      formulaNote: 'No skills specified yet. Add required or preferred skills to compute a deterministic heuristic score.',
    };
  }

  let totalW = 0;
  let earnedW = 0;
  const matchedSkills: string[] = [];
  const partialMatches: Array<{ skill: string; current: number; expected: number }> = [];
  const missingSkills: string[] = [];

  for (const reqSkill of all) {
    const userSkill = findMatchingUserSkill(profile.skills, reqSkill.name, reqSkill.canonicalName);
    const current = userSkill ? userSkill.level : 0;
    const expected = Math.max(1, Math.min(5, reqSkill.expectedLevel || 3));
    const ratio = Math.min(current / expected, 1);

    totalW += reqSkill.w;
    earnedW += reqSkill.w * ratio;

    if (current >= expected) {
      matchedSkills.push(reqSkill.name);
    } else if (current > 0) {
      partialMatches.push({ skill: reqSkill.name, current, expected });
    } else {
      missingSkills.push(reqSkill.name);
    }
  }

  const matchScore = Math.round(Math.max(0, Math.min(100, (earnedW / totalW) * 100)));
  return {
    matchScore,
    matchedSkills,
    partialMatches,
    missingSkills,
    formulaNote:
      'Heuristic score: Required skills weighted 3×, Preferred skills weighted 1×. Attainment per skill capped at 100%. This is a coverage estimate, not a hiring probability.',
  };
}

export function computeActivityStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const unique = new Set(dates);
  const today = new Date();
  let streak = 0;
  for (let offset = 0; offset < 365; offset++) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const key = d.toISOString().slice(0, 10);
    if (unique.has(key)) {
      streak += 1;
    } else if (offset === 0) {
      // Allow streak to continue if user hasn't logged yet today
      continue;
    } else {
      break;
    }
  }
  return streak;
}
