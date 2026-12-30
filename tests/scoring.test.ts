import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateJobMatch,
  calculateReadiness,
  compareCareers,
  computeActivityStreak,
  normalizeSkillName,
} from '../src/services/scoring/engine.ts';
import { CURATED_CAREERS } from '../src/data/careerProfiles.ts';
import { CAREER_DOMAINS } from '../src/data/careerDomains.ts';
import {
  ENRICHED_CURATED_CAREERS,
  resolveCareerProfile,
  searchCareers,
} from '../src/data/careerTaxonomy.ts';
import { createEmptyProfile } from '../src/services/storage/store.ts';
import { safeExternalUrl } from '../src/utils/cn.ts';
import {
  customCareerRequestSchema,
  jobExtractRequestSchema,
  resumeExtractRequestSchema,
} from '../server/schemas.ts';
import type { CareerExperienceTier, CareerProfile, UserProfile } from '../src/types/career.ts';

test('normalizeSkillName maps common aliases canonically', () => {
  assert.equal(normalizeSkillName('JS'), 'JavaScript');
  assert.equal(normalizeSkillName('react.js'), 'React');
  assert.equal(normalizeSkillName('Postgres'), 'SQL & PostgreSQL');
  assert.equal(normalizeSkillName('node'), 'Node.js & Express');
  assert.equal(normalizeSkillName('Rust'), 'Rust');
});

test('empty profile gets 0 readiness score without NaN', () => {
  const profile = createEmptyProfile();
  const career = CURATED_CAREERS[0];
  const res = calculateReadiness(profile, career, []);
  assert.equal(res.score, 0);
  assert.equal(res.confidenceScore, 0);
  assert.equal(Number.isNaN(res.score), false);
  assert.equal(res.missingCriticalSkills.length > 0, true);
});

test('readiness calculation is deterministic and bounded 0-100', () => {
  const career: CareerProfile = {
    id: 'test-career',
    title: 'Test Role',
    domain: 'Test',
    summary: 'Test',
    sourceLabel: 'Test',
    requirements: [
      { skill: 'JavaScript', canonicalName: 'JavaScript', category: 'core', requiredLevel: 4, weight: 4, isCore: true, rationale: 'Core' },
      { skill: 'SQL & PostgreSQL', canonicalName: 'SQL & PostgreSQL', category: 'data', requiredLevel: 2, weight: 2, isCore: false, rationale: 'Data' },
      { skill: 'ZeroReq', canonicalName: 'ZeroReq', category: 'soft', requiredLevel: 0, weight: 1, isCore: false, rationale: 'Edge' },
    ],
    responsibilities: [],
    beginnerToAdvancedPath: [],
    suggestedProjects: [],
    interviewTopics: [],
    entryExpectations: '',
    intermediateExpectations: '',
  };

  const profile: UserProfile = {
    ...createEmptyProfile(),
    skills: [
      { id: '1', name: 'js', canonicalName: 'JavaScript', level: 2, evidenceSource: 'self_reported', confidence: 'low', lastUpdated: '' },
      { id: '2', name: 'postgres', canonicalName: 'SQL & PostgreSQL', level: 5, evidenceSource: 'project', confidence: 'medium', lastUpdated: '' },
    ],
  };

  // JS: 4 * (2/4) = 2; SQL: 2 * min(5/2,1) = 2; ZeroReq: 1 * 1 = 1; Total = 5/7 = 71.42 -> 71
  const r1 = calculateReadiness(profile, career, []);
  const r2 = calculateReadiness(profile, career, []);
  assert.equal(r1.score, 71);
  assert.equal(r2.score, 71);
  assert.ok(r1.confidenceScore > 0 && r1.confidenceScore < 100);
});

test('compareCareers identifies shared and unique skills cleanly', () => {
  const profile = createEmptyProfile();
  const fs = CURATED_CAREERS.find((c) => c.id === 'full-stack-developer')!;
  const fe = CURATED_CAREERS.find((c) => c.id === 'frontend-developer')!;
  const cmp = compareCareers(profile, [fs, fe], []);
  assert.equal(cmp.items.length, 2);
  assert.ok(cmp.sharedSkills.includes('JavaScript'));
  assert.ok(cmp.sharedSkills.includes('React'));
  assert.ok(cmp.items[0].uniqueRequiredSkills.includes('SQL & PostgreSQL'));
});

test('calculateJobMatch weights required 3x over preferred 1x', () => {
  const profile: UserProfile = {
    ...createEmptyProfile(),
    skills: [
      { id: '1', name: 'React', canonicalName: 'React', level: 4, evidenceSource: 'project', confidence: 'high', lastUpdated: '' },
    ],
  };
  const match = calculateJobMatch(
    profile,
    [{ id: 'a', name: 'React.js', canonicalName: 'React', expectedLevel: 4, confidence: 'high', importance: 'required' }],
    [{ id: 'b', name: 'Docker', canonicalName: 'Docker & Containers', expectedLevel: 3, confidence: 'medium', importance: 'preferred' }]
  );
  // 3 earned / 4 total = 75%
  assert.equal(match.matchScore, 75);
  assert.equal(match.matchedSkills.length, 1);
  assert.equal(match.missingSkills.length, 1);
});

test('computeActivityStreak counts consecutive days accurately', () => {
  const today = new Date();
  const d = (offset: number) => {
    const x = new Date(today);
    x.setDate(today.getDate() - offset);
    return x.toISOString().slice(0, 10);
  };
  assert.equal(computeActivityStreak([d(0), d(1), d(2)]), 3);
  assert.equal(computeActivityStreak([d(1), d(2)]), 2);
  assert.equal(computeActivityStreak([d(0), d(2)]), 1);
  assert.equal(computeActivityStreak([]), 0);
});

test('normalizeSkillName covers modern cloud, AI, cyber, QA, Web3, and robotics aliases', () => {
  assert.equal(normalizeSkillName('k8s'), 'Kubernetes & Orchestration');
  assert.equal(normalizeSkillName('AWS'), 'AWS Core Services');
  assert.equal(normalizeSkillName('llm'), 'LLM & Prompt Engineering');
  assert.equal(normalizeSkillName('rag'), 'RAG & Vector Search');
  assert.equal(normalizeSkillName('SIEM'), 'Threat Monitoring & SIEM');
  assert.equal(normalizeSkillName('QA'), 'Testing Fundamentals');
  assert.equal(normalizeSkillName('Solidity'), 'Solidity / Smart Contracts');
  assert.equal(normalizeSkillName('ROS 2'), 'ROS 2 & Simulation');
  assert.equal(normalizeSkillName('FHIR'), 'REST API Design');
});

test('ENRICHED_CURATED_CAREERS covers all 22 domains with zero duplicate career IDs', () => {
  assert.equal(CAREER_DOMAINS.length, 22);
  const ids = ENRICHED_CURATED_CAREERS.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length, 'Duplicate career IDs detected');
  for (const orig of CURATED_CAREERS) {
    assert.ok(ids.includes(orig.id), `Missing original career ID: ${orig.id}`);
  }
  const coveredDomains = new Set(ENRICHED_CURATED_CAREERS.map((c) => c.domainId));
  for (const d of CAREER_DOMAINS) {
    assert.ok(coveredDomains.has(d.id), `Domain has no curated role: ${d.id}`);
  }
});

test('resolveCareerProfile keeps baseline immutable and applies specialisation & tier bounds', () => {
  const base = ENRICHED_CURATED_CAREERS.find((c) => c.id === 'cloud-engineer')!;
  const untouched = resolveCareerProfile(base);
  assert.equal(untouched, base);

  const awsSpec = base.specialisations!.find((s) => s.id === 'cloud-aws')!;
  const beginner = resolveCareerProfile(base, awsSpec.id, ['Terraform'], 'beginner');
  const advanced = resolveCareerProfile(base, awsSpec.id, ['Terraform'], 'advanced');

  assert.equal(beginner.specialisationId, 'cloud-aws');
  assert.ok(beginner.requirements.every((r) => r.requiredLevel >= 1 && r.requiredLevel <= 5));
  assert.ok(advanced.requirements.every((r) => r.requiredLevel >= 1 && r.requiredLevel <= 5));
  assert.equal(base.specialisationId, undefined);
  assert.ok(beginner.requirements.some((r) => r.skill === 'AWS Core Services'));
});

test('searchCareers matches aliases, specialisations, and domain/tech filters', () => {
  assert.ok(searchCareers(ENRICHED_CURATED_CAREERS, { query: 'k8s' }).some((c) => c.id === 'devops-engineer'));
  assert.ok(searchCareers(ENRICHED_CURATED_CAREERS, { query: 'aws' }).some((c) => c.id === 'cloud-engineer'));
  assert.ok(searchCareers(ENRICHED_CURATED_CAREERS, { query: 'soc' }).some((c) => c.id === 'cybersecurity-analyst'));
  assert.ok(searchCareers(ENRICHED_CURATED_CAREERS, { query: 'llm' }).some((c) => c.id === 'ai-ml-engineer'));
  assert.ok(searchCareers(ENRICHED_CURATED_CAREERS, { query: 'fhir' }).some((c) => c.id === 'bioinformatics-healthtech-engineer'));
  assert.ok(searchCareers(ENRICHED_CURATED_CAREERS, { domainId: 'cybersecurity' }).length >= 3);
  assert.ok(searchCareers(ENRICHED_CURATED_CAREERS, { category: 'Emerging Tech' }).length >= 5);
});

test('safeExternalUrl allows only http/https and blocks dangerous schemes', () => {
  assert.equal(safeExternalUrl('https://developer.mozilla.org/en-US/'), 'https://developer.mozilla.org/en-US/');
  assert.equal(safeExternalUrl('http://example.com/docs'), 'http://example.com/docs');
  assert.equal(safeExternalUrl('javascript:alert(1)'), null);
  assert.equal(safeExternalUrl('JAVASCRIPT:void(0)'), null);
  assert.equal(safeExternalUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(safeExternalUrl('vbscript:msgbox(1)'), null);
  assert.equal(safeExternalUrl('not-a-valid-url'), null);
  assert.equal(safeExternalUrl(undefined), null);
});

test('evidence confidence never inflates deterministic numeric readiness score', () => {
  const career = ENRICHED_CURATED_CAREERS.find((c) => c.id === 'full-stack-developer')!;
  const baseSkills: UserProfile['skills'] = [
    { id: '1', name: 'JavaScript', canonicalName: 'JavaScript', level: 3, evidenceSource: 'self_reported', confidence: 'low', lastUpdated: '' },
    { id: '2', name: 'React', canonicalName: 'React', level: 2, evidenceSource: 'self_reported', confidence: 'low', lastUpdated: '' },
  ];
  const verifiedSkills: UserProfile['skills'] = baseSkills.map((s) => ({
    ...s,
    evidenceSource: 'assessment',
    confidence: 'high',
  }));
  const rSelf = calculateReadiness({ ...createEmptyProfile(), skills: baseSkills }, career, []);
  const rAssessed = calculateReadiness({ ...createEmptyProfile(), skills: verifiedSkills }, career, []);
  assert.equal(rSelf.score, rAssessed.score, 'Readiness numeric score must not change purely from confidence level');
  assert.ok(rAssessed.confidenceScore > rSelf.confidenceScore, 'Confidence score must increase with assessment evidence');
});

test('AWS DevOps vs AI/ML Engineer produce distinct skill requirements and scores', () => {
  const devops = ENRICHED_CURATED_CAREERS.find((c) => c.id === 'devops-engineer')!;
  const aiml = ENRICHED_CURATED_CAREERS.find((c) => c.id === 'ai-ml-engineer')!;
  const profile: UserProfile = {
    ...createEmptyProfile(),
    skills: [
      { id: '1', name: 'Kubernetes', canonicalName: 'Kubernetes & Orchestration', level: 4, evidenceSource: 'project', confidence: 'high', lastUpdated: '' },
      { id: '2', name: 'Docker', canonicalName: 'Docker & Containers', level: 4, evidenceSource: 'project', confidence: 'high', lastUpdated: '' },
      { id: '3', name: 'Terraform', canonicalName: 'Infrastructure as Code', level: 3, evidenceSource: 'project', confidence: 'medium', lastUpdated: '' },
    ],
  };
  const rDevops = calculateReadiness(profile, devops, []);
  const rAiml = calculateReadiness(profile, aiml, []);
  assert.ok(rDevops.score > rAiml.score, 'Infra-focused profile must score higher for DevOps than AI/ML');
  assert.notEqual(
    devops.requirements.map((r) => r.skill).sort().join(','),
    aiml.requirements.map((r) => r.skill).sort().join(',')
  );
});

test('calculateJobMatch handles empty, preferred-only, and required-only lists safely', () => {
  const profile: UserProfile = {
    ...createEmptyProfile(),
    skills: [
      { id: '1', name: 'Python', canonicalName: 'Python', level: 3, evidenceSource: 'self_reported', confidence: 'low', lastUpdated: '' },
    ],
  };
  const empty = calculateJobMatch(profile, [], []);
  assert.equal(empty.matchScore, 0);
  assert.equal(Number.isNaN(empty.matchScore), false);

  const prefOnly = calculateJobMatch(profile, [], [
    { id: 'p1', name: 'Python', canonicalName: 'Python', expectedLevel: 3, confidence: 'high', importance: 'preferred' },
  ]);
  assert.equal(prefOnly.matchScore, 100);

  const reqOnlyPartial = calculateJobMatch(profile, [
    { id: 'r1', name: 'Python', canonicalName: 'Python', expectedLevel: 5, confidence: 'high', importance: 'required' },
  ], []);
  assert.equal(reqOnlyPartial.matchScore, 60);
  assert.equal(reqOnlyPartial.partialMatches.length, 1);
});

test('resolveCareerProfile preserves valid proficiency bounds across all 5 experience tiers', () => {
  const tiers: CareerExperienceTier[] = ['beginner', 'student', 'fresher', 'intermediate', 'advanced'];
  const base = ENRICHED_CURATED_CAREERS.find((c) => c.id === 'full-stack-developer')!;
  for (const tier of tiers) {
    const resolved = resolveCareerProfile(base, undefined, [], tier);
    assert.ok(resolved.requirements.length > 0);
    for (const req of resolved.requirements) {
      assert.ok(req.requiredLevel >= 1 && req.requiredLevel <= 5, `Out-of-bounds level for tier ${tier}: ${req.requiredLevel}`);
    }
  }
});

test('server Zod request schemas reject invalid payloads and missing consent', () => {
  assert.equal(resumeExtractRequestSchema.safeParse({ text: 'A valid resume text over 20 characters', consent: false }).success, false);
  assert.equal(resumeExtractRequestSchema.safeParse({ text: 'Too short', consent: true }).success, false);
  assert.equal(jobExtractRequestSchema.safeParse({ jobDescription: 'Short JD' }).success, false);
  assert.equal(customCareerRequestSchema.safeParse({ roleTitle: '' }).success, false);
  assert.equal(customCareerRequestSchema.safeParse({ roleTitle: 'Platform Engineer', domain: 'Cloud', technologies: ['Terraform'] }).success, true);
});


