export type SkillProficiency = 0 | 1 | 2 | 3 | 4 | 5;

export const PROFICIENCY_LABELS: Record<SkillProficiency, string> = {
  0: 'No experience',
  1: 'Awareness',
  2: 'Beginner',
  3: 'Intermediate',
  4: 'Advanced',
  5: 'Expert',
};

export type SkillCategory =
  | 'core'
  | 'tools'
  | 'architecture'
  | 'data'
  | 'design'
  | 'security'
  | 'soft'
  | 'cloud';

export const CATEGORY_LABELS: Record<SkillCategory, string> = {
  core: 'Core Engineering',
  tools: 'Tools & Frameworks',
  architecture: 'Architecture & Systems',
  data: 'Data & Analytics',
  design: 'Design & UX',
  security: 'Security & Reliability',
  soft: 'Communication & Collaboration',
  cloud: 'Cloud & Infrastructure',
};

export type EvidenceSource =
  | 'self_reported'
  | 'project'
  | 'assessment'
  | 'certification'
  | 'multiple';

export type VerificationStatus =
  | 'user_provided'
  | 'system_assessment'
  | 'externally_verified';

export type ConfidenceLevel = 'low' | 'medium' | 'high';

export interface SkillEvidenceItem {
  id: string;
  skillName: string;
  canonicalName: string;
  type: 'project' | 'assessment' | 'certification' | 'work_experience' | 'repository' | 'other';
  title: string;
  description: string;
  date: string;
  url?: string;
  relatedId?: string;
  verificationStatus: VerificationStatus;
  confidenceContribution: number; // 0..100 additive indicator capped at 100
  visibility: 'public' | 'private';
}

export interface UserSkill {
  id: string;
  name: string;
  canonicalName: string;
  level: SkillProficiency;
  evidenceSource: EvidenceSource;
  confidence: ConfidenceLevel;
  lastUpdated: string;
  notes?: string;
}

export interface UserProjectItem {
  id: string;
  title: string;
  description: string;
  difficulty?: 'mini' | 'beginner' | 'intermediate' | 'capstone';
  status: 'not_started' | 'in_progress' | 'completed';
  skills: string[];
  repoUrl?: string;
  demoUrl?: string;
  milestones?: Array<{ id: string; text: string; done: boolean }>;
  reflection?: string;
  estimatedHours?: number;
  createdAt: string;
  completedAt?: string;
  problemStatement?: string;
  expectedFeatures?: string[];
  suggestedTech?: string[];
  acceptanceCriteria?: string[];
  extensions?: string[];
  evidenceToCapture?: string[];
  relevanceToCareer?: string;
}

export interface UserCertification {
  id: string;
  title: string;
  issuer: string;
  year: string;
  credentialId?: string;
  skills: string[];
}

export type CareerExperienceTier =
  | 'beginner'
  | 'student'
  | 'fresher'
  | 'intermediate'
  | 'advanced';

export const EXPERIENCE_TIER_LABELS: Record<CareerExperienceTier, string> = {
  beginner: 'Beginner',
  student: 'Student',
  fresher: 'Fresher',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

export interface AlternativeCareerGoal {
  careerId: string;
  domainId?: string;
  specialisationId?: string;
  technologies?: string[];
  experienceTier?: CareerExperienceTier;
  savedAt: string;
}

export interface CareerDomain {
  id: string;
  name: string;
  category:
    | 'AI & Data'
    | 'Cloud & Infrastructure'
    | 'Software & Apps'
    | 'Design & Product'
    | 'Emerging Tech'
    | 'Enterprise & Growth';
  description: string;
  iconKey: string;
  aliases: string[];
  popular?: boolean;
}

export interface CareerSpecialisation {
  id: string;
  name: string;
  summary: string;
  focusSkills: CareerSkillRequirement[];
  technologies: string[];
  recommendedCertifications?: string[];
  suggestedProjects?: string[];
}

export interface UserProfile {
  fullName: string;
  educationLevel: string;
  degree: string;
  graduationYear: string;
  status: 'student' | 'graduate' | 'employed' | 'career_switcher' | 'other';
  experienceLevel: 'none' | 'intern' | 'junior' | 'mid';
  weeklyHours: number;
  learningStyle: 'video' | 'reading' | 'hands-on' | 'mixed';
  targetDate: string;
  primaryCareerId: string;
  primaryDomainId?: string;
  primarySpecialisationId?: string;
  selectedTechnologies?: string[];
  targetExperienceTier?: CareerExperienceTier;
  careerSelectedAt?: string;
  recentCareerIds?: string[];
  alternativeGoals?: AlternativeCareerGoal[];
  secondaryCareerIds: string[];
  bio?: string;
  email?: string;
  photoURL?: string;
  createdAt?: string;
  resumeFileName?: string;
  resumeParsedAt?: string;
  onboardingCompleted: boolean;
  skills: UserSkill[];
  projects: UserProjectItem[];
  certifications: UserCertification[];
  evidence: SkillEvidenceItem[];
}

export interface CareerSkillRequirement {
  skill: string;
  canonicalName: string;
  category: SkillCategory;
  requiredLevel: SkillProficiency;
  weight: number; // positive 1..5
  isCore: boolean;
  rationale: string;
  prerequisites?: string[];
  relatedTechnologies?: string[];
  evidenceTypes?: string[];
  estimatedHours?: number;
}

export interface CareerProfile {
  id: string;
  title: string;
  domain: string;
  domainId?: string;
  specialisationId?: string;
  specialisationName?: string;
  summary: string;
  isCustom?: boolean;
  isProvisional?: boolean;
  sourceLabel: string;
  requirements: CareerSkillRequirement[];
  preferredSkills?: string[];
  technologies?: string[];
  concepts?: string[];
  recommendedCertifications?: string[];
  learningResources?: Array<{ title: string; provider: string; url?: string; searchPhrase?: string }>;
  specialisations?: CareerSpecialisation[];
  relatedCareerIds?: string[];
  aliases?: string[];
  popular?: boolean;
  responsibilities: string[];
  beginnerToAdvancedPath: string[];
  suggestedProjects: string[];
  interviewTopics: string[];
  entryExpectations: string;
  intermediateExpectations: string;
}

export type GapPriority = 'critical' | 'high' | 'medium' | 'low' | 'met';

export interface SkillGap {
  skill: string;
  canonicalName: string;
  category: SkillCategory;
  currentLevel: SkillProficiency;
  requiredLevel: SkillProficiency;
  weight: number;
  gap: number;
  attainmentRatio: number; // 0..1
  evidenceSource: EvidenceSource | 'none';
  confidence: ConfidenceLevel | 'none';
  priority: GapPriority;
  isCore: boolean;
  rationale: string;
  recommendedAction: string;
}

export interface ReadinessDimension {
  key: string;
  label: string;
  score: number | null; // null = not assessed
  status: 'assessed' | 'partial' | 'not_assessed';
  derivationNote: string;
  contributingItems: string[];
  actionRoute: string;
}

export interface ReadinessResult {
  careerId: string;
  careerTitle: string;
  score: number; // 0..100 deterministic
  totalWeight: number;
  weightedAttainment: number;
  confidenceScore: number; // 0..100 based on evidence coverage
  evidenceCoveragePct: number;
  strongestSkills: SkillGap[];
  improvementSkills: SkillGap[];
  missingCriticalSkills: SkillGap[];
  gaps: SkillGap[];
  categoryBreakdown: Array<{
    category: SkillCategory;
    label: string;
    attainmentPct: number;
    skillCount: number;
    gapCount: number;
  }>;
  dimensions: ReadinessDimension[];
  methodology: string;
  computedAt: string;
}

export interface RoadmapTask {
  id: string;
  title: string;
  skill: string;
  type: 'concept' | 'docs' | 'video' | 'practice' | 'project' | 'assessment' | 'review';
  estimatedHours: number;
  objective: string;
  prerequisite: string;
  practiceActivity: string;
  completionCriteria: string;
  resourceSearchQuery: string;
  resourceProviderHint: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'skipped';
  skipReason?: string;
  notes?: string;
  completedAt?: string;
}

export interface RoadmapPhase {
  id: string;
  weekRange: string;
  theme: string;
  tasks: RoadmapTask[];
}

export interface Roadmap {
  id: string;
  careerId: string;
  careerTitle: string;
  title: string;
  assumptions: string;
  paused: boolean;
  weeklyHours: number;
  learningStyle: UserProfile['learningStyle'];
  createdAt: string;
  updatedAt: string;
  phases: RoadmapPhase[];
}

export interface LearningResource {
  id: string;
  title: string;
  provider: string;
  format: 'documentation' | 'course' | 'tutorial' | 'video' | 'practice' | 'book' | 'project';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  skills: string[];
  costLabel: 'Free' | 'Free tier / Check pricing' | 'Check provider pricing';
  whyRecommended: string;
  estimatedTime: string;
  verifiedUrl?: string; // only populated for official verified URLs
  searchPhrase?: string;
  isVerifiedSource: boolean;
  isBookmarked?: boolean;
}

export interface AssessmentQuestion {
  id: string;
  type: 'mcq' | 'short_answer' | 'scenario' | 'code_reasoning';
  prompt: string;
  options?: string[];
  correctOptionIndex?: number;
  rubricKeywords?: string[];
  sampleAnswer: string;
  explanation: string;
}

export interface AssessmentAttempt {
  id: string;
  skill: string;
  canonicalName: string;
  level: number;
  score: number;
  scoringCriteria: string;
  overallSummary: string;
  recommendedNextAction: string;
  confidenceNote: string;
  suggestedProficiencyDelta: 'none' | 'reinforce_prerequisite' | 'ready_for_next';
  questionResults: Array<{
    id: string;
    prompt: string;
    type: AssessmentQuestion['type'];
    userAnswer: string;
    scoreOutOf100: number;
    isCorrectOrStrong: boolean;
    feedback: string;
    misconceptionToFix: string;
    sampleAnswer: string;
  }>;
  createdAt: string;
}

export interface InterviewMessageEval {
  clarity: number;
  depth: number;
  relevance: number;
  strengths: string[];
  gaps: string[];
  improvedApproach: string;
}

export interface InterviewTurn {
  question: string;
  category: string;
  answer: string;
  evaluation?: InterviewMessageEval;
}

export interface InterviewSession {
  id: string;
  roleTitle: string;
  level: 'intern' | 'entry' | 'intermediate';
  mode: 'technical' | 'behavioral' | 'project' | 'mixed';
  turns: InterviewTurn[];
  finalSummary?: {
    overallFeedback: string;
    strongestAreas: string[];
    practicePriorities: string[];
    recommendedNextSteps: string[];
  };
  createdAt: string;
  completedAt?: string;
}

export interface JobRequirementSkill {
  id: string;
  name: string;
  canonicalName: string;
  expectedLevel: SkillProficiency;
  confidence: ConfidenceLevel;
  importance: 'required' | 'preferred';
}

export interface JobDescriptionAnalysis {
  id: string;
  jobTitle: string;
  experienceExpectation: string;
  rawTextPreview: string;
  requiredSkills: JobRequirementSkill[];
  preferredSkills: JobRequirementSkill[];
  responsibilities: string[];
  qualifications: string[];
  toolsAndTech: string[];
  importantPhrases: string[];
  extractionCaveat: string;
  likelyInterviewQuestions: string[];
  resumeAlignmentTips: string[];
  matchScore?: number;
  matchedSkills?: string[];
  partialMatches?: Array<{ skill: string; current: number; expected: number }>;
  missingSkills?: string[];
  createdAt: string;
}

export interface SkillTwinEvent {
  id: string;
  skill: string;
  changeSummary: string;
  reason: string;
  previousLevel?: number;
  newLevel?: number;
  source: 'profile' | 'assessment' | 'project' | 'certification' | 'onboarding' | 'resume';
  timestamp: string;
}

export interface ReadinessHistoryPoint {
  id: string;
  date: string;
  careerId: string;
  careerTitle: string;
  score: number;
  confidenceScore: number;
}

export interface ActivityLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  type: 'task_completed' | 'assessment' | 'project_completed' | 'interview' | 'evidence_added' | 'profile_updated' | 'jd_analyzed';
  label: string;
  minutesLogged?: number;
  timestamp: string;
}

export interface GapExplanationCache {
  careerId: string;
  readinessScore: number;
  executiveSummary: string;
  priorityInsights: Array<{
    skill: string;
    whyItMatters: string;
    actionableAdvice: string;
    commonMistake: string;
  }>;
  strengthNarrative: string;
  recommendedFocusOrder: string[];
  honestCaveat: string;
  generatedAt: string;
}

export interface AppSettings {
  reduceMotion: boolean;
  gamificationEnabled: boolean;
  portfolioDefaultVisibility: 'public' | 'private';
  resumeAiConsentGiven: boolean;
  weeklyGoalTasks: number;
  emailNotifications: boolean;
  weeklyDigest: boolean;
  marketingEmails: boolean;
  profileVisibility: 'private' | 'link_only';
  shareAnonymousAnalytics: boolean;
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  suggestedActions?: Array<{ label: string; prompt: string }>;
  caveat?: string;
  timestamp: string;
}

export interface AppState {
  schemaVersion: number;
  profile: UserProfile;
  customCareers: CareerProfile[];
  roadmap: Roadmap | null;
  bookmarkedResourceIds: string[];
  aiSuggestedResources: LearningResource[];
  assessmentHistory: AssessmentAttempt[];
  interviewHistory: InterviewSession[];
  jobAnalyses: JobDescriptionAnalysis[];
  skillTwinEvents: SkillTwinEvent[];
  readinessHistory: ReadinessHistoryPoint[];
  activityLog: ActivityLogEntry[];
  gapExplanations: Record<string, GapExplanationCache>;
  settings: AppSettings;
  coachMessages: CoachMessage[];
  lastUpdated: string;
}
