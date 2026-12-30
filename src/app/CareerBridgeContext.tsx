import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ENRICHED_CURATED_CAREERS, resolveCareerProfile } from '../data/careerTaxonomy';
import { calculateReadiness, normalizeSkillName } from '../services/scoring/engine';
import { clearAppState, createDefaultState } from '../services/storage/store';
import { fetchApiHealth } from '../services/api/aiClient';
import {
  deleteAllUserData,
  ensureUserAccountAndLoad,
  extractWorkspaceSlices,
  saveUserProfileDoc,
  saveUserSettingsDoc,
  saveWorkspaceSlice,
  type WorkspaceSliceKey,
} from '../services/firebase/userRepository';
import { useAuth } from './AuthContext';
import type {
  ActivityLogEntry,
  AlternativeCareerGoal,
  AppSettings,
  AppState,
  AssessmentAttempt,
  CareerExperienceTier,
  CareerProfile,
  CoachMessage,
  GapExplanationCache,
  InterviewSession,
  JobDescriptionAnalysis,
  LearningResource,
  ReadinessResult,
  Roadmap,
  SkillEvidenceItem,
  SkillProficiency,
  SkillTwinEvent,
  UserCertification,
  UserProfile,
  UserProjectItem,
  UserSkill,
} from '../types/career';
import { todayDateKey, uid } from '../utils/cn';

interface ToastMessage {
  id: string;
  title: string;
  type: 'success' | 'error' | 'info';
}

interface CareerBridgeContextValue {
  state: AppState;
  workspaceLoading: boolean;
  workspaceError: string | null;
  retryLoadWorkspace: () => void;
  allCareers: CareerProfile[];
  activeCareer: CareerProfile;
  readiness: ReadinessResult;
  aiHealth: { checked: boolean; aiConfigured: boolean; model: string };
  coachOpen: boolean;
  setCoachOpen: (open: boolean) => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  toast: (title: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  updateProfile: (patch: Partial<UserProfile>, logReason?: string) => void;
  upsertSkill: (
    name: string,
    level: SkillProficiency,
    evidenceSource?: UserSkill['evidenceSource'],
    sourceEvent?: SkillTwinEvent['source'],
    reason?: string
  ) => void;
  removeSkill: (skillId: string) => void;
  addProject: (project: Omit<UserProjectItem, 'id' | 'createdAt'>) => void;
  updateProject: (id: string, patch: Partial<UserProjectItem>) => void;
  removeProject: (id: string) => void;
  addCertification: (cert: Omit<UserCertification, 'id'>) => void;
  removeCertification: (id: string) => void;
  addEvidence: (item: Omit<SkillEvidenceItem, 'id'>) => void;
  removeEvidence: (id: string) => void;
  toggleEvidenceVisibility: (id: string) => void;
  setPrimaryCareer: (careerId: string) => void;
  selectCareerHierarchy: (selection: {
    careerId: string;
    domainId?: string;
    specialisationId?: string;
    selectedTechnologies?: string[];
    experienceTier?: CareerExperienceTier;
  }) => void;
  trackRecentCareer: (careerId: string) => void;
  saveAlternativeGoal: (goal: Omit<AlternativeCareerGoal, 'savedAt'>) => void;
  removeAlternativeGoal: (careerId: string) => void;
  toggleSecondaryCareer: (careerId: string) => void;
  addCustomCareer: (career: CareerProfile) => void;
  updateCustomCareer: (careerId: string, patch: Partial<CareerProfile>) => void;
  removeCustomCareer: (careerId: string) => void;
  setRoadmap: (roadmap: Roadmap | null) => void;
  toggleBookmarkResource: (resourceId: string) => void;
  addSuggestedResources: (resources: LearningResource[]) => void;
  saveAssessmentAttempt: (attempt: AssessmentAttempt, updateSkillConfidence?: boolean) => void;
  saveInterviewSession: (session: InterviewSession) => void;
  saveJobAnalysis: (analysis: JobDescriptionAnalysis) => void;
  removeJobAnalysis: (id: string) => void;
  cacheGapExplanation: (explanation: GapExplanationCache) => void;
  recordReadinessSnapshot: (careerId?: string) => void;
  logActivity: (type: ActivityLogEntry['type'], label: string, minutesLogged?: number) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  appendCoachMessages: (messages: CoachMessage[]) => void;
  clearCoachMessages: () => void;
  resetAllData: () => Promise<void>;
}

const CareerBridgeContext = createContext<CareerBridgeContextValue | null>(null);

function deriveConfidence(source: UserSkill['evidenceSource']): UserSkill['confidence'] {
  switch (source) {
    case 'multiple':
      return 'high';
    case 'assessment':
      return 'high';
    case 'project':
      return 'medium';
    case 'certification':
      return 'medium';
    default:
      return 'low';
  }
}

function serializeProfileFields(p: UserProfile): string {
  return JSON.stringify({
    fullName: p.fullName,
    photoURL: p.photoURL || '',
    onboardingCompleted: p.onboardingCompleted,
    educationLevel: p.educationLevel,
    degree: p.degree,
    graduationYear: p.graduationYear,
    status: p.status,
    experienceLevel: p.experienceLevel,
    weeklyHours: p.weeklyHours,
    learningStyle: p.learningStyle,
    targetDate: p.targetDate,
    primaryCareerId: p.primaryCareerId,
    secondaryCareerIds: p.secondaryCareerIds,
    bio: p.bio || '',
    resumeFileName: p.resumeFileName || '',
    resumeParsedAt: p.resumeParsedAt || '',
  });
}

export const CareerBridgeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady, authVersion } = useAuth();
  const [state, setState] = useState<AppState>(() => createDefaultState());
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [loadNonce, setLoadNonce] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [coachOpen, setCoachOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [aiHealth, setAiHealth] = useState({ checked: false, aiConfigured: true, model: 'gemini-helium' });

  const loadedUidRef = useRef<string | null>(null);
  const existingSlicesRef = useRef<Set<WorkspaceSliceKey>>(new Set());
  const lastProfileHashRef = useRef<string>('');
  const lastSettingsHashRef = useRef<string>('');
  const lastSliceHashesRef = useRef<Partial<Record<WorkspaceSliceKey, string>>>({});
  const saveTimerRef = useRef<number | null>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((title: string, type: ToastMessage['type'] = 'success') => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, title, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const retryLoadWorkspace = useCallback(() => {
    loadedUidRef.current = null;
    setLoadNonce((n) => n + 1);
  }, []);

  // Load strictly owner-isolated workspace from Firestore when auth user changes
  useEffect(() => {
    if (!authReady) return;

    if (!user) {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      loadedUidRef.current = null;
      existingSlicesRef.current = new Set();
      lastProfileHashRef.current = '';
      lastSettingsHashRef.current = '';
      lastSliceHashesRef.current = {};
      setWorkspaceError(null);
      setWorkspaceLoading(false);
      setState(createDefaultState());
      clearAppState();
      return;
    }

    if (loadedUidRef.current === user.uid && loadNonce === 0) {
      return;
    }

    let cancelled = false;
    setWorkspaceLoading(true);
    setWorkspaceError(null);

    ensureUserAccountAndLoad(user, user.displayName || undefined)
      .then(({ state: loadedState, existingSlices }) => {
        if (cancelled) return;
        loadedUidRef.current = user.uid;
        existingSlicesRef.current = existingSlices;
        lastProfileHashRef.current = serializeProfileFields(loadedState.profile);
        lastSettingsHashRef.current = JSON.stringify(loadedState.settings);

        const slices = extractWorkspaceSlices(loadedState);
        const hashes: Partial<Record<WorkspaceSliceKey, string>> = {};
        (Object.keys(slices) as WorkspaceSliceKey[]).forEach((k) => {
          hashes[k] = JSON.stringify(slices[k]);
        });
        lastSliceHashesRef.current = hashes;

        setState(loadedState);
        setWorkspaceLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setWorkspaceLoading(false);
        setWorkspaceError('Unable to load your CareerBridge cloud profile. Check your connection and retry.');
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user, authVersion, loadNonce]);

  // Debounced targeted Firestore sync (only writes changed slices/docs; >= 1.2s debounce)
  useEffect(() => {
    if (!authReady || !user || workspaceLoading || loadedUidRef.current !== user.uid) {
      return;
    }

    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }

    const activeUid = user.uid;
    saveTimerRef.current = window.setTimeout(() => {
      const nextProfileHash = serializeProfileFields(state.profile);
      if (nextProfileHash !== lastProfileHashRef.current) {
        lastProfileHashRef.current = nextProfileHash;
        void saveUserProfileDoc(activeUid, state.profile).catch(() => {
          toast('Could not sync profile changes to the cloud.', 'error');
        });
      }

      const nextSettingsHash = JSON.stringify(state.settings);
      if (nextSettingsHash !== lastSettingsHashRef.current) {
        lastSettingsHashRef.current = nextSettingsHash;
        void saveUserSettingsDoc(activeUid, state.settings).catch(() => {
          toast('Could not sync settings to the cloud.', 'error');
        });
      }

      const slices = extractWorkspaceSlices(state);
      (Object.keys(slices) as WorkspaceSliceKey[]).forEach((key) => {
        const serialized = JSON.stringify(slices[key]);
        if (serialized !== lastSliceHashesRef.current[key]) {
          lastSliceHashesRef.current[key] = serialized;
          const exists = existingSlicesRef.current.has(key);
          void saveWorkspaceSlice(activeUid, key, slices[key], exists)
            .then(() => {
              existingSlicesRef.current.add(key);
            })
            .catch(() => {
              toast(`Could not sync ${key} updates to the cloud.`, 'error');
            });
        }
      });
    }, 1200);

    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [authReady, user, workspaceLoading, state, toast]);

  // Apply user reduced-motion preference class on root
  useEffect(() => {
    if (state.settings.reduceMotion) {
      document.documentElement.classList.add('reduce-motion');
    } else {
      document.documentElement.classList.remove('reduce-motion');
    }
  }, [state.settings.reduceMotion]);

  // Check backend AI availability once on mount
  useEffect(() => {
    let active = true;
    fetchApiHealth()
      .then((res) => {
        if (active) setAiHealth({ checked: true, aiConfigured: res.aiConfigured, model: res.model });
      })
      .catch(() => {
        if (active) setAiHealth({ checked: true, aiConfigured: false, model: 'unavailable' });
      });
    return () => {
      active = false;
    };
  }, []);

  // Global keyboard shortcut Cmd/Ctrl + K for command palette
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const allCareers = useMemo(
    () => [...ENRICHED_CURATED_CAREERS, ...state.customCareers],
    [state.customCareers]
  );

  const activeCareer = useMemo(() => {
    const base =
      allCareers.find((c) => c.id === state.profile.primaryCareerId) ||
      ENRICHED_CURATED_CAREERS[0];
    return resolveCareerProfile(
      base,
      state.profile.primarySpecialisationId,
      state.profile.selectedTechnologies,
      state.profile.targetExperienceTier
    );
  }, [
    allCareers,
    state.profile.primaryCareerId,
    state.profile.primarySpecialisationId,
    state.profile.selectedTechnologies,
    state.profile.targetExperienceTier,
  ]);

  const readiness = useMemo(
    () => calculateReadiness(state.profile, activeCareer, state.assessmentHistory),
    [state.profile, activeCareer, state.assessmentHistory]
  );

  const logActivity = useCallback((type: ActivityLogEntry['type'], label: string, minutesLogged?: number) => {
    setState((prev) => ({
      ...prev,
      activityLog: [
        { id: uid('act'), date: todayDateKey(), type, label, minutesLogged, timestamp: new Date().toISOString() },
        ...prev.activityLog,
      ].slice(0, 200),
    }));
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>, logReason?: string) => {
    setState((prev) => {
      const nextProfile = { ...prev.profile, ...patch };
      const events = logReason
        ? [
            {
              id: uid('twin'),
              skill: 'Profile',
              changeSummary: logReason,
              reason: 'Updated by user',
              source: 'profile' as const,
              timestamp: new Date().toISOString(),
            },
            ...prev.skillTwinEvents,
          ].slice(0, 150)
        : prev.skillTwinEvents;

      const activityLog = logReason
        ? [
            {
              id: uid('act'),
              date: todayDateKey(),
              type: 'profile_updated' as const,
              label: logReason,
              timestamp: new Date().toISOString(),
            },
            ...prev.activityLog,
          ].slice(0, 200)
        : prev.activityLog;

      return { ...prev, profile: nextProfile, skillTwinEvents: events, activityLog };
    });
  }, []);

  const upsertSkill = useCallback(
    (
      name: string,
      level: SkillProficiency,
      evidenceSource: UserSkill['evidenceSource'] = 'self_reported',
      sourceEvent: SkillTwinEvent['source'] = 'profile',
      reason?: string
    ) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const canonicalName = normalizeSkillName(trimmed);
      const now = new Date().toISOString();

      setState((prev) => {
        const idx = prev.profile.skills.findIndex(
          (s) => s.canonicalName.toLowerCase() === canonicalName.toLowerCase()
        );
        let nextSkills: UserSkill[];
        let prevLevel: number | undefined;
        let finalSource = evidenceSource;

        if (idx >= 0) {
          const existing = prev.profile.skills[idx];
          prevLevel = existing.level;
          if (existing.evidenceSource !== evidenceSource && existing.evidenceSource !== 'self_reported' && evidenceSource !== 'self_reported') {
            finalSource = 'multiple';
          } else if (evidenceSource === 'self_reported' && existing.evidenceSource !== 'self_reported') {
            finalSource = existing.evidenceSource;
          }
          nextSkills = prev.profile.skills.map((s, i) =>
            i === idx
              ? {
                  ...s,
                  level,
                  evidenceSource: finalSource,
                  confidence: deriveConfidence(finalSource),
                  lastUpdated: now,
                }
              : s
          );
        } else {
          nextSkills = [
            ...prev.profile.skills,
            {
              id: uid('sk'),
              name: trimmed,
              canonicalName,
              level,
              evidenceSource: finalSource,
              confidence: deriveConfidence(finalSource),
              lastUpdated: now,
            },
          ];
        }

        const twinEvent: SkillTwinEvent = {
          id: uid('twin'),
          skill: canonicalName,
          changeSummary:
            prevLevel === undefined
              ? `Added at level ${level}/5 (${finalSource.replace('_', ' ')})`
              : `Updated from ${prevLevel}/5 to ${level}/5`,
          reason: reason || `Updated via ${sourceEvent}`,
          previousLevel: prevLevel,
          newLevel: level,
          source: sourceEvent,
          timestamp: now,
        };

        return {
          ...prev,
          profile: { ...prev.profile, skills: nextSkills },
          skillTwinEvents: [twinEvent, ...prev.skillTwinEvents].slice(0, 150),
        };
      });
    },
    []
  );

  const removeSkill = useCallback((skillId: string) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        skills: prev.profile.skills.filter((s) => s.id !== skillId),
      },
    }));
  }, []);

  const addProject = useCallback((project: Omit<UserProjectItem, 'id' | 'createdAt'>) => {
    const newProj: UserProjectItem = {
      ...project,
      id: uid('proj'),
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, projects: [newProj, ...prev.profile.projects] },
      activityLog: [
        {
          id: uid('act'),
          date: todayDateKey(),
          type: (project.status === 'completed' ? 'project_completed' : 'evidence_added') as ActivityLogEntry['type'],
          label: `${project.status === 'completed' ? 'Completed' : 'Added'} project: ${project.title}`,
          timestamp: new Date().toISOString(),
        },
        ...prev.activityLog,
      ].slice(0, 200),
    }));
  }, []);

  const updateProject = useCallback((id: string, patch: Partial<UserProjectItem>) => {
    setState((prev) => {
      const target = prev.profile.projects.find((p) => p.id === id);
      const becameCompleted = target && target.status !== 'completed' && patch.status === 'completed';
      const now = new Date().toISOString();

      const nextProjects = prev.profile.projects.map((p) =>
        p.id === id ? { ...p, ...patch, completedAt: becameCompleted ? now : p.completedAt } : p
      );

      const nextActivity = becameCompleted
        ? [
            {
              id: uid('act'),
              date: todayDateKey(),
              type: 'project_completed' as const,
              label: `Completed project: ${target.title}`,
              timestamp: now,
            },
            ...prev.activityLog,
          ].slice(0, 200)
        : prev.activityLog;

      return { ...prev, profile: { ...prev.profile, projects: nextProjects }, activityLog: nextActivity };
    });
  }, []);

  const removeProject = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, projects: prev.profile.projects.filter((p) => p.id !== id) },
    }));
  }, []);

  const addCertification = useCallback((cert: Omit<UserCertification, 'id'>) => {
    const item: UserCertification = { ...cert, id: uid('cert') };
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, certifications: [item, ...prev.profile.certifications] },
      skillTwinEvents: [
        {
          id: uid('twin'),
          skill: cert.skills[0] || cert.title,
          changeSummary: `Recorded certification: ${cert.title} (${cert.issuer})`,
          reason: 'User-entered credential (not externally verified)',
          source: 'certification' as const,
          timestamp: new Date().toISOString(),
        },
        ...prev.skillTwinEvents,
      ].slice(0, 150),
    }));
  }, []);

  const removeCertification = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, certifications: prev.profile.certifications.filter((c) => c.id !== id) },
    }));
  }, []);

  const addEvidence = useCallback((item: Omit<SkillEvidenceItem, 'id'>) => {
    const newItem: SkillEvidenceItem = { ...item, id: uid('ev') };
    setState((prev) => {
      const canon = normalizeSkillName(item.skillName);
      const nextSkills = prev.profile.skills.map((s) => {
        if (s.canonicalName.toLowerCase() !== canon.toLowerCase()) return s;
        const mappedSource: UserSkill['evidenceSource'] =
          item.type === 'assessment'
            ? s.evidenceSource === 'project'
              ? 'multiple'
              : 'assessment'
            : item.type === 'project' || item.type === 'repository'
              ? s.evidenceSource === 'assessment'
                ? 'multiple'
                : 'project'
              : item.type === 'certification'
                ? s.evidenceSource === 'self_reported'
                  ? 'certification'
                  : s.evidenceSource
                : s.evidenceSource;
        return {
          ...s,
          evidenceSource: mappedSource,
          confidence: deriveConfidence(mappedSource),
          lastUpdated: new Date().toISOString(),
        };
      });

      return {
        ...prev,
        profile: {
          ...prev.profile,
          skills: nextSkills,
          evidence: [newItem, ...prev.profile.evidence],
        },
        activityLog: [
          {
            id: uid('act'),
            date: todayDateKey(),
            type: 'evidence_added' as const,
            label: `Added evidence for ${canon}: ${item.title}`,
            timestamp: new Date().toISOString(),
          },
          ...prev.activityLog,
        ].slice(0, 200),
      };
    });
  }, []);

  const removeEvidence = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, evidence: prev.profile.evidence.filter((e) => e.id !== id) },
    }));
  }, []);

  const toggleEvidenceVisibility = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        evidence: prev.profile.evidence.map((e) =>
          e.id === id ? { ...e, visibility: e.visibility === 'public' ? 'private' : 'public' } : e
        ),
      },
    }));
  }, []);

  const setPrimaryCareer = useCallback((careerId: string) => {
    setState((prev) => {
      const target = [...ENRICHED_CURATED_CAREERS, ...prev.customCareers].find((c) => c.id === careerId);
      const nextRecent = [careerId, ...(prev.profile.recentCareerIds || []).filter((id) => id !== careerId)].slice(0, 8);
      return {
        ...prev,
        profile: {
          ...prev.profile,
          primaryCareerId: careerId,
          primaryDomainId: target?.domainId ?? prev.profile.primaryDomainId,
          primarySpecialisationId: undefined,
          selectedTechnologies: undefined,
          careerSelectedAt: new Date().toISOString(),
          recentCareerIds: nextRecent,
        },
        skillTwinEvents: target
          ? [
              {
                id: uid('twin'),
                skill: 'Career Goal',
                changeSummary: `Switched primary career target to ${target.title}`,
                reason: 'Previous readiness history preserved',
                source: 'profile' as const,
                timestamp: new Date().toISOString(),
              },
              ...prev.skillTwinEvents,
            ].slice(0, 150)
          : prev.skillTwinEvents,
      };
    });
  }, []);

  const selectCareerHierarchy = useCallback(
    (selection: {
      careerId: string;
      domainId?: string;
      specialisationId?: string;
      selectedTechnologies?: string[];
      experienceTier?: CareerExperienceTier;
    }) => {
      setState((prev) => {
        const target = [...ENRICHED_CURATED_CAREERS, ...prev.customCareers].find(
          (c) => c.id === selection.careerId
        );
        const resolvedSpecName = target?.specialisations?.find(
          (s) => s.id === selection.specialisationId
        )?.name;
        const nextRecent = [
          selection.careerId,
          ...(prev.profile.recentCareerIds || []).filter((id) => id !== selection.careerId),
        ].slice(0, 8);
        const now = new Date().toISOString();

        return {
          ...prev,
          profile: {
            ...prev.profile,
            primaryCareerId: selection.careerId,
            primaryDomainId: selection.domainId ?? target?.domainId,
            primarySpecialisationId: selection.specialisationId,
            selectedTechnologies: selection.selectedTechnologies?.slice(0, 20),
            targetExperienceTier: selection.experienceTier ?? prev.profile.targetExperienceTier,
            careerSelectedAt: now,
            recentCareerIds: nextRecent,
          },
          skillTwinEvents: [
            {
              id: uid('twin'),
              skill: 'Career Goal',
              changeSummary: `Targeted ${target?.title || selection.careerId}${resolvedSpecName ? ` (${resolvedSpecName})` : ''}`,
              reason: selection.experienceTier
                ? `Experience tier: ${selection.experienceTier} · Previous history preserved`
                : 'Updated domain/specialisation target · Previous history preserved',
              source: 'profile' as const,
              timestamp: now,
            },
            ...prev.skillTwinEvents,
          ].slice(0, 150),
        };
      });
    },
    []
  );

  const trackRecentCareer = useCallback((careerId: string) => {
    setState((prev) => {
      const existing = prev.profile.recentCareerIds || [];
      if (existing[0] === careerId) return prev;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          recentCareerIds: [careerId, ...existing.filter((id) => id !== careerId)].slice(0, 8),
        },
      };
    });
  }, []);

  const saveAlternativeGoal = useCallback((goal: Omit<AlternativeCareerGoal, 'savedAt'>) => {
    setState((prev) => {
      const filtered = (prev.profile.alternativeGoals || []).filter((g) => g.careerId !== goal.careerId);
      return {
        ...prev,
        profile: {
          ...prev.profile,
          alternativeGoals: [{ ...goal, savedAt: new Date().toISOString() }, ...filtered].slice(0, 8),
        },
      };
    });
  }, []);

  const removeAlternativeGoal = useCallback((careerId: string) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        alternativeGoals: (prev.profile.alternativeGoals || []).filter((g) => g.careerId !== careerId),
      },
    }));
  }, []);

  const toggleSecondaryCareer = useCallback((careerId: string) => {
    setState((prev) => {
      const exists = prev.profile.secondaryCareerIds.includes(careerId);
      const next = exists
        ? prev.profile.secondaryCareerIds.filter((id) => id !== careerId)
        : [...prev.profile.secondaryCareerIds, careerId].slice(-2);
      return {
        ...prev,
        profile: { ...prev.profile, secondaryCareerIds: next },
      };
    });
  }, []);

  const addCustomCareer = useCallback((career: CareerProfile) => {
    setState((prev) => ({
      ...prev,
      customCareers: [career, ...prev.customCareers.filter((c) => c.id !== career.id)],
    }));
  }, []);

  const updateCustomCareer = useCallback((careerId: string, patch: Partial<CareerProfile>) => {
    setState((prev) => ({
      ...prev,
      customCareers: prev.customCareers.map((c) => (c.id === careerId ? { ...c, ...patch } : c)),
    }));
  }, []);

  const removeCustomCareer = useCallback((careerId: string) => {
    setState((prev) => {
      const isPrimary = prev.profile.primaryCareerId === careerId;
      return {
        ...prev,
        customCareers: prev.customCareers.filter((c) => c.id !== careerId),
        profile: {
          ...prev.profile,
          primaryCareerId: isPrimary ? ENRICHED_CURATED_CAREERS[0].id : prev.profile.primaryCareerId,
          primaryDomainId: isPrimary ? ENRICHED_CURATED_CAREERS[0].domainId : prev.profile.primaryDomainId,
          primarySpecialisationId: isPrimary ? undefined : prev.profile.primarySpecialisationId,
          secondaryCareerIds: prev.profile.secondaryCareerIds.filter((id) => id !== careerId),
          alternativeGoals: (prev.profile.alternativeGoals || []).filter((g) => g.careerId !== careerId),
          recentCareerIds: (prev.profile.recentCareerIds || []).filter((id) => id !== careerId),
        },
      };
    });
  }, []);

  const setRoadmap = useCallback((roadmap: Roadmap | null) => {
    setState((prev) => ({ ...prev, roadmap }));
  }, []);

  const toggleBookmarkResource = useCallback((resourceId: string) => {
    setState((prev) => {
      const exists = prev.bookmarkedResourceIds.includes(resourceId);
      return {
        ...prev,
        bookmarkedResourceIds: exists
          ? prev.bookmarkedResourceIds.filter((id) => id !== resourceId)
          : [...prev.bookmarkedResourceIds, resourceId],
      };
    });
  }, []);

  const addSuggestedResources = useCallback((resources: LearningResource[]) => {
    setState((prev) => ({
      ...prev,
      aiSuggestedResources: [...resources, ...prev.aiSuggestedResources].slice(0, 30),
    }));
  }, []);

  const saveAssessmentAttempt = useCallback((attempt: AssessmentAttempt, updateSkillConfidence = true) => {
    setState((prev) => {
      const now = new Date().toISOString();
      const canon = normalizeSkillName(attempt.skill);
      let nextSkills = prev.profile.skills;
      const nextEvidence = [
        {
          id: uid('ev'),
          skillName: attempt.skill,
          canonicalName: canon,
          type: 'assessment' as const,
          title: `${attempt.skill} Skill Assessment (Level ${attempt.level}/5)`,
          description: `Scored ${attempt.score}%. ${attempt.overallSummary}`,
          date: now,
          relatedId: attempt.id,
          verificationStatus: 'system_assessment' as const,
          confidenceContribution: attempt.score >= 70 ? 40 : 20,
          visibility: prev.settings.portfolioDefaultVisibility,
        },
        ...prev.profile.evidence,
      ];

      if (updateSkillConfidence) {
        const idx = prev.profile.skills.findIndex(
          (s) => s.canonicalName.toLowerCase() === canon.toLowerCase()
        );
        if (idx >= 0) {
          const existing = prev.profile.skills[idx];
          const src: UserSkill['evidenceSource'] =
            existing.evidenceSource === 'project' || existing.evidenceSource === 'multiple'
              ? 'multiple'
              : 'assessment';
          nextSkills = prev.profile.skills.map((s, i) =>
            i === idx ? { ...s, evidenceSource: src, confidence: deriveConfidence(src), lastUpdated: now } : s
          );
        } else {
          const inferred = Math.max(1, Math.min(attempt.level, attempt.score >= 70 ? attempt.level : Math.max(1, attempt.level - 1))) as SkillProficiency;
          nextSkills = [
            ...prev.profile.skills,
            {
              id: uid('sk'),
              name: attempt.skill,
              canonicalName: canon,
              level: inferred,
              evidenceSource: 'assessment',
              confidence: 'high',
              lastUpdated: now,
            },
          ];
        }
      }

      return {
        ...prev,
        assessmentHistory: [attempt, ...prev.assessmentHistory],
        profile: { ...prev.profile, skills: nextSkills, evidence: nextEvidence },
        skillTwinEvents: [
          {
            id: uid('twin'),
            skill: canon,
            changeSummary: `Assessment completed: ${attempt.score}% at Level ${attempt.level}/5`,
            reason: attempt.suggestedProficiencyDelta === 'ready_for_next' ? 'Strong assessment performance' : 'Assessment evidence logged',
            source: 'assessment' as const,
            timestamp: now,
          },
          ...prev.skillTwinEvents,
        ].slice(0, 150),
        activityLog: [
          {
            id: uid('act'),
            date: todayDateKey(),
            type: 'assessment' as const,
            label: `Completed ${attempt.skill} assessment (${attempt.score}%)`,
            timestamp: now,
          },
          ...prev.activityLog,
        ].slice(0, 200),
      };
    });
  }, []);

  const saveInterviewSession = useCallback((session: InterviewSession) => {
    setState((prev) => ({
      ...prev,
      interviewHistory: [session, ...prev.interviewHistory.filter((i) => i.id !== session.id)].slice(0, 30),
      activityLog: [
        {
          id: uid('act'),
          date: todayDateKey(),
          type: 'interview' as const,
          label: `Mock interview (${session.mode}) for ${session.roleTitle}`,
          timestamp: new Date().toISOString(),
        },
        ...prev.activityLog,
      ].slice(0, 200),
    }));
  }, []);

  const saveJobAnalysis = useCallback((analysis: JobDescriptionAnalysis) => {
    setState((prev) => ({
      ...prev,
      jobAnalyses: [analysis, ...prev.jobAnalyses.filter((j) => j.id !== analysis.id)].slice(0, 30),
      activityLog: [
        {
          id: uid('act'),
          date: todayDateKey(),
          type: 'jd_analyzed' as const,
          label: `Analyzed job description: ${analysis.jobTitle}`,
          timestamp: new Date().toISOString(),
        },
        ...prev.activityLog,
      ].slice(0, 200),
    }));
  }, []);

  const removeJobAnalysis = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      jobAnalyses: prev.jobAnalyses.filter((j) => j.id !== id),
    }));
  }, []);

  const cacheGapExplanation = useCallback((explanation: GapExplanationCache) => {
    setState((prev) => ({
      ...prev,
      gapExplanations: { ...prev.gapExplanations, [explanation.careerId]: explanation },
    }));
  }, []);

  const recordReadinessSnapshot = useCallback((careerId?: string) => {
    setState((prev) => {
      const careers = [...ENRICHED_CURATED_CAREERS, ...prev.customCareers];
      const base = careers.find((c) => c.id === (careerId || prev.profile.primaryCareerId)) || ENRICHED_CURATED_CAREERS[0];
      const target =
        base.id === prev.profile.primaryCareerId
          ? resolveCareerProfile(
              base,
              prev.profile.primarySpecialisationId,
              prev.profile.selectedTechnologies,
              prev.profile.targetExperienceTier
            )
          : base;
      const res = calculateReadiness(prev.profile, target, prev.assessmentHistory);
      const today = todayDateKey();
      const filtered = prev.readinessHistory.filter((p) => !(p.date === today && p.careerId === target.id));
      return {
        ...prev,
        readinessHistory: [
          ...filtered,
          {
            id: uid('rh'),
            date: today,
            careerId: target.id,
            careerTitle: target.specialisationName ? `${target.title} (${target.specialisationName})` : target.title,
            score: res.score,
            confidenceScore: res.confidenceScore,
          },
        ].slice(-90),
      };
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const appendCoachMessages = useCallback((messages: CoachMessage[]) => {
    setState((prev) => ({ ...prev, coachMessages: [...prev.coachMessages, ...messages].slice(-40) }));
  }, []);

  const clearCoachMessages = useCallback(() => {
    setState((prev) => ({ ...prev, coachMessages: [] }));
  }, []);

  const resetAllData = useCallback(async () => {
    if (user) {
      try {
        await deleteAllUserData(user.uid);
        const { state: fresh, existingSlices } = await ensureUserAccountAndLoad(user, user.displayName || undefined);
        existingSlicesRef.current = existingSlices;
        lastProfileHashRef.current = serializeProfileFields(fresh.profile);
        lastSettingsHashRef.current = JSON.stringify(fresh.settings);
        lastSliceHashesRef.current = {};
        setState(fresh);
        toast('All your CareerBridge workspace data has been reset.', 'info');
      } catch {
        toast('Unable to reset workspace data right now.', 'error');
      }
      return;
    }
    clearAppState();
    setState(createDefaultState());
    toast('All local CareerBridge data has been reset.', 'info');
  }, [user, toast]);

  const value: CareerBridgeContextValue = {
    state,
    workspaceLoading,
    workspaceError,
    retryLoadWorkspace,
    allCareers,
    activeCareer,
    readiness,
    aiHealth,
    coachOpen,
    setCoachOpen,
    commandOpen,
    setCommandOpen,
    toasts,
    toast,
    dismissToast,
    updateProfile,
    upsertSkill,
    removeSkill,
    addProject,
    updateProject,
    removeProject,
    addCertification,
    removeCertification,
    addEvidence,
    removeEvidence,
    toggleEvidenceVisibility,
    setPrimaryCareer,
    selectCareerHierarchy,
    trackRecentCareer,
    saveAlternativeGoal,
    removeAlternativeGoal,
    toggleSecondaryCareer,
    addCustomCareer,
    updateCustomCareer,
    removeCustomCareer,
    setRoadmap,
    toggleBookmarkResource,
    addSuggestedResources,
    saveAssessmentAttempt,
    saveInterviewSession,
    saveJobAnalysis,
    removeJobAnalysis,
    cacheGapExplanation,
    recordReadinessSnapshot,
    logActivity,
    updateSettings,
    appendCoachMessages,
    clearCoachMessages,
    resetAllData,
  };

  return <CareerBridgeContext.Provider value={value}>{children}</CareerBridgeContext.Provider>;
};

export function useCareerBridge(): CareerBridgeContextValue {
  const ctx = useContext(CareerBridgeContext);
  if (!ctx) throw new Error('useCareerBridge must be used within CareerBridgeProvider');
  return ctx;
}
