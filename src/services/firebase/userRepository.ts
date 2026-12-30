import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { CURRENT_SCHEMA_VERSION, createDefaultState } from '../storage/store';
import type {
  ActivityLogEntry,
  AppSettings,
  AppState,
  AssessmentAttempt,
  CareerProfile,
  CoachMessage,
  GapExplanationCache,
  InterviewSession,
  JobDescriptionAnalysis,
  LearningResource,
  ReadinessHistoryPoint,
  Roadmap,
  SkillEvidenceItem,
  SkillTwinEvent,
  UserCertification,
  UserProfile,
  UserProjectItem,
  UserSkill,
} from '../../types/career';
import { db, handleFirestoreError, OperationType } from './config';

export type WorkspaceSliceKey =
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'evidence'
  | 'roadmap'
  | 'customCareers'
  | 'assessments'
  | 'interviews'
  | 'jobAnalyses'
  | 'twinEvents'
  | 'readinessHistory'
  | 'activityLog'
  | 'gapExplanations'
  | 'coach'
  | 'resources'
  | 'careerSelection';

export const ALL_SLICE_KEYS: WorkspaceSliceKey[] = [
  'skills',
  'projects',
  'certifications',
  'evidence',
  'roadmap',
  'customCareers',
  'assessments',
  'interviews',
  'jobAnalyses',
  'twinEvents',
  'readinessHistory',
  'activityLog',
  'gapExplanations',
  'coach',
  'resources',
  'careerSelection',
];

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

function sanitizeString(value: string | undefined | null, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

function sanitizeId(value: string | undefined | null, fallback: string): string {
  const cleaned = (value ?? '').trim();
  if (cleaned.length >= 1 && cleaned.length <= 128 && ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return fallback;
}

function sanitizePhotoUrl(url: string | undefined | null): string {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('https://') && trimmed.length <= 1000) return trimmed;
  return '';
}

function stripUndefined<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (input && typeof input === 'object' && !(input instanceof Timestamp)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return input;
}

export function normalizeSettings(s?: Partial<AppSettings>): AppSettings {
  const base = createDefaultState().settings;
  const weeklyGoalTasks = Math.max(1, Math.min(20, Number(s?.weeklyGoalTasks) || base.weeklyGoalTasks));
  return {
    reduceMotion: Boolean(s?.reduceMotion ?? base.reduceMotion),
    gamificationEnabled: Boolean(s?.gamificationEnabled ?? base.gamificationEnabled),
    portfolioDefaultVisibility:
      s?.portfolioDefaultVisibility === 'private' ? 'private' : 'public',
    resumeAiConsentGiven: Boolean(s?.resumeAiConsentGiven ?? base.resumeAiConsentGiven),
    weeklyGoalTasks,
    emailNotifications: Boolean(s?.emailNotifications ?? base.emailNotifications),
    weeklyDigest: Boolean(s?.weeklyDigest ?? base.weeklyDigest),
    marketingEmails: Boolean(s?.marketingEmails ?? base.marketingEmails),
    profileVisibility: s?.profileVisibility === 'link_only' ? 'link_only' : 'private',
    shareAnonymousAnalytics: Boolean(s?.shareAnonymousAnalytics ?? base.shareAnonymousAnalytics),
  };
}

function deriveProvider(user: User): 'password' | 'google.com' | 'other' {
  const providerId = user.providerData[0]?.providerId;
  if (providerId === 'google.com') return 'google.com';
  if (providerId === 'password') return 'password';
  return 'other';
}

function toIsoDate(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export interface LoadedWorkspace {
  state: AppState;
  existingSlices: Set<WorkspaceSliceKey>;
  createdAt: string;
}

export async function ensureUserAccountAndLoad(
  user: User,
  displayNameOverride?: string
): Promise<LoadedWorkspace> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const defaultState = createDefaultState();

  let userData: Record<string, unknown> | null = null;

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      userData = snap.data() as Record<string, unknown>;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  if (!userData) {
    const initialFullName = sanitizeString(
      displayNameOverride || user.displayName || '',
      120
    );
    const initialDoc = {
      uid: user.uid,
      email: sanitizeString(user.email || '', 254),
      fullName: initialFullName,
      photoURL: sanitizePhotoUrl(user.photoURL),
      authProvider: deriveProvider(user),
      emailVerified: Boolean(user.emailVerified),
      onboardingCompleted: false,
      educationLevel: sanitizeString(defaultState.profile.educationLevel, 120),
      degree: '',
      graduationYear: sanitizeString(defaultState.profile.graduationYear, 16),
      status: defaultState.profile.status,
      experienceLevel: defaultState.profile.experienceLevel,
      weeklyHours: defaultState.profile.weeklyHours,
      learningStyle: defaultState.profile.learningStyle,
      targetDate: '',
      primaryCareerId: sanitizeId(defaultState.profile.primaryCareerId, 'full-stack-developer'),
      secondaryCareerIds: [],
      bio: '',
      settings: normalizeSettings(defaultState.settings),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(userRef, initialDoc);
      userData = {
        ...initialDoc,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, userPath);
    }
  } else {
    // Sync email verification state or email if Firebase Auth token updated
    const storedEmail = typeof userData.email === 'string' ? userData.email : '';
    const storedVerified = Boolean(userData.emailVerified);
    const authEmail = sanitizeString(user.email || storedEmail, 254);
    if (storedVerified !== Boolean(user.emailVerified) || (authEmail && storedEmail !== authEmail)) {
      try {
        await updateDoc(userRef, {
          emailVerified: Boolean(user.emailVerified),
          email: authEmail,
          updatedAt: serverTimestamp(),
        });
        userData.emailVerified = Boolean(user.emailVerified);
        userData.email = authEmail;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, userPath);
      }
    }
  }

  const slicesPath = `users/${user.uid}/workspaceData`;
  const existingSlices = new Set<WorkspaceSliceKey>();
  const sliceDataMap: Partial<Record<WorkspaceSliceKey, Record<string, unknown>>> = {};

  try {
    const q = query(
      collection(db, 'users', user.uid, 'workspaceData'),
      where('ownerId', '==', user.uid),
      limit(30)
    );
    const querySnap = await getDocs(q);
    querySnap.forEach((docSnap) => {
      const key = docSnap.id as WorkspaceSliceKey;
      if (ALL_SLICE_KEYS.includes(key)) {
        existingSlices.add(key);
        const raw = docSnap.data();
        if (raw && typeof raw.data === 'object' && raw.data !== null) {
          sliceDataMap[key] = raw.data as Record<string, unknown>;
        }
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, slicesPath);
  }

  const createdAt = toIsoDate(userData.createdAt);
  const profile: UserProfile = {
    fullName: sanitizeString(userData.fullName as string, 120),
    email: sanitizeString(userData.email as string, 254),
    photoURL: sanitizePhotoUrl(userData.photoURL as string),
    createdAt,
    educationLevel: sanitizeString(userData.educationLevel as string, 120) || 'Undergraduate',
    degree: sanitizeString(userData.degree as string, 160),
    graduationYear: sanitizeString(userData.graduationYear as string, 16) || '2026',
    status: (userData.status as UserProfile['status']) || 'student',
    experienceLevel: (userData.experienceLevel as UserProfile['experienceLevel']) || 'none',
    weeklyHours: Math.max(1, Math.min(60, Number(userData.weeklyHours) || 8)),
    learningStyle: (userData.learningStyle as UserProfile['learningStyle']) || 'hands-on',
    targetDate: sanitizeString(userData.targetDate as string, 32),
    primaryCareerId: sanitizeId(userData.primaryCareerId as string, 'full-stack-developer'),
    primaryDomainId:
      typeof sliceDataMap.careerSelection?.primaryDomainId === 'string'
        ? sanitizeString(sliceDataMap.careerSelection.primaryDomainId as string, 128) || undefined
        : undefined,
    primarySpecialisationId:
      typeof sliceDataMap.careerSelection?.primarySpecialisationId === 'string'
        ? sanitizeString(sliceDataMap.careerSelection.primarySpecialisationId as string, 128) || undefined
        : undefined,
    selectedTechnologies: Array.isArray(sliceDataMap.careerSelection?.selectedTechnologies)
      ? (sliceDataMap.careerSelection!.selectedTechnologies as string[]).slice(0, 30)
      : undefined,
    targetExperienceTier:
      typeof sliceDataMap.careerSelection?.targetExperienceTier === 'string' &&
      ['beginner', 'student', 'fresher', 'intermediate', 'advanced'].includes(
        sliceDataMap.careerSelection.targetExperienceTier as string
      )
        ? (sliceDataMap.careerSelection.targetExperienceTier as UserProfile['targetExperienceTier'])
        : undefined,
    careerSelectedAt:
      typeof sliceDataMap.careerSelection?.careerSelectedAt === 'string'
        ? sanitizeString(sliceDataMap.careerSelection.careerSelectedAt as string, 64) || undefined
        : undefined,
    recentCareerIds: Array.isArray(sliceDataMap.careerSelection?.recentCareerIds)
      ? (sliceDataMap.careerSelection!.recentCareerIds as string[]).slice(0, 12)
      : [],
    alternativeGoals: Array.isArray(sliceDataMap.careerSelection?.alternativeGoals)
      ? (sliceDataMap.careerSelection!.alternativeGoals as UserProfile['alternativeGoals'])!.slice(0, 12)
      : [],
    secondaryCareerIds: Array.isArray(userData.secondaryCareerIds)
      ? (userData.secondaryCareerIds as string[]).slice(0, 3)
      : [],
    bio: sanitizeString(userData.bio as string, 1000),
    resumeFileName: userData.resumeFileName ? sanitizeString(userData.resumeFileName as string, 200) : undefined,
    resumeParsedAt: userData.resumeParsedAt ? sanitizeString(userData.resumeParsedAt as string, 64) : undefined,
    onboardingCompleted: Boolean(userData.onboardingCompleted),
    skills: Array.isArray(sliceDataMap.skills?.items)
      ? (sliceDataMap.skills!.items as UserSkill[])
      : [],
    projects: Array.isArray(sliceDataMap.projects?.items)
      ? (sliceDataMap.projects!.items as UserProjectItem[])
      : [],
    certifications: Array.isArray(sliceDataMap.certifications?.items)
      ? (sliceDataMap.certifications!.items as UserCertification[])
      : [],
    evidence: Array.isArray(sliceDataMap.evidence?.items)
      ? (sliceDataMap.evidence!.items as SkillEvidenceItem[])
      : [],
  };

  const state: AppState = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    profile,
    customCareers: Array.isArray(sliceDataMap.customCareers?.items)
      ? (sliceDataMap.customCareers!.items as CareerProfile[])
      : [],
    roadmap: (sliceDataMap.roadmap?.value as Roadmap | null | undefined) ?? null,
    bookmarkedResourceIds: Array.isArray(sliceDataMap.resources?.bookmarkedIds)
      ? (sliceDataMap.resources!.bookmarkedIds as string[])
      : [],
    aiSuggestedResources: Array.isArray(sliceDataMap.resources?.aiSuggested)
      ? (sliceDataMap.resources!.aiSuggested as LearningResource[])
      : [],
    assessmentHistory: Array.isArray(sliceDataMap.assessments?.items)
      ? (sliceDataMap.assessments!.items as AssessmentAttempt[])
      : [],
    interviewHistory: Array.isArray(sliceDataMap.interviews?.items)
      ? (sliceDataMap.interviews!.items as InterviewSession[])
      : [],
    jobAnalyses: Array.isArray(sliceDataMap.jobAnalyses?.items)
      ? (sliceDataMap.jobAnalyses!.items as JobDescriptionAnalysis[])
      : [],
    skillTwinEvents: Array.isArray(sliceDataMap.twinEvents?.items)
      ? (sliceDataMap.twinEvents!.items as SkillTwinEvent[])
      : [],
    readinessHistory: Array.isArray(sliceDataMap.readinessHistory?.items)
      ? (sliceDataMap.readinessHistory!.items as ReadinessHistoryPoint[])
      : [],
    activityLog: Array.isArray(sliceDataMap.activityLog?.items)
      ? (sliceDataMap.activityLog!.items as ActivityLogEntry[])
      : [],
    gapExplanations:
      sliceDataMap.gapExplanations?.map && typeof sliceDataMap.gapExplanations.map === 'object'
        ? (sliceDataMap.gapExplanations.map as Record<string, GapExplanationCache>)
        : {},
    settings: normalizeSettings(userData.settings as Partial<AppSettings>),
    coachMessages: Array.isArray(sliceDataMap.coach?.messages)
      ? (sliceDataMap.coach!.messages as CoachMessage[])
      : [],
    lastUpdated: toIsoDate(userData.updatedAt),
  };

  return { state, existingSlices, createdAt };
}

export async function saveUserProfileDoc(
  uid: string,
  profile: UserProfile
): Promise<void> {
  const path = `users/${uid}`;
  const payload: Record<string, unknown> = {
    fullName: sanitizeString(profile.fullName, 120),
    photoURL: sanitizePhotoUrl(profile.photoURL),
    onboardingCompleted: Boolean(profile.onboardingCompleted),
    educationLevel: sanitizeString(profile.educationLevel, 120),
    degree: sanitizeString(profile.degree, 160),
    graduationYear: sanitizeString(profile.graduationYear, 16),
    status: profile.status,
    experienceLevel: profile.experienceLevel,
    weeklyHours: Math.max(1, Math.min(60, Number(profile.weeklyHours) || 8)),
    learningStyle: profile.learningStyle,
    targetDate: sanitizeString(profile.targetDate, 32),
    primaryCareerId: sanitizeId(profile.primaryCareerId, 'full-stack-developer'),
    secondaryCareerIds: (profile.secondaryCareerIds || []).slice(0, 3).map((id) => sanitizeId(id, 'full-stack-developer')),
    bio: sanitizeString(profile.bio, 1000),
    updatedAt: serverTimestamp(),
  };
  if (profile.resumeFileName) {
    payload.resumeFileName = sanitizeString(profile.resumeFileName, 200);
  }
  if (profile.resumeParsedAt) {
    payload.resumeParsedAt = sanitizeString(profile.resumeParsedAt, 64);
  }

  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveUserSettingsDoc(
  uid: string,
  settings: AppSettings
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      settings: normalizeSettings(settings),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveWorkspaceSlice(
  uid: string,
  sliceKey: WorkspaceSliceKey,
  data: Record<string, unknown>,
  exists: boolean
): Promise<void> {
  const path = `users/${uid}/workspaceData/${sliceKey}`;
  const ref = doc(db, 'users', uid, 'workspaceData', sliceKey);
  const cleanData = stripUndefined(data);

  try {
    if (exists) {
      await updateDoc(ref, {
        schemaVersion: CURRENT_SCHEMA_VERSION,
        data: cleanData,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        sliceKey,
        schemaVersion: CURRENT_SCHEMA_VERSION,
        data: cleanData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export function extractWorkspaceSlices(state: AppState): Record<WorkspaceSliceKey, Record<string, unknown>> {
  return {
    skills: { items: state.profile.skills.slice(0, 150) },
    projects: { items: state.profile.projects.slice(0, 80) },
    certifications: { items: state.profile.certifications.slice(0, 80) },
    evidence: { items: state.profile.evidence.slice(0, 150) },
    roadmap: { value: state.roadmap },
    customCareers: { items: state.customCareers.slice(0, 25) },
    assessments: { items: state.assessmentHistory.slice(0, 50) },
    interviews: { items: state.interviewHistory.slice(0, 30) },
    jobAnalyses: { items: state.jobAnalyses.slice(0, 30) },
    twinEvents: { items: state.skillTwinEvents.slice(0, 150) },
    readinessHistory: { items: state.readinessHistory.slice(-90) },
    activityLog: { items: state.activityLog.slice(0, 200) },
    gapExplanations: { map: state.gapExplanations },
    coach: { messages: state.coachMessages.slice(-40) },
    resources: {
      bookmarkedIds: state.bookmarkedResourceIds.slice(0, 120),
      aiSuggested: state.aiSuggestedResources.slice(0, 30),
    },
    careerSelection: {
      primaryDomainId: state.profile.primaryDomainId || '',
      primarySpecialisationId: state.profile.primarySpecialisationId || '',
      selectedTechnologies: (state.profile.selectedTechnologies || []).slice(0, 30),
      targetExperienceTier: state.profile.targetExperienceTier || '',
      careerSelectedAt: state.profile.careerSelectedAt || '',
      recentCareerIds: (state.profile.recentCareerIds || []).slice(0, 12),
      alternativeGoals: (state.profile.alternativeGoals || []).slice(0, 12),
    },
  };
}

export async function deleteAllUserData(uid: string): Promise<void> {
  const listPath = `users/${uid}/workspaceData`;
  try {
    const q = query(
      collection(db, 'users', uid, 'workspaceData'),
      where('ownerId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    await Promise.all(
      snap.docs.map((d) =>
        deleteDoc(doc(db, 'users', uid, 'workspaceData', d.id)).catch((err) => {
          handleFirestoreError(err, OperationType.DELETE, `${listPath}/${d.id}`);
        })
      )
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, listPath);
  }

  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
  }
}

export function mapAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in or resetting your password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 8 characters with uppercase, lowercase, number, and symbol.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes before trying again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Popup blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not enabled yet in Firebase Console. Ask the project owner to enable Authentication → Sign-in method → Email/Password.';
    case 'auth/expired-action-code':
      return 'This verification or reset link has expired. Please request a new one.';
    case 'auth/invalid-action-code':
      return 'This link is invalid or has already been used. Please request a new one.';
    case 'auth/requires-recent-login':
      return 'For security, please sign out and sign back in before completing this sensitive change.';
    case 'auth/network-request-failed':
      return 'Network error while contacting authentication servers. Please check your connection.';
    default:
      return 'Authentication could not be completed right now. Please try again.';
  }
}
