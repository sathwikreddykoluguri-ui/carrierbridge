import { z } from 'zod';

export const skillLevelSchema = z.number().min(0).max(5);

export const resumeExtractRequestSchema = z.object({
  text: z.string().min(10).max(60000).optional(),
  fileBase64: z.string().min(10).max(12_000_000).optional(),
  mimeType: z.enum(['application/pdf', 'text/plain', 'text/markdown']).optional(),
  fileName: z.string().max(200).optional(),
  consent: z.literal(true),
}).refine((d) => Boolean(d.text || d.fileBase64), {
  message: 'Provide either resume text or a supported file payload.',
});

export const resumeExtractResponseSchema = z.object({
  fullName: z.string().optional(),
  educationLevel: z.string().optional(),
  degree: z.string().optional(),
  graduationYear: z.string().optional(),
  summary: z.string(),
  skills: z.array(z.object({
    name: z.string(),
    suggestedLevel: z.number().min(1).max(4),
    confidence: z.enum(['low', 'medium', 'high']),
    evidenceSnippet: z.string(),
  })),
  projects: z.array(z.object({
    title: z.string(),
    description: z.string(),
    skills: z.array(z.string()),
  })),
  certifications: z.array(z.object({
    title: z.string(),
    issuer: z.string(),
    year: z.string().optional(),
  })),
  extractionNotes: z.string(),
});

export const customCareerRequestSchema = z.object({
  roleTitle: z.string().min(2).max(120),
  domain: z.string().max(120).optional(),
  specialisation: z.string().max(120).optional(),
  technologies: z.array(z.string().max(60)).max(20).optional(),
  description: z.string().max(20000).optional(),
});

export const customCareerResponseSchema = z.object({
  title: z.string(),
  domain: z.string(),
  summary: z.string(),
  requirements: z.array(z.object({
    skill: z.string(),
    category: z.enum(['core', 'tools', 'architecture', 'data', 'design', 'security', 'soft', 'cloud']),
    requiredLevel: z.number().int().min(1).max(5),
    weight: z.number().int().min(1).max(5),
    isCore: z.boolean(),
    rationale: z.string(),
  })).min(3).max(18),
  responsibilities: z.array(z.string()).max(8),
  interviewTopics: z.array(z.string()).max(10),
  suggestedProjects: z.array(z.string()).max(6),
  assumptions: z.string(),
});

export const explainGapsRequestSchema = z.object({
  careerTitle: z.string().min(2).max(120),
  readinessScore: z.number().min(0).max(100),
  gaps: z.array(z.object({
    skill: z.string(),
    currentLevel: z.number().min(0).max(5),
    requiredLevel: z.number().min(0).max(5),
    weight: z.number().min(1).max(5),
    priority: z.string(),
    evidence: z.string(),
  })).max(30),
  strongestSkills: z.array(z.string()).max(15),
  userContext: z.object({
    status: z.string().optional(),
    weeklyHours: z.number().min(1).max(80).optional(),
    learningStyle: z.string().optional(),
  }).optional(),
});

export const explainGapsResponseSchema = z.object({
  executiveSummary: z.string(),
  priorityInsights: z.array(z.object({
    skill: z.string(),
    whyItMatters: z.string(),
    actionableAdvice: z.string(),
    commonMistake: z.string(),
  })),
  strengthNarrative: z.string(),
  recommendedFocusOrder: z.array(z.string()),
  honestCaveat: z.string(),
});

export const generateRoadmapRequestSchema = z.object({
  careerTitle: z.string().min(2).max(120),
  weeklyHours: z.number().min(1).max(60),
  learningStyle: z.enum(['video', 'reading', 'hands-on', 'mixed']),
  targetWeeks: z.number().int().min(2).max(24).default(8),
  gaps: z.array(z.object({
    skill: z.string(),
    currentLevel: z.number().min(0).max(5),
    requiredLevel: z.number().min(0).max(5),
    priority: z.enum(['critical', 'high', 'medium', 'low']),
  })).min(1).max(15),
  completedSkills: z.array(z.string()).max(30).optional(),
});

export const generateRoadmapResponseSchema = z.object({
  title: z.string(),
  assumptions: z.string(),
  phases: z.array(z.object({
    weekRange: z.string(),
    theme: z.string(),
    tasks: z.array(z.object({
      title: z.string(),
      skill: z.string(),
      type: z.enum(['concept', 'docs', 'video', 'practice', 'project', 'assessment', 'review']),
      estimatedHours: z.number().min(0.5).max(40),
      objective: z.string(),
      prerequisite: z.string(),
      practiceActivity: z.string(),
      completionCriteria: z.string(),
      resourceSearchQuery: z.string(),
      resourceProviderHint: z.string(),
    })).min(1).max(6),
  })).min(1).max(8),
});

export const generateAssessmentRequestSchema = z.object({
  skill: z.string().min(1).max(100),
  level: z.number().int().min(1).max(5),
  questionCount: z.number().int().min(3).max(8).default(5),
  careerTitle: z.string().max(120).optional(),
});

export const assessmentQuestionSchema = z.object({
  id: z.string(),
  type: z.enum(['mcq', 'short_answer', 'scenario', 'code_reasoning']),
  prompt: z.string(),
  options: z.array(z.string()).optional(),
  correctOptionIndex: z.number().int().min(0).max(5).optional(),
  rubricKeywords: z.array(z.string()).optional(),
  sampleAnswer: z.string(),
  explanation: z.string(),
});

export const generateAssessmentResponseSchema = z.object({
  skill: z.string(),
  level: z.number().int().min(1).max(5),
  scoringCriteria: z.string(),
  questions: z.array(assessmentQuestionSchema).min(3).max(8),
});

export const gradeAssessmentRequestSchema = z.object({
  skill: z.string().min(1).max(100),
  level: z.number().int().min(1).max(5),
  questions: z.array(z.object({
    id: z.string(),
    type: z.enum(['mcq', 'short_answer', 'scenario', 'code_reasoning']),
    prompt: z.string(),
    options: z.array(z.string()).optional(),
    correctOptionIndex: z.number().int().min(0).max(5).optional(),
    sampleAnswer: z.string(),
    userAnswer: z.string().max(4000),
  })).min(1).max(8),
});

export const gradeAssessmentResponseSchema = z.object({
  questionFeedback: z.array(z.object({
    id: z.string(),
    scoreOutOf100: z.number().min(0).max(100),
    isCorrectOrStrong: z.boolean(),
    feedback: z.string(),
    misconceptionToFix: z.string(),
  })),
  overallSummary: z.string(),
  recommendedNextAction: z.string(),
  confidenceNote: z.string(),
  suggestedProficiencyDelta: z.enum(['none', 'reinforce_prerequisite', 'ready_for_next']),
});

export const generateProjectsRequestSchema = z.object({
  careerTitle: z.string().min(2).max(120),
  targetSkills: z.array(z.string()).min(1).max(8),
  level: z.enum(['mini', 'beginner', 'intermediate', 'capstone']).default('intermediate'),
  currentSkills: z.array(z.string()).max(30).optional(),
});

export const generateProjectsResponseSchema = z.object({
  projects: z.array(z.object({
    title: z.string(),
    difficulty: z.enum(['mini', 'beginner', 'intermediate', 'capstone']),
    estimatedHours: z.number().min(2).max(120),
    problemStatement: z.string(),
    relevanceToCareer: z.string(),
    skillsTargeted: z.array(z.string()),
    skillsCovered: z.array(z.string()),
    expectedFeatures: z.array(z.string()),
    suggestedTech: z.array(z.string()),
    milestones: z.array(z.string()),
    acceptanceCriteria: z.array(z.string()),
    extensions: z.array(z.string()),
    evidenceToCapture: z.array(z.string()),
  })).min(1).max(4),
});

export const interviewStartRequestSchema = z.object({
  roleTitle: z.string().min(2).max(120),
  level: z.enum(['intern', 'entry', 'intermediate']),
  mode: z.enum(['technical', 'behavioral', 'project', 'mixed']),
  focusSkills: z.array(z.string()).max(8),
  projectContext: z.string().max(1500).optional(),
});

export const interviewStartResponseSchema = z.object({
  openingNote: z.string(),
  question: z.string(),
  questionCategory: z.string(),
  whatInterviewerLooksFor: z.string(),
});

export const interviewRespondRequestSchema = z.object({
  roleTitle: z.string().min(2).max(120),
  level: z.enum(['intern', 'entry', 'intermediate']),
  mode: z.enum(['technical', 'behavioral', 'project', 'mixed']),
  questionNumber: z.number().int().min(1).max(8),
  totalQuestions: z.number().int().min(3).max(8),
  history: z.array(z.object({
    question: z.string(),
    answer: z.string().max(5000),
  })).min(1).max(8),
});

export const interviewRespondResponseSchema = z.object({
  evaluation: z.object({
    clarity: z.number().int().min(1).max(5),
    depth: z.number().int().min(1).max(5),
    relevance: z.number().int().min(1).max(5),
    strengths: z.array(z.string()),
    gaps: z.array(z.string()),
    improvedApproach: z.string(),
  }),
  isComplete: z.boolean(),
  nextQuestion: z.string().optional(),
  nextQuestionCategory: z.string().optional(),
  finalSummary: z.object({
    overallFeedback: z.string(),
    strongestAreas: z.array(z.string()),
    practicePriorities: z.array(z.string()),
    recommendedNextSteps: z.array(z.string()),
  }).optional(),
});

export const jobExtractRequestSchema = z.object({
  jobDescription: z.string().min(30).max(40000),
});

export const jobExtractResponseSchema = z.object({
  jobTitle: z.string(),
  experienceExpectation: z.string(),
  requiredSkills: z.array(z.object({
    name: z.string(),
    expectedLevel: z.number().int().min(1).max(5),
    confidence: z.enum(['low', 'medium', 'high']),
  })),
  preferredSkills: z.array(z.object({
    name: z.string(),
    expectedLevel: z.number().int().min(1).max(5),
    confidence: z.enum(['low', 'medium', 'high']),
  })),
  responsibilities: z.array(z.string()),
  qualifications: z.array(z.string()),
  toolsAndTech: z.array(z.string()),
  importantPhrases: z.array(z.string()),
  extractionCaveat: z.string(),
  likelyInterviewQuestions: z.array(z.string()),
  resumeAlignmentTips: z.array(z.string()),
});

export const coachChatRequestSchema = z.object({
  message: z.string().min(1).max(2500),
  screenContext: z.string().max(120),
  history: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string().max(3000),
  })).max(12),
  profileSummary: z.object({
    name: z.string().optional(),
    targetCareer: z.string().optional(),
    readinessScore: z.number().min(0).max(100).optional(),
    topGaps: z.array(z.string()).max(8).optional(),
    strongestSkills: z.array(z.string()).max(8).optional(),
    roadmapCompletionPct: z.number().min(0).max(100).optional(),
    weeklyHours: z.number().min(1).max(80).optional(),
    recentAssessment: z.string().max(200).optional(),
  }),
});

export const coachChatResponseSchema = z.object({
  reply: z.string(),
  suggestedActions: z.array(z.object({
    label: z.string(),
    prompt: z.string(),
  })).max(3),
  caveat: z.string().optional(),
});

export const resourceSuggestRequestSchema = z.object({
  skill: z.string().min(1).max(100),
  currentLevel: z.number().min(0).max(5),
  targetLevel: z.number().min(1).max(5),
  learningStyle: z.enum(['video', 'reading', 'hands-on', 'mixed']),
});

export const resourceSuggestResponseSchema = z.object({
  recommendations: z.array(z.object({
    title: z.string(),
    provider: z.string(),
    format: z.enum(['documentation', 'course', 'tutorial', 'video', 'practice', 'book', 'project']),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
    whyRecommended: z.string(),
    estimatedTime: z.string(),
    searchPhrase: z.string(),
    costNote: z.string(),
  })).min(2).max(6),
});

export const compareCareersAiRequestSchema = z.object({
  careers: z.array(z.object({
    title: z.string(),
    domain: z.string(),
    readinessScore: z.number().min(0).max(100),
    estimatedGapHours: z.number().min(0),
    transitionDifficulty: z.string(),
    criticalMissing: z.array(z.string()).max(10),
    uniqueSkills: z.array(z.string()).max(10),
  })).min(2).max(3),
  sharedSkills: z.array(z.string()).max(20),
  weeklyHours: z.number().min(1).max(60),
});

export const compareCareersAiResponseSchema = z.object({
  executiveComparison: z.string(),
  highestLeverageSkills: z.array(z.string()).max(6),
  pathTradeoffs: z.array(z.object({
    careerTitle: z.string(),
    bestFitIf: z.string(),
    mainChallenge: z.string(),
    firstMilestone: z.string(),
  })),
  recommendedDecisionStep: z.string(),
  caveat: z.string(),
});

export const skillTwinAiRequestSchema = z.object({
  careerTitle: z.string().min(2).max(120),
  skills: z.array(z.object({
    name: z.string(),
    level: z.number().min(0).max(5),
    evidenceSource: z.string(),
    confidence: z.string(),
  })).min(1).max(40),
  recentEvents: z.array(z.string()).max(10).optional(),
});

export const skillTwinAiResponseSchema = z.object({
  profileSummary: z.string(),
  confidenceStrengths: z.array(z.string()).max(5),
  verificationPriorities: z.array(z.object({
    skill: z.string(),
    currentGapInProof: z.string(),
    fastestVerificationStep: z.string(),
  })).max(6),
  honestCaveat: z.string(),
});

export const adaptRoadmapRequestSchema = z.object({
  careerTitle: z.string().min(2).max(120),
  weeklyHours: z.number().min(1).max(60),
  completedTasks: z.array(z.string()).max(40),
  skippedTasks: z.array(z.object({
    title: z.string(),
    reason: z.string().optional(),
  })).max(20),
  pendingTasks: z.array(z.object({
    id: z.string(),
    title: z.string(),
    skill: z.string(),
    type: z.string(),
    estimatedHours: z.number(),
  })).min(1).max(30),
  recentAssessments: z.array(z.object({
    skill: z.string(),
    score: z.number().min(0).max(100),
    suggestedDelta: z.string(),
  })).max(10),
});

export const adaptRoadmapResponseSchema = z.object({
  adaptationSummary: z.string(),
  recommendations: z.array(z.object({
    taskId: z.string(),
    action: z.enum(['keep', 'accelerate', 'add_prerequisite', 'reschedule']),
    rationale: z.string(),
    suggestedAdjustment: z.string(),
  })).max(15),
  newSupportTask: z.object({
    title: z.string(),
    skill: z.string(),
    estimatedHours: z.number().min(0.5).max(12),
    objective: z.string(),
    practiceActivity: z.string(),
    resourceSearchQuery: z.string(),
  }).optional(),
  honestNote: z.string(),
});

export const analyzePortfolioRequestSchema = z.object({
  careerTitle: z.string().min(2).max(120),
  requiredSkills: z.array(z.string()).max(20),
  evidenceItems: z.array(z.object({
    skill: z.string(),
    type: z.string(),
    title: z.string(),
    verificationStatus: z.string(),
    hasUrl: z.boolean(),
  })).max(50),
});

export const analyzePortfolioResponseSchema = z.object({
  coverageSummary: z.string(),
  strongestProofAreas: z.array(z.string()).max(5),
  missingProofSkills: z.array(z.string()).max(8),
  packagingTips: z.array(z.string()).max(5),
  honestCaveat: z.string(),
});

export const careerDiscoveryRequestSchema = z.object({
  interests: z.string().min(5).max(1500),
  currentSkills: z.array(z.string().max(80)).max(30).optional(),
  experienceTier: z.enum(['beginner', 'student', 'fresher', 'intermediate', 'advanced']).optional(),
  catalog: z.array(z.object({
    id: z.string().max(128),
    title: z.string().max(140),
    domain: z.string().max(140),
    specialisations: z.array(z.object({
      id: z.string().max(128),
      name: z.string().max(140),
    })).max(12),
    topSkills: z.array(z.string().max(80)).max(12),
  })).min(1).max(60),
});

export const careerDiscoveryResponseSchema = z.object({
  summary: z.string(),
  recommendations: z.array(z.object({
    careerId: z.string(),
    careerTitle: z.string(),
    specialisationId: z.string().optional(),
    specialisationName: z.string().optional(),
    fitReason: z.string(),
    suggestedFirstStep: z.string(),
    matchTier: z.enum(['strong', 'good', 'stretch']),
  })).min(1).max(6),
  caveat: z.string(),
});

