import type { AppState, UserProfile } from '../../types/career';

export const STORAGE_KEY = 'careerbridge_state_v1';
export const CURRENT_SCHEMA_VERSION = 1;

export function createEmptyProfile(): UserProfile {
  return {
    fullName: '',
    educationLevel: 'Undergraduate',
    degree: '',
    graduationYear: '2026',
    status: 'student',
    experienceLevel: 'none',
    weeklyHours: 8,
    learningStyle: 'hands-on',
    targetDate: '',
    primaryCareerId: 'full-stack-developer',
    secondaryCareerIds: [],
    bio: '',
    onboardingCompleted: false,
    skills: [],
    projects: [],
    certifications: [],
    evidence: [],
  };
}

export function createDefaultState(): AppState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    profile: createEmptyProfile(),
    customCareers: [],
    roadmap: null,
    bookmarkedResourceIds: [],
    aiSuggestedResources: [],
    assessmentHistory: [],
    interviewHistory: [],
    jobAnalyses: [],
    skillTwinEvents: [],
    readinessHistory: [],
    activityLog: [],
    gapExplanations: {},
    settings: {
      reduceMotion: false,
      gamificationEnabled: true,
      portfolioDefaultVisibility: 'public',
      resumeAiConsentGiven: false,
      weeklyGoalTasks: 3,
      emailNotifications: true,
      weeklyDigest: true,
      marketingEmails: false,
      profileVisibility: 'private',
      shareAnonymousAnalytics: false,
    },
    coachMessages: [],
    lastUpdated: new Date().toISOString(),
  };
}

function isObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

/**
 * Migration-safe parser that handles missing keys, older schemas, or corrupted JSON gracefully
 * without ever fabricating fake user achievements or crashing the app.
 */
export function loadAppState(): AppState {
  if (typeof window === 'undefined') return createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed: unknown = JSON.parse(raw);
    if (!isObject(parsed)) return createDefaultState();

    const base = createDefaultState();
    const profileObj = isObject(parsed.profile) ? parsed.profile : {};
    const settingsObj = isObject(parsed.settings) ? parsed.settings : {};

    return {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      profile: {
        ...base.profile,
        ...profileObj,
        skills: Array.isArray(profileObj.skills) ? profileObj.skills : [],
        projects: Array.isArray(profileObj.projects) ? profileObj.projects : [],
        certifications: Array.isArray(profileObj.certifications) ? profileObj.certifications : [],
        evidence: Array.isArray(profileObj.evidence) ? profileObj.evidence : [],
        secondaryCareerIds: Array.isArray(profileObj.secondaryCareerIds) ? profileObj.secondaryCareerIds : [],
      },
      customCareers: Array.isArray(parsed.customCareers) ? parsed.customCareers : [],
      roadmap: isObject(parsed.roadmap) ? (parsed.roadmap as unknown as AppState['roadmap']) : null,
      bookmarkedResourceIds: Array.isArray(parsed.bookmarkedResourceIds) ? parsed.bookmarkedResourceIds : [],
      aiSuggestedResources: Array.isArray(parsed.aiSuggestedResources) ? parsed.aiSuggestedResources : [],
      assessmentHistory: Array.isArray(parsed.assessmentHistory) ? parsed.assessmentHistory : [],
      interviewHistory: Array.isArray(parsed.interviewHistory) ? parsed.interviewHistory : [],
      jobAnalyses: Array.isArray(parsed.jobAnalyses) ? parsed.jobAnalyses : [],
      skillTwinEvents: Array.isArray(parsed.skillTwinEvents) ? parsed.skillTwinEvents : [],
      readinessHistory: Array.isArray(parsed.readinessHistory) ? parsed.readinessHistory : [],
      activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [],
      gapExplanations: isObject(parsed.gapExplanations)
        ? (parsed.gapExplanations as unknown as AppState['gapExplanations'])
        : {},
      settings: {
        ...base.settings,
        ...settingsObj,
      },
      coachMessages: Array.isArray(parsed.coachMessages) ? parsed.coachMessages : [],
      lastUpdated: typeof parsed.lastUpdated === 'string' ? parsed.lastUpdated : new Date().toISOString(),
    };
  } catch {
    return createDefaultState();
  }
}

export function saveAppState(state: AppState): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const serialized = JSON.stringify({
      ...state,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      lastUpdated: new Date().toISOString(),
    });
    window.localStorage.setItem(STORAGE_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

export function clearAppState(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY);
}

export function exportStateAsJson(state: AppState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `careerbridge-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
