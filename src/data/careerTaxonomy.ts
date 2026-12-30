import { CURATED_CAREERS } from './careerProfiles';
import { CAREER_DOMAINS, getDomainById } from './careerDomains';
import type {
  CareerExperienceTier,
  CareerProfile,
  CareerSkillRequirement,
  CareerSpecialisation,
  SkillCategory,
  SkillProficiency,
} from '../types/career';
import { normalizeSkillName } from '../services/scoring/engine';

function sk(
  skill: string,
  category: SkillCategory,
  requiredLevel: SkillProficiency,
  weight: number,
  isCore: boolean,
  rationale: string,
  extra?: Partial<Pick<CareerSkillRequirement, 'prerequisites' | 'relatedTechnologies' | 'evidenceTypes' | 'estimatedHours'>>
): CareerSkillRequirement {
  return {
    skill,
    canonicalName: normalizeSkillName(skill),
    category,
    requiredLevel,
    weight,
    isCore,
    rationale,
    prerequisites: extra?.prerequisites,
    relatedTechnologies: extra?.relatedTechnologies,
    evidenceTypes: extra?.evidenceTypes ?? (isCore ? ['assessment', 'project'] : ['project']),
    estimatedHours: extra?.estimatedHours ?? requiredLevel * 10,
  };
}

function spec(
  id: string,
  name: string,
  summary: string,
  focusSkills: CareerSkillRequirement[],
  technologies: string[],
  recommendedCertifications?: string[],
  suggestedProjects?: string[]
): CareerSpecialisation {
  return { id, name, summary, focusSkills, technologies, recommendedCertifications, suggestedProjects };
}

interface ExistingOverlay {
  domainId: string;
  aliases: string[];
  popular?: boolean;
  technologies: string[];
  preferredSkills: string[];
  concepts: string[];
  recommendedCertifications: string[];
  learningResources: Array<{ title: string; provider: string; url?: string; searchPhrase?: string }>;
  specialisations: CareerSpecialisation[];
  relatedCareerIds: string[];
}

// Enrich the 12 existing curated careers in place so zero IDs or data are duplicated
const EXISTING_OVERLAYS: Record<string, ExistingOverlay> = {
  'full-stack-developer': {
    domainId: 'software-development',
    aliases: ['full stack', 'fullstack', 'web developer', 'mern', 'pern', 'react node'],
    popular: true,
    technologies: ['React', 'TypeScript', 'Next.js', 'Node.js', 'Express', 'PostgreSQL', 'Prisma', 'Tailwind CSS', 'Docker', 'Git'],
    preferredSkills: ['GraphQL', 'Redis', 'CI/CD', 'Playwright', 'Cloud Hosting'],
    concepts: ['Client-server contracts', 'State synchronization', 'Auth & RBAC', 'SQL indexing', 'Caching & pagination'],
    recommendedCertifications: ['Meta Full-Stack Engineer Certificate', 'AWS Certified Cloud Practitioner'],
    learningResources: [
      { title: 'MDN Web Docs', provider: 'Mozilla', url: 'https://developer.mozilla.org/' },
      { title: 'React Official Docs', provider: 'React Team', url: 'https://react.dev/' },
      { title: 'TypeScript Handbook', provider: 'Microsoft', url: 'https://www.typescriptlang.org/docs/' },
      { title: 'PostgreSQL Tutorial', provider: 'Search official docs', searchPhrase: 'PostgreSQL official tutorial indexing joins' },
    ],
    specialisations: [
      spec('fs-react-node', 'React & Node.js Engineer', 'Modern TypeScript SPA and Express/Fastify API architectures.', [
        sk('React', 'tools', 4, 5, true, 'Primary UI component framework.'),
        sk('Node.js & Express', 'architecture', 4, 5, true, 'REST middleware, auth, and async APIs.'),
      ], ['React', 'TypeScript', 'Node.js', 'Express', 'PostgreSQL', 'Tailwind CSS']),
      spec('fs-nextjs-saas', 'Next.js SaaS Engineer', 'Full-stack SSR/RSC apps with multi-tenant billing and auth.', [
        sk('Next.js & SSR', 'tools', 4, 5, true, 'Server rendering, routing, and edge APIs.'),
        sk('Authentication & Security', 'security', 3, 4, true, 'Multi-tenant session isolation and RBAC.'),
      ], ['Next.js', 'TypeScript', 'PostgreSQL', 'Prisma', 'Stripe', 'Vercel']),
      spec('fs-python-web', 'Python / Django Full-Stack', 'Data-rich web products backed by Django or FastAPI.', [
        sk('Python', 'core', 4, 5, true, 'Core backend language and ecosystem.'),
        sk('Django / FastAPI', 'architecture', 4, 4, true, 'ORM models, REST schemas, and migrations.'),
      ], ['Python', 'FastAPI', 'Django', 'React', 'PostgreSQL', 'Docker']),
    ],
    relatedCareerIds: ['frontend-developer', 'backend-developer', 'software-architect', 'cloud-engineer'],
  },
  'frontend-developer': {
    domainId: 'software-development',
    aliases: ['frontend', 'ui engineer', 'react developer', 'web ui'],
    popular: true,
    technologies: ['HTML5', 'CSS3', 'Tailwind CSS', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Vite', 'Vitest', 'Playwright'],
    preferredSkills: ['Design Tokens', 'Storybook', 'Motion Accessibility', 'GraphQL Client'],
    concepts: ['Core Web Vitals', 'WCAG AA contrast', 'Rendering lifecycles', 'Bundle splitting', 'Keyboard navigation'],
    recommendedCertifications: ['W3C Web Accessibility Specialist', 'Meta Front-End Developer Certificate'],
    learningResources: [
      { title: 'web.dev Learn', provider: 'Google', url: 'https://web.dev/learn' },
      { title: 'React Docs', provider: 'React Team', url: 'https://react.dev/' },
      { title: 'WCAG Quick Reference', provider: 'W3C', url: 'https://www.w3.org/WAI/WCAG21/quickref/' },
    ],
    specialisations: [
      spec('fe-react', 'React Developer', 'Interactive React SPA architecture, hooks, and server-state caching.', [
        sk('React', 'tools', 4, 5, true, 'Deep mastery of hooks, state, and rendering.'),
        sk('TypeScript', 'core', 4, 4, true, 'Strict prop, context, and API typing.'),
      ], ['React', 'TypeScript', 'TanStack Query', 'Tailwind CSS', 'Vite']),
      spec('fe-design-systems', 'Design Systems Engineer', 'Accessible component libraries, tokens, and visual QA tooling.', [
        sk('Accessibility (WCAG)', 'design', 4, 5, true, 'ARIA patterns, focus traps, and keyboard UX.'),
        sk('Design Systems', 'tools', 4, 4, true, 'Token pipelines, variants, and docs.'),
      ], ['TypeScript', 'React', 'Storybook', 'Radix UI', 'Figma', 'Playwright']),
      spec('fe-perf', 'Web Performance Engineer', 'Core Web Vitals tuning, rendering diagnostics, and edge delivery.', [
        sk('Web Performance', 'architecture', 4, 5, true, 'Profiling LCP, INP, CLS, and memory.'),
      ], ['Chrome DevTools', 'Lighthouse', 'Vite', 'CDN Caching', 'Next.js']),
    ],
    relatedCareerIds: ['full-stack-developer', 'ui-ux-designer', 'mobile-app-developer'],
  },
  'backend-developer': {
    domainId: 'software-development',
    aliases: ['backend', 'api developer', 'node developer', 'server engineer'],
    technologies: ['Node.js', 'Express', 'TypeScript', 'Python', 'Go', 'PostgreSQL', 'Redis', 'Docker', 'OpenAPI', 'Kafka'],
    preferredSkills: ['gRPC', 'GraphQL', 'Distributed Tracing', 'Kubernetes'],
    concepts: ['ACID transactions', 'Idempotency', 'Rate limiting', 'Zero-trust auth', 'Observability'],
    recommendedCertifications: ['AWS Certified Developer – Associate', 'HashiCorp Certified: Terraform Associate'],
    learningResources: [
      { title: 'Node.js Documentation', provider: 'OpenJS', url: 'https://nodejs.org/docs/latest/api/' },
      { title: 'OWASP Cheat Sheet Series', provider: 'OWASP', url: 'https://cheatsheetseries.owasp.org/' },
    ],
    specialisations: [
      spec('be-api', 'API & Microservices Engineer', 'High-reliability REST/gRPC APIs with contracts and auth.', [
        sk('REST API Design', 'architecture', 4, 5, true, 'Versioning, pagination, and error contracts.'),
        sk('Authentication & Security', 'security', 4, 5, true, 'JWT/OAuth validation, RBAC, and throttling.'),
      ], ['Node.js', 'Go', 'OpenAPI', 'PostgreSQL', 'Redis', 'Docker']),
      spec('be-distributed', 'Distributed Systems Engineer', 'Event-driven pipelines, message brokers, and fault tolerance.', [
        sk('System Architecture', 'architecture', 4, 5, true, 'Consistency, retries, and backpressure.'),
        sk('Event Streaming', 'data', 3, 4, true, 'Kafka/SQS consumers and dead-letter handling.'),
      ], ['Go', 'Kafka', 'Redis', 'PostgreSQL', 'Prometheus', 'Kubernetes']),
    ],
    relatedCareerIds: ['full-stack-developer', 'database-engineer', 'cloud-engineer', 'devops-engineer'],
  },
  'ai-ml-engineer': {
    domainId: 'ai-ml',
    aliases: ['ai engineer', 'ml engineer', 'machine learning', 'llm engineer', 'rag', 'genai'],
    popular: true,
    technologies: ['Python', 'PyTorch', 'scikit-learn', 'Hugging Face', 'LangGraph', 'PostgreSQL pgvector', 'FastAPI', 'Docker', 'Weights & Biases', 'Gemini API'],
    preferredSkills: ['CUDA', 'vLLM', 'ONNX', 'Kubernetes'],
    concepts: ['Cross-validation', 'Bias-variance', 'Vector embeddings', 'RAG grounding', 'Eval harnesses', 'Prompt injection defense'],
    recommendedCertifications: ['Google Cloud Professional Machine Learning Engineer', 'AWS Certified Machine Learning – Specialty'],
    learningResources: [
      { title: 'PyTorch Tutorials', provider: 'PyTorch', url: 'https://pytorch.org/tutorials/' },
      { title: 'Google Machine Learning Crash Course', provider: 'Google', url: 'https://developers.google.com/machine-learning/crash-course' },
      { title: 'Gemini API Docs', provider: 'Google AI', url: 'https://ai.google.dev/gemini-api/docs' },
    ],
    specialisations: [
      spec('ai-llm-app', 'LLM & Generative AI Engineer', 'Structured outputs, RAG pipelines, grounding, and eval harnesses.', [
        sk('LLM & Prompt Engineering', 'architecture', 4, 5, true, 'Schema-validated generation and safety rules.'),
        sk('RAG & Vector Search', 'data', 4, 4, true, 'Chunking, hybrid retrieval, and citation evals.'),
      ], ['Python', 'Gemini API', 'pgvector', 'FastAPI', 'Docker']),
      spec('ai-agent', 'AI Agent Engineer', 'Tool-calling autonomous workflows with guardrails, memory, and evals.', [
        sk('Agent Tool Orchestration', 'architecture', 4, 5, true, 'Multi-step planning, retries, and sandboxing.'),
        sk('AI Safety & Guardrails', 'security', 4, 4, true, 'Prompt injection defense and action verification.'),
      ], ['Python', 'TypeScript', 'Function Calling', 'OpenTelemetry', 'FastAPI']),
      spec('ai-mlops', 'MLOps Engineer', 'Production training pipelines, model registries, and latency monitoring.', [
        sk('Docker & Cloud Basics', 'cloud', 4, 5, true, 'Containerized GPU/CPU inference serving.'),
        sk('CI/CD Pipelines', 'tools', 4, 4, true, 'Automated eval gates and safe model rollouts.'),
      ], ['Python', 'MLflow', 'Kubernetes', 'Terraform', 'Prometheus', 'Docker']),
      spec('ai-cv', 'Computer Vision Engineer', 'Image classification, detection, segmentation, and edge inference.', [
        sk('Computer Vision & OpenCV', 'core', 4, 5, true, 'Detection/segmentation pipelines and augmentation.'),
      ], ['Python', 'PyTorch', 'OpenCV', 'ONNX', 'CUDA']),
      spec('ai-nlp', 'NLP Engineer', 'Text classification, retrieval, embeddings, and language model tuning.', [
        sk('NLP & Transformers', 'core', 4, 5, true, 'Tokenization, fine-tuning, and evaluation metrics.'),
      ], ['Python', 'PyTorch', 'Hugging Face', 'spaCy', 'FastAPI']),
    ],
    relatedCareerIds: ['data-scientist', 'data-engineer', 'ai-research-scientist', 'cloud-engineer'],
  },
  'data-scientist': {
    domainId: 'data-science-analytics',
    aliases: ['data science', 'ds', 'applied scientist', 'statistician'],
    technologies: ['Python', 'SQL', 'Pandas', 'NumPy', 'scikit-learn', 'Statsmodels', 'Jupyter', 'Tableau', 'Git'],
    preferredSkills: ['PySpark', 'Causal Inference', 'Bayesian Modeling', 'dbt'],
    concepts: ['Hypothesis testing', 'A/B test power', 'Feature leakage', 'Confidence intervals', 'Model interpretability'],
    recommendedCertifications: ['Google Advanced Data Analytics Certificate', 'Microsoft Certified: Azure Data Scientist Associate'],
    learningResources: [
      { title: 'scikit-learn User Guide', provider: 'scikit-learn', url: 'https://scikit-learn.org/stable/user_guide.html' },
      { title: 'Pandas Documentation', provider: 'PyData', url: 'https://pandas.pydata.org/docs/' },
    ],
    specialisations: [
      spec('ds-product', 'Product Data Scientist', 'Experimentation, causal inference, and user behavior modeling.', [
        sk('Experiment Design', 'architecture', 4, 5, true, 'A/B sizing, novelty effects, and guardrails.'),
      ], ['SQL', 'Python', 'Statsmodels', 'Looker', 'Amplitude']),
      spec('ds-forecast', 'Forecasting & Applied Modeling', 'Time-series forecasting, optimization, and tabular ML.', [
        sk('Time-Series Forecasting', 'data', 4, 5, true, 'Seasonality, cross-validation splits, and error metrics.'),
      ], ['Python', 'scikit-learn', 'XGBoost', 'SQL', 'Prophet']),
    ],
    relatedCareerIds: ['data-analyst', 'ai-ml-engineer', 'data-engineer', 'product-analyst'],
  },
  'data-analyst': {
    domainId: 'data-science-analytics',
    aliases: ['bi analyst', 'business analyst', 'sql analyst', 'reporting analyst'],
    popular: true,
    technologies: ['SQL', 'PostgreSQL', 'BigQuery', 'Excel', 'Power BI', 'Tableau', 'Looker Studio', 'Python', 'Pandas'],
    preferredSkills: ['dbt', 'GA4', 'DAX', 'Airflow Basics'],
    concepts: ['Cohort retention', 'Funnel conversion', 'Metric governance', 'Data reconciliation', 'Storytelling with charts'],
    recommendedCertifications: ['Google Data Analytics Professional Certificate', 'Microsoft Certified: Power BI Data Analyst Associate'],
    learningResources: [
      { title: 'SQLBolt Interactive Guide', provider: 'Search official practice', searchPhrase: 'SQL CTE window functions interactive tutorial' },
      { title: 'Power BI Learning', provider: 'Microsoft', url: 'https://learn.microsoft.com/en-us/training/powerplatform/power-bi/' },
    ],
    specialisations: [
      spec('da-bi', 'BI Dashboard Specialist', 'Executive KPI scorecards, semantic models, and self-serve BI.', [
        sk('Data Visualization', 'design', 4, 5, true, 'Visual clarity, drilldowns, and DAX/LookML metrics.'),
      ], ['Power BI', 'Tableau', 'SQL', 'BigQuery', 'Excel']),
      spec('da-growth', 'Marketing & Growth Analyst', 'Funnel attribution, LTV/CAC, and channel ROI diagnostics.', [
        sk('Metric Definition & KPIs', 'architecture', 4, 5, true, 'Clear attribution windows and blended CPA logic.'),
      ], ['SQL', 'GA4', 'Looker Studio', 'Excel', 'Python']),
    ],
    relatedCareerIds: ['data-scientist', 'product-analyst', 'analytics-engineer', 'martech-specialist'],
  },
  'cybersecurity-analyst': {
    domainId: 'cybersecurity',
    aliases: ['soc analyst', 'cybersecurity', 'infosec', 'security analyst', 'blue team'],
    popular: true,
    technologies: ['Linux', 'Wireshark', 'Splunk', 'Microsoft Sentinel', 'Nmap', 'Burp Suite', 'Python', 'Suricata', 'IAM'],
    preferredSkills: ['MITRE ATT&CK', 'Sigma Rules', 'SOAR Automation', 'CloudTrail'],
    concepts: ['CIA triad', 'Kill chain & ATT&CK', 'Least privilege', 'Alert triage', 'Log correlation', 'CVE prioritization'],
    recommendedCertifications: ['CompTIA Security+', 'Microsoft Certified: Security Operations Analyst (SC-200)', 'ISC2 CC'],
    learningResources: [
      { title: 'OWASP Top Ten', provider: 'OWASP', url: 'https://owasp.org/www-project-top-ten/' },
      { title: 'MITRE ATT&CK Matrix', provider: 'MITRE', url: 'https://attack.mitre.org/' },
    ],
    specialisations: [
      spec('sec-soc', 'SOC Analyst (Tier 1–2)', 'Real-time alert triage, SIEM queries, and incident containment.', [
        sk('Threat Monitoring & SIEM', 'security', 4, 5, true, 'SPL/KQL detection triage and timeline reconstruction.'),
      ], ['Splunk', 'Microsoft Sentinel', 'Wireshark', 'Linux', 'MITRE ATT&CK']),
      spec('sec-cloud', 'Cloud Security Analyst', 'IAM posture, misconfiguration audits, and cloud detection rules.', [
        sk('Cloud Security Basics', 'cloud', 4, 5, true, 'Least privilege IAM, VPC rules, and audit logs.'),
      ], ['AWS IAM', 'CloudTrail', 'Azure Defender', 'Terraform', 'Python']),
      spec('sec-vuln', 'Vulnerability Management Analyst', 'CVE scanning, exploitability context, and patch orchestration.', [
        sk('Vulnerability Assessment', 'security', 4, 5, true, 'Risk-based remediation beyond raw CVSS.'),
      ], ['Nessus', 'Qualys', 'Nmap', 'Python', 'Jira']),
    ],
    relatedCareerIds: ['penetration-tester', 'appsec-engineer', 'cloud-engineer', 'network-engineer'],
  },
  'cloud-engineer': {
    domainId: 'cloud-computing',
    aliases: ['aws', 'azure', 'gcp', 'cloud architect', 'cloud engineer', 'serverless', 'multi-cloud'],
    popular: true,
    technologies: ['AWS', 'Microsoft Azure', 'Google Cloud Platform', 'Terraform', 'Docker', 'Kubernetes', 'Linux', 'Python', 'GitHub Actions', 'Prometheus'],
    preferredSkills: ['Ansible', 'Pulumi', 'Helm', 'FinOps Tagging'],
    concepts: ['VPC networking', 'IAM least privilege', 'High availability', 'RTO/RPO backups', 'FinOps cost control'],
    recommendedCertifications: ['AWS Certified Solutions Architect – Associate', 'Microsoft Certified: Azure Administrator (AZ-104)', 'Google Cloud Associate Cloud Engineer'],
    learningResources: [
      { title: 'AWS Well-Architected', provider: 'AWS', url: 'https://aws.amazon.com/architecture/well-architected/' },
      { title: 'Google Cloud Architecture Center', provider: 'Google Cloud', url: 'https://cloud.google.com/architecture' },
      { title: 'Terraform Documentation', provider: 'HashiCorp', url: 'https://developer.hashicorp.com/terraform/docs' },
    ],
    specialisations: [
      spec('cloud-aws', 'AWS Cloud Engineer', 'VPCs, EC2/ECS/EKS, Lambda, RDS, IAM, and CloudFormation/Terraform.', [
        sk('AWS Core Services', 'cloud', 4, 5, true, 'IAM, VPC, S3, ECS/EKS, Lambda, and RDS.'),
      ], ['AWS', 'Terraform', 'Docker', 'Linux', 'Python', 'GitHub Actions']),
      spec('cloud-azure', 'Azure Cloud Engineer', 'Entra ID, VNets, AKS, App Service, Azure SQL, and Bicep/Terraform.', [
        sk('Azure Core Services', 'cloud', 4, 5, true, 'RBAC, VNets, AKS, Key Vault, and Bicep.'),
      ], ['Microsoft Azure', 'Bicep', 'Terraform', 'Docker', 'Kubernetes', 'PowerShell']),
      spec('cloud-gcp', 'Google Cloud Engineer', 'GKE, Cloud Run, BigQuery, IAM, VPC Service Controls, and Terraform.', [
        sk('GCP Core Services', 'cloud', 4, 5, true, 'Cloud Run, GKE, IAM, Cloud SQL, and Pub/Sub.'),
      ], ['Google Cloud Platform', 'Terraform', 'Cloud Run', 'GKE', 'Docker', 'Python']),
      spec('cloud-multi', 'Multi-Cloud Engineer', 'Portable abstractions, federation, and cross-cloud observability.', [
        sk('Infrastructure as Code', 'architecture', 4, 5, true, 'Modular Terraform across multiple providers.'),
      ], ['AWS', 'Microsoft Azure', 'Google Cloud Platform', 'Terraform', 'Kubernetes', 'Vault']),
      spec('cloud-sec', 'Cloud Security Engineer', 'CSPM, workload identity, zero-trust networking, and secret hygiene.', [
        sk('IAM & Cloud Security', 'security', 4, 5, true, 'Defense-in-depth across cloud control planes.'),
      ], ['AWS IAM', 'CloudTrail', 'Vault', 'OPA / Gatekeeper', 'Terraform', 'Python']),
      spec('cloud-infra', 'Cloud Infrastructure Engineer', 'Landing zones, networking topology, disaster recovery, and scaling.', [
        sk('Networking Fundamentals', 'core', 4, 5, true, 'Transit gateways, DNS, TLS, and peering.'),
      ], ['Terraform', 'AWS', 'Linux', 'BGP/DNS', 'Docker', 'Ansible']),
      spec('cloud-serverless', 'Serverless Cloud Engineer', 'Event-driven functions, queues, API gateways, and cold-start tuning.', [
        sk('Event-Driven Architecture', 'architecture', 4, 5, true, 'Async queues, idempotency, and step workflows.'),
      ], ['AWS Lambda', 'API Gateway', 'SQS/EventBridge', 'Cloud Run', 'TypeScript', 'DynamoDB']),
    ],
    relatedCareerIds: ['devops-engineer', 'cybersecurity-analyst', 'network-engineer', 'solutions-architect'],
  },
  'devops-engineer': {
    domainId: 'devops-platform',
    aliases: ['devops', 'sre', 'platform engineer', 'k8s', 'kubernetes', 'cicd', 'gitops'],
    popular: true,
    technologies: ['Docker', 'Kubernetes', 'Terraform', 'GitHub Actions', 'Argo CD', 'Helm', 'Linux', 'Prometheus', 'Grafana', 'Python'],
    preferredSkills: ['OpenTelemetry', 'Vault', 'Backstage', 'Crossplane'],
    concepts: ['Four golden signals', 'GitOps reconciliation', 'SLOs & error budgets', 'Immutable builds', 'Zero-downtime rollouts'],
    recommendedCertifications: ['Certified Kubernetes Administrator (CKA)', 'HashiCorp Certified: Terraform Associate'],
    learningResources: [
      { title: 'Kubernetes Documentation', provider: 'CNCF', url: 'https://kubernetes.io/docs/home/' },
      { title: 'Google SRE Book', provider: 'Google', url: 'https://sre.google/books/' },
    ],
    specialisations: [
      spec('do-k8s', 'Kubernetes Platform Engineer', 'Cluster operations, Helm/Argo CD, RBAC, and autoscaling.', [
        sk('Kubernetes & Orchestration', 'cloud', 4, 5, true, 'Deployments, ingress, RBAC, and scheduling.'),
      ], ['Kubernetes', 'Helm', 'Argo CD', 'Docker', 'Terraform', 'Prometheus']),
      spec('do-sre', 'Site Reliability Engineer (SRE)', 'SLOs, incident management, capacity planning, and toil reduction.', [
        sk('Observability & Logging', 'tools', 4, 5, true, 'SLIs/SLOs, tracing, and low-noise alerting.'),
      ], ['Prometheus', 'Grafana', 'OpenTelemetry', 'Linux', 'Go/Python', 'Kubernetes']),
      spec('do-devsecops', 'DevSecOps Engineer', 'Supply-chain security, SBOMs, container scanning, and secret gating.', [
        sk('Security & Secret Hygiene', 'security', 4, 5, true, 'Trivy, Sigstore, SAST/DAST in CI pipelines.'),
      ], ['GitHub Actions', 'Trivy', 'Vault', 'Docker', 'OPA', 'Terraform']),
    ],
    relatedCareerIds: ['cloud-engineer', 'cybersecurity-analyst', 'backend-developer'],
  },
  'ui-ux-designer': {
    domainId: 'ui-ux-design',
    aliases: ['ui/ux', 'product designer', 'ux designer', 'ui designer', 'figma'],
    popular: true,
    technologies: ['Figma', 'FigJam', 'Maze', 'Storybook', 'Framer', 'HTML/CSS', 'WCAG Contrast Tools'],
    preferredSkills: ['Design Tokens', 'Quantitative Analytics', 'Motion Specs'],
    concepts: ['Information architecture', 'Usability heuristics', 'WCAG accessibility', 'Edge-case states', 'Responsive grids'],
    recommendedCertifications: ['Google UX Design Professional Certificate', 'NN/g UX Certification'],
    learningResources: [
      { title: 'Figma Learn', provider: 'Figma', url: 'https://help.figma.com/' },
      { title: 'W3C WAI Fundamentals', provider: 'W3C', url: 'https://www.w3.org/WAI/fundamentals/' },
    ],
    specialisations: [
      spec('ux-product', 'Product Designer (End-to-End)', 'Owns discovery, interaction flows, UI craft, and launch validation.', [
        sk('UX Research & Discovery', 'design', 4, 5, true, 'Translating interviews into validated product flows.'),
      ], ['Figma', 'FigJam', 'Maze', 'Analytics']),
      spec('ux-researcher', 'UX Researcher', 'Qualitative interviews, usability studies, surveys, and synthesis.', [
        sk('Usability Testing', 'data', 4, 5, true, 'Unbiased study design, metrics, and synthesis.'),
      ], ['Dovetail', 'Maze', 'FigJam', 'Survey Design']),
      spec('ux-systems', 'Design Systems Designer', 'Scalable multi-brand tokens, Figma libraries, and component rules.', [
        sk('Design Systems', 'tools', 4, 5, true, 'Token governance and cross-platform parity.'),
      ], ['Figma Variables', 'Storybook', 'Tokens Studio', 'WCAG']),
    ],
    relatedCareerIds: ['frontend-developer', 'product-manager', 'product-analyst'],
  },
  'product-analyst': {
    domainId: 'product-tech-management',
    aliases: ['product analytics', 'growth analyst', 'pa'],
    technologies: ['SQL', 'Python', 'Amplitude', 'Mixpanel', 'Looker', 'BigQuery', 'Excel'],
    preferredSkills: ['dbt', 'Event Taxonomy', 'Causal Inference'],
    concepts: ['North Star metrics', 'Guardrail metrics', 'Activation funnels', 'Retention cohorts', 'A/B testing'],
    recommendedCertifications: ['Google Data Analytics Certificate', 'Reforge Product Strategy'],
    learningResources: [
      { title: 'Amplitude Academy', provider: 'Search official guide', searchPhrase: 'Amplitude product analytics funnel retention guide' },
    ],
    specialisations: [
      spec('pa-exp', 'Experimentation Analyst', 'A/B design, power analysis, and feature rollout memos.', [
        sk('Experiment Design', 'data', 4, 5, true, 'Statistical rigor for product decisions.'),
      ], ['SQL', 'Python', 'Amplitude', 'BigQuery']),
    ],
    relatedCareerIds: ['product-manager', 'data-analyst', 'data-scientist'],
  },
  'mobile-app-developer': {
    domainId: 'mobile-development',
    aliases: ['mobile', 'react native', 'flutter', 'ios', 'android'],
    technologies: ['React Native', 'TypeScript', 'Flutter', 'Dart', 'Swift', 'Kotlin', 'SQLite', 'Firebase', 'Xcode', 'Android Studio'],
    preferredSkills: ['CI/CD Fastlane', 'Biometrics', 'Push Notifications'],
    concepts: ['Offline-first sync', '60fps virtualization', 'Deep linking', 'App store guidelines', 'Mobile accessibility'],
    recommendedCertifications: ['Meta React Native Specialization', 'Associate Android Developer'],
    learningResources: [
      { title: 'React Native Docs', provider: 'Meta', url: 'https://reactnative.dev/docs/getting-started' },
      { title: 'Flutter Documentation', provider: 'Google', url: 'https://docs.flutter.dev/' },
    ],
    specialisations: [
      spec('mob-rn', 'React Native Developer', 'Cross-platform TypeScript apps with Expo/native modules.', [
        sk('React Native / Mobile UI', 'tools', 4, 5, true, 'Navigation, gestures, and native APIs.'),
      ], ['React Native', 'Expo', 'TypeScript', 'Firebase', 'Jest']),
      spec('mob-flutter', 'Flutter Developer', 'High-FPS Dart apps targeting iOS, Android, and desktop.', [
        sk('Flutter & Dart', 'tools', 4, 5, true, 'Widget trees, state management, and native channels.'),
      ], ['Flutter', 'Dart', 'Riverpod', 'Firebase', 'SQLite']),
      spec('mob-ios', 'iOS Developer (SwiftUI)', 'Native Apple apps using Swift, SwiftUI, and Core Data.', [
        sk('Swift & SwiftUI', 'core', 4, 5, true, 'Native UI, concurrency, and Apple HIG.'),
      ], ['Swift', 'SwiftUI', 'Xcode', 'Combine', 'Core Data']),
      spec('mob-android', 'Android Developer (Kotlin)', 'Native Android apps with Kotlin, Jetpack Compose, and Room.', [
        sk('Kotlin & Jetpack Compose', 'core', 4, 5, true, 'Declarative UI, coroutines, and Material 3.'),
      ], ['Kotlin', 'Jetpack Compose', 'Android Studio', 'Room', 'Gradle']),
    ],
    relatedCareerIds: ['frontend-developer', 'full-stack-developer', 'ui-ux-designer'],
  },
};

// Builder for adding curated roles across the remaining domains concisely and cleanly
function makeRole(config: {
  id: string;
  title: string;
  domainId: string;
  summary: string;
  aliases: string[];
  popular?: boolean;
  requirements: CareerSkillRequirement[];
  preferredSkills: string[];
  technologies: string[];
  concepts: string[];
  recommendedCertifications: string[];
  specialisations: CareerSpecialisation[];
  relatedCareerIds: string[];
  responsibilities: string[];
  beginnerToAdvancedPath: string[];
  suggestedProjects: string[];
  interviewTopics: string[];
  entryExpectations: string;
  intermediateExpectations: string;
}): CareerProfile {
  const domain = getDomainById(config.domainId);
  return {
    ...config,
    domain: domain?.name || 'Technology',
    sourceLabel: 'CareerBridge reference profile (editable)',
    learningResources: config.technologies.slice(0, 3).map((tech) => ({
      title: `${tech} Official Guide`,
      provider: 'Search official documentation',
      searchPhrase: `${tech} official documentation getting started`,
    })),
  };
}

const NEW_DOMAIN_ROLES: CareerProfile[] = [
  // AI & ML
  makeRole({
    id: 'ai-research-scientist',
    title: 'AI Research Scientist',
    domainId: 'ai-ml',
    summary: 'Investigates novel neural architectures, alignment, reasoning, and efficient training methods.',
    aliases: ['research scientist', 'deep learning researcher', 'ml research'],
    requirements: [
      sk('Python', 'core', 4, 5, true, 'Prototyping experiments and custom training loops.'),
      sk('Statistics & Linear Algebra', 'data', 5, 5, true, 'Mathematical rigor behind optimization and theory.'),
      sk('Deep Learning & PyTorch', 'tools', 5, 5, true, 'Designing custom layers, losses, and ablations.'),
      sk('Model Evaluation', 'data', 4, 5, true, 'Designing unbiased benchmarks and statistical significance tests.'),
      sk('Technical Communication', 'soft', 4, 4, true, 'Clear papers, derivations, and reproducible reports.'),
    ],
    preferredSkills: ['JAX', 'CUDA Kernels', 'Distributed Training'],
    technologies: ['Python', 'PyTorch', 'JAX', 'Hugging Face', 'LaTeX', 'Weights & Biases'],
    concepts: ['Scaling laws', 'Optimization dynamics', 'Ablation rigor', 'Evaluation contamination'],
    recommendedCertifications: ['DeepLearning.AI Deep Learning Specialization'],
    specialisations: [
      spec('air-align', 'AI Alignment & Safety Researcher', 'Red-teaming, interpretability, and robust evaluation.', [
        sk('AI Safety & Guardrails', 'security', 4, 5, true, 'Mechanistic analysis and red-team evals.'),
      ], ['PyTorch', 'TransformerLens', 'Python']),
      spec('air-eff', 'Efficient Inference Researcher', 'Quantization, distillation, and hardware-aware kernels.', [
        sk('Model Optimization', 'architecture', 4, 5, true, 'Pruning, INT8/FP8 quantization, and caching.'),
      ], ['CUDA', 'Triton', 'PyTorch', 'vLLM']),
    ],
    relatedCareerIds: ['ai-ml-engineer', 'data-scientist', 'quantum-algorithm-engineer'],
    responsibilities: ['Design controlled experiments and ablations.', 'Publish reproducible code and benchmarks.', 'Collaborate with systems teams to transfer findings.'],
    beginnerToAdvancedPath: ['Math & Python foundations', 'Re-implement classic papers in PyTorch', 'Run ablation studies on open benchmarks', 'Publish novel research contributions'],
    suggestedProjects: ['Re-implement attention mechanism with ablation memo', 'Small-model benchmark suite tracking calibration'],
    interviewTopics: ['Bias-variance and regularization math', 'Debugging unstable gradient norms', 'Designing fair evaluations'],
    entryExpectations: 'Strong mathematical foundations with reproducible paper re-implementations.',
    intermediateExpectations: 'Leads original research directions resulting in measurable capability or efficiency gains.',
  }),
  // Software Development extra
  makeRole({
    id: 'software-architect',
    title: 'Software Architect',
    domainId: 'software-development',
    summary: 'Shapes multi-service system design, reliability boundaries, API governance, and long-term technical strategy.',
    aliases: ['architect', 'system architect', 'principal engineer'],
    requirements: [
      sk('System Architecture', 'architecture', 5, 5, true, 'Service boundaries, failure domains, and trade-off analysis.'),
      sk('REST API Design', 'architecture', 4, 4, true, 'Consistent versioning, contracts, and backwards compatibility.'),
      sk('SQL & PostgreSQL', 'data', 4, 4, true, 'Storage modeling, sharding, and consistency models.'),
      sk('Cloud Fundamentals', 'cloud', 4, 4, true, 'Cost, latency, and multi-region resilience.'),
      sk('Authentication & Security', 'security', 4, 4, true, 'Threat modeling and defense-in-depth.'),
      sk('Technical Communication', 'soft', 5, 5, true, 'Writing clear RFCs and aligning engineering teams.'),
    ],
    preferredSkills: ['Domain-Driven Design', 'FinOps', 'Kafka'],
    technologies: ['OpenAPI', 'Terraform', 'PostgreSQL', 'Redis', 'Kafka', 'Kubernetes', 'C4 Diagrams'],
    concepts: ['CAP theorem', 'Domain-driven design', 'Strangler fig migration', 'ADRs & RFCs'],
    recommendedCertifications: ['AWS Certified Solutions Architect – Professional'],
    specialisations: [
      spec('sa-cloud', 'Enterprise Cloud Architect', 'Governance, landing zones, and hybrid modernization.', [
        sk('Cloud Fundamentals', 'cloud', 5, 5, true, 'Multi-account governance and resilience.'),
      ], ['AWS', 'Azure', 'Terraform', 'Kubernetes']),
    ],
    relatedCareerIds: ['backend-developer', 'cloud-engineer', 'solutions-architect'],
    responsibilities: ['Author Architecture Decision Records.', 'Review high-risk system designs.', 'Guide teams on reliability, security, and cost trade-offs.'],
    beginnerToAdvancedPath: ['Strong backend/full-stack delivery', 'Own service scalability & incidents', 'Lead cross-team RFCs', 'Guide organization-wide technical architecture'],
    suggestedProjects: ['Write 3 RFCs for a hypothetical multi-tenant SaaS architecture'],
    interviewTopics: ['Scaling a write-heavy feed', 'Migrating monolith to services safely', 'Balancing cost vs availability'],
    entryExpectations: 'Typically transitions from mid/senior backend or full-stack experience.',
    intermediateExpectations: 'Balances pragmatic delivery with durable system evolution across teams.',
  }),
  // Cybersecurity extra
  makeRole({
    id: 'penetration-tester',
    title: 'Penetration Tester / Ethical Hacker',
    domainId: 'cybersecurity',
    summary: 'Conducts authorized adversarial assessments against web apps, APIs, networks, and cloud environments.',
    aliases: ['pentester', 'ethical hacker', 'red team', 'offensive security'],
    requirements: [
      sk('Networking Fundamentals', 'core', 4, 5, true, 'Routing, services, packet inspection, and pivoting.'),
      sk('Web Security Basics', 'security', 4, 5, true, 'Injection, auth bypass, SSRF, XSS, and logic flaws.'),
      sk('Linux & CLI', 'tools', 4, 5, true, 'Daily reconnaissance and exploit verification environment.'),
      sk('Python', 'core', 3, 4, true, 'Custom proof-of-concept and scanning scripts.'),
      sk('Technical Communication', 'soft', 4, 4, true, 'Actionable remediation reports with clear risk rating.'),
    ],
    preferredSkills: ['Active Directory', 'Cloud IAM', 'Burp Extensions'],
    technologies: ['Burp Suite', 'Nmap', 'Wireshark', 'OWASP ZAP', 'Kali Linux', 'Python', 'Metasploit'],
    concepts: ['Rules of engagement', 'OWASP WSTG', 'Privilege escalation', 'Executive risk reporting'],
    recommendedCertifications: ['eJPT', 'OSCP', 'CompTIA PenTest+'],
    specialisations: [
      spec('pt-web', 'Web & API Pentester', 'Deep testing of auth flows, GraphQL/REST APIs, and business logic.', [
        sk('Web Security Basics', 'security', 5, 5, true, 'OWASP Top 10 & API Security Top 10 mastery.'),
      ], ['Burp Suite', 'OWASP ZAP', 'Postman', 'Python']),
      spec('pt-cloud', 'Cloud Red Teamer', 'Authorized testing of IAM escalation paths and container escapes.', [
        sk('IAM & Cloud Security', 'security', 4, 5, true, 'Cloud misconfiguration discovery.'),
      ], ['AWS CLI', 'Pacu', 'Terraform', 'Kubernetes']),
    ],
    relatedCareerIds: ['cybersecurity-analyst', 'appsec-engineer', 'cloud-engineer'],
    responsibilities: ['Scope and run authorized security tests.', 'Reproduce findings safely with evidence.', 'Present prioritized fixes to engineering teams.'],
    beginnerToAdvancedPath: ['Networking & Linux CLI', 'Web fundamentals & OWASP labs', 'Authorized lab boxes & reporting', 'Specialized cloud/API/AD engagements'],
    suggestedProjects: ['Full OWASP report against a deliberately vulnerable local lab app (e.g., Juice Shop)'],
    interviewTopics: ['Walking through SSRF vs CSRF', 'Explaining business-impact risk to non-security leads'],
    entryExpectations: 'Demonstrates ethical lab walkthroughs and clear written remediation reports.',
    intermediateExpectations: 'Finds chained vulnerabilities across complex APIs and enterprise environments.',
  }),
  makeRole({
    id: 'appsec-engineer',
    title: 'Application Security (AppSec) Engineer',
    domainId: 'cybersecurity',
    summary: 'Embeds threat modeling, secure coding patterns, dependency scanning, and security reviews into software delivery.',
    aliases: ['appsec', 'product security', 'prodsec'],
    requirements: [
      sk('Web Security Basics', 'security', 4, 5, true, 'Deep command of OWASP risks and secure mitigations.'),
      sk('Authentication & Security', 'security', 4, 5, true, 'OAuth, session cookies, CSRF, and authorization.'),
      sk('REST API Design', 'architecture', 3, 4, true, 'Reviews backend contracts for broken object-level auth.'),
      sk('CI/CD Pipelines', 'tools', 3, 4, true, 'Integrates SAST, SCA, and secret scanning smoothly.'),
      sk('Technical Communication', 'soft', 4, 4, true, 'Pairs pragmatically with developers without blocking delivery.'),
    ],
    preferredSkills: ['Threat Modeling', 'Cryptography Basics', 'Semgrep'],
    technologies: ['Semgrep', 'CodeQL', 'Snyk', 'OWASP ZAP', 'GitHub Actions', 'TypeScript', 'Python'],
    concepts: ['STRIDE threat modeling', 'Defense in depth', 'Shift-left security', 'SBOM hygiene'],
    recommendedCertifications: ['GIAC Web Application Penetration Tester (GWAPT)', 'ISC2 CSSLP'],
    specialisations: [
      spec('appsec-supply', 'Supply Chain & CI Security', 'Build signing, dependency auditing, and runner hardening.', [
        sk('Security & Secret Hygiene', 'security', 4, 5, true, 'SLSA provenance and pipeline isolation.'),
      ], ['GitHub Actions', 'Sigstore', 'Trivy', 'Semgrep']),
    ],
    relatedCareerIds: ['cybersecurity-analyst', 'penetration-tester', 'devops-engineer', 'backend-developer'],
    responsibilities: ['Conduct design threat models.', 'Automate low-noise code security checks.', 'Mentor engineers on secure defaults.'],
    beginnerToAdvancedPath: ['Build full-stack apps first', 'Learn OWASP flaws & fixes', 'Write custom Semgrep rules', 'Lead org-wide threat modeling'],
    suggestedProjects: ['Custom Semgrep rule pack catching common auth bugs with tests'],
    interviewTopics: ['Fixing SQLi, XSS, and IDOR cleanly', 'Reducing false positives in SAST tooling'],
    entryExpectations: 'Reads web code fluently and maps bugs to practical framework-level fixes.',
    intermediateExpectations: 'Scales secure guardrails across dozens of services with high developer trust.',
  }),
  // Data Science & Analytics extra
  makeRole({
    id: 'data-engineer',
    title: 'Data Engineer',
    domainId: 'data-science-analytics',
    summary: 'Builds trustworthy batch and streaming data pipelines, warehouses, orchestration, and data-quality checks.',
    aliases: ['de', 'etl engineer', 'pipeline engineer', 'analytics engineer'],
    popular: true,
    requirements: [
      sk('SQL & PostgreSQL', 'data', 4, 5, true, 'Window functions, partitioning, and warehouse optimization.'),
      sk('Python', 'core', 4, 5, true, 'Pipeline orchestration, connectors, and transformation jobs.'),
      sk('Data Modeling & ETL', 'architecture', 4, 5, true, 'Star schemas, SCDs, idempotent backfills, and lineage.'),
      sk('Cloud Fundamentals', 'cloud', 3, 4, true, 'Object storage, serverless compute, and IAM roles.'),
      sk('Testing Fundamentals', 'tools', 3, 4, true, 'Schema, freshness, and null-rate data contracts.'),
    ],
    preferredSkills: ['Apache Spark', 'Kafka', 'Terraform', 'Iceberg'],
    technologies: ['Python', 'SQL', 'dbt', 'Apache Airflow', 'Snowflake', 'BigQuery', 'Apache Spark', 'Docker'],
    concepts: ['Idempotent pipelines', 'Medallion architecture', 'Data contracts', 'Backfill safety'],
    recommendedCertifications: ['Google Cloud Professional Data Engineer', 'dbt Analytics Engineering Certification'],
    specialisations: [
      spec('de-analytics', 'Analytics Engineer (dbt)', 'SQL-first semantic modeling, metrics, and data testing.', [
        sk('SQL & PostgreSQL', 'data', 5, 5, true, 'Modular CTEs, incremental models, and tests.'),
      ], ['dbt', 'SQL', 'Snowflake', 'BigQuery', 'Git']),
      spec('de-stream', 'Streaming Data Engineer', 'Real-time ingestion with Kafka/Flink and exactly-once semantics.', [
        sk('Event Streaming', 'data', 4, 5, true, 'Partitioning, watermarks, and consumer lag.'),
      ], ['Kafka', 'Apache Flink', 'Python', 'Docker', 'AWS']),
    ],
    relatedCareerIds: ['data-scientist', 'database-engineer', 'ai-ml-engineer', 'data-analyst'],
    responsibilities: ['Design idempotent ETL/ELT DAGs.', 'Enforce data quality SLAs and alerting.', 'Optimize warehouse cost and query latency.'],
    beginnerToAdvancedPath: ['SQL & Python data wrangling', 'dbt transformations + tests', 'Airflow orchestration & cloud storage', 'Spark/streaming & cost optimization'],
    suggestedProjects: ['Public dataset ELT pipeline with Airflow, dbt tests, and DuckDB/BigQuery'],
    interviewTopics: ['Idempotent backfills', 'Star vs snowflake schema trade-offs', 'Debugging slow joins'],
    entryExpectations: 'Builds clean SQL/Python pipelines with automated freshness and uniqueness tests.',
    intermediateExpectations: 'Architects resilient lakehouse platforms handling millions of daily records.',
  }),
  // Blockchain & Web3
  makeRole({
    id: 'smart-contract-engineer',
    title: 'Smart Contract & Web3 Engineer',
    domainId: 'blockchain-web3',
    summary: 'Develops, tests, and secures immutable smart contracts, token standards, and decentralized applications.',
    aliases: ['blockchain', 'web3', 'solidity', 'ethereum', 'defi', 'smart contract'],
    requirements: [
      sk('Solidity / Smart Contracts', 'core', 4, 5, true, 'Contract lifecycle, storage layout, and gas awareness.'),
      sk('Smart Contract Security', 'security', 4, 5, true, 'Reentrancy, access control, oracle manipulation, and invariants.'),
      sk('Testing Fundamentals', 'tools', 4, 5, true, 'Fuzz testing, fork testing, and high branch coverage.'),
      sk('JavaScript', 'core', 3, 4, true, 'Wallet integration and frontend RPC interaction.'),
      sk('Cryptography Basics', 'core', 3, 3, true, 'Hashing, ECDSA signatures, and Merkle proofs.'),
    ],
    preferredSkills: ['Rust / Anchor', 'ZK Proofs', 'Graph Indexing'],
    technologies: ['Solidity', 'Foundry', 'Hardhat', 'ethers.js', 'TypeScript', 'Rust', 'IPFS'],
    concepts: ['EVM storage slots', 'Gas optimization', 'Fuzz/invariant testing', 'Upgradeability trade-offs'],
    recommendedCertifications: ['Ethereum Developer Bootcamp (reference)', 'OpenZeppelin Security Audits'],
    specialisations: [
      spec('w3-evm', 'EVM / Solidity Developer', 'Ethereum/L2 contracts with Foundry invariant tests.', [
        sk('Solidity / Smart Contracts', 'core', 4, 5, true, 'Safe contract patterns with OpenZeppelin.'),
      ], ['Solidity', 'Foundry', 'viem', 'React']),
      spec('w3-audit', 'Web3 Security Auditor', 'Manual review, fuzzing, and formal invariant verification.', [
        sk('Smart Contract Security', 'security', 5, 5, true, 'Deep exploit modeling and mitigation.'),
      ], ['Foundry', 'Slither', 'Solidity', 'Echidna']),
    ],
    relatedCareerIds: ['backend-developer', 'appsec-engineer', 'full-stack-developer'],
    responsibilities: ['Author minimal, gas-aware smart contracts.', 'Write comprehensive fuzz and fork tests.', 'Coordinate external security reviews before deployment.'],
    beginnerToAdvancedPath: ['JS/TS + cryptography basics', 'Solidity + ERC standards', 'Foundry fuzzing & exploit labs', 'Audit readiness & L2 scaling'],
    suggestedProjects: ['Escrow contract with Foundry invariant suite and gas report'],
    interviewTopics: ['Preventing reentrancy', 'Proxy upgrade hazards', 'Oracle manipulation risks'],
    entryExpectations: 'Ships clean Solidity contracts covered by unit and fuzz tests on testnets.',
    intermediateExpectations: 'Architects audited DeFi/protocol modules with formal security reasoning.',
  }),
  // Networking & Infrastructure
  makeRole({
    id: 'network-engineer',
    title: 'Network & Infrastructure Engineer',
    domainId: 'networking-infrastructure',
    summary: 'Designs and troubleshoots enterprise LAN/WAN networks, routing, firewalls, DNS, and hybrid cloud links.',
    aliases: ['network engineer', 'netops', 'cisco', 'sysadmin', 'infrastructure'],
    requirements: [
      sk('Networking Fundamentals', 'core', 5, 5, true, 'TCP/IP, subnetting, VLANs, BGP/OSPF, and packet captures.'),
      sk('Linux & CLI', 'tools', 4, 4, true, 'Host networking, iptables/nftables, and diagnostics.'),
      sk('Firewall & Network Security', 'security', 4, 4, true, 'ACLs, VPNs, segmentation, and zero-trust boundaries.'),
      sk('Python / Scripting', 'core', 3, 3, false, 'Automates config checks and topology audits.'),
      sk('Observability & Logging', 'tools', 3, 4, true, 'SNMP/NetFlow monitoring and latency triage.'),
    ],
    preferredSkills: ['Ansible', 'SD-WAN', 'Direct Connect / ExpressRoute'],
    technologies: ['Cisco IOS', 'Linux', 'Wireshark', 'Ansible', 'Terraform', 'BGP', 'DNS', 'VPN'],
    concepts: ['OSI model', 'Subnetting & CIDR', 'BGP path selection', 'NAT & load balancing'],
    recommendedCertifications: ['Cisco CCNA', 'CompTIA Network+', 'Cisco CCNP Enterprise'],
    specialisations: [
      spec('net-cloud', 'Cloud Network Engineer', 'Transit gateways, hybrid VPNs, and private service links.', [
        sk('Cloud Fundamentals', 'cloud', 4, 4, true, 'Multi-VPC peering and ingress security.'),
      ], ['AWS VPC', 'Terraform', 'BGP', 'DNS', 'Wireshark']),
      spec('net-auto', 'Network Automation Engineer', 'GitOps network configs using Ansible and Python.', [
        sk('Infrastructure as Code', 'architecture', 4, 4, true, 'Idempotent network templates and validation.'),
      ], ['Ansible', 'Python', 'Netmiko', 'Git', 'Batfish']),
    ],
    relatedCareerIds: ['cloud-engineer', 'cybersecurity-analyst', 'devops-engineer'],
    responsibilities: ['Maintain resilient routing and redundant links.', 'Diagnose packet loss, DNS, and TLS issues.', 'Enforce segmentation and change control.'],
    beginnerToAdvancedPath: ['IP subnetting & OSI', 'Home lab VLANs/routing', 'Firewalling & monitoring', 'Hybrid cloud & automation'],
    suggestedProjects: ['Simulated multi-subnet enterprise topology with ACL rules and packet trace'],
    interviewTopics: ['TCP three-way handshake & congestion', 'Debugging DNS propagation', 'BGP vs OSPF use cases'],
    entryExpectations: 'Explains subnetting, DNS, HTTP/TLS, and reads basic packet captures.',
    intermediateExpectations: 'Owns hybrid cloud connectivity and automated network reliability.',
  }),
  // Database Engineering
  makeRole({
    id: 'database-engineer',
    title: 'Database Engineer / DBA',
    domainId: 'database-engineering',
    summary: 'Designs resilient relational/NoSQL storage architectures, indexing strategies, backups, and high-availability clusters.',
    aliases: ['dba', 'database administrator', 'postgres engineer', 'sql specialist'],
    requirements: [
      sk('SQL & PostgreSQL', 'data', 5, 5, true, 'EXPLAIN plans, indexing, locks, vacuuming, and schema design.'),
      sk('System Architecture', 'architecture', 4, 4, true, 'Replication, failover, read replicas, and sharding.'),
      sk('Linux & CLI', 'tools', 4, 4, true, 'Memory, disk I/O, and kernel tuning for database nodes.'),
      sk('Authentication & Security', 'security', 4, 4, true, 'Least-privilege roles, encryption, and audit trails.'),
      sk('Observability & Logging', 'tools', 3, 4, true, 'Slow query tracking, connection pools, and alerts.'),
    ],
    preferredSkills: ['Redis', 'MongoDB', 'Terraform', 'PgBouncer'],
    technologies: ['PostgreSQL', 'MySQL', 'Redis', 'MongoDB', 'PgBouncer', 'Prometheus', 'Linux', 'Terraform'],
    concepts: ['MVCC & locking', 'B-Tree vs GIN indexes', 'WAL replication', 'Zero-downtime migrations'],
    recommendedCertifications: ['PostgreSQL Certified Associate', 'AWS Certified Database – Specialty'],
    specialisations: [
      spec('db-pg', 'PostgreSQL Reliability Engineer', 'HA clusters, pooling, vacuum tuning, and PITR recovery.', [
        sk('SQL & PostgreSQL', 'data', 5, 5, true, 'Internals, replication, and safe migrations.'),
      ], ['PostgreSQL', 'Patroni', 'PgBouncer', 'Prometheus', 'Linux']),
      spec('db-nosql', 'Distributed NoSQL Engineer', 'High-throughput key-value and document partitioning.', [
        sk('NoSQL Data Modeling', 'data', 4, 5, true, 'Access-pattern modeling and hotspot mitigation.'),
      ], ['MongoDB', 'DynamoDB', 'Redis', 'Cassandra']),
    ],
    relatedCareerIds: ['backend-developer', 'data-engineer', 'cloud-engineer'],
    responsibilities: ['Tune slow queries and indexing.', 'Test disaster recovery restores regularly.', 'Review risky schema migrations.'],
    beginnerToAdvancedPath: ['Relational modeling & SQL', 'EXPLAIN ANALYZE & indexes', 'Replication, pooling & backups', 'Multi-region HA & partitioning'],
    suggestedProjects: ['Benchmark query latency before/after composite indexing on 1M rows'],
    interviewTopics: ['Deadlocks & isolation levels', 'Zero-downtime column rename', 'RTO/RPO backup verification'],
    entryExpectations: 'Models clean schemas and diagnoses basic slow queries via EXPLAIN.',
    intermediateExpectations: 'Operates zero-downtime migrations and HA clusters under load.',
  }),
  // Software Testing & QA
  makeRole({
    id: 'qa-automation-engineer',
    title: 'QA Automation Engineer / SDET',
    domainId: 'qa-testing',
    summary: 'Engineers fast, reliable automated UI, API, and performance test suites integrated into CI/CD pipelines.',
    aliases: ['qa', 'sdet', 'test automation', 'playwright', 'cypress', 'selenium', 'quality assurance'],
    requirements: [
      sk('Testing Fundamentals', 'tools', 5, 5, true, 'Test pyramid, boundary cases, flakiness control, and assertions.'),
      sk('TypeScript', 'core', 3, 4, true, 'Writes maintainable automated suites and page-object helpers.'),
      sk('UI Testing', 'tools', 4, 5, true, 'End-to-end browser verification across devices.'),
      sk('REST API Design', 'architecture', 3, 4, true, 'Contract, auth, and negative-path API test coverage.'),
      sk('CI/CD Pipelines', 'tools', 3, 4, true, 'Runs parallel sharded suites with trace artifacts.'),
    ],
    preferredSkills: ['k6 Load Testing', 'Accessibility Audits', 'Contract Testing'],
    technologies: ['Playwright', 'Cypress', 'Vitest', 'Jest', 'Postman', 'k6', 'GitHub Actions', 'TypeScript'],
    concepts: ['Test pyramid', 'Deterministic fixtures', 'Flaky-test quarantine', 'Performance budgets'],
    recommendedCertifications: ['ISTQB Certified Tester Foundation Level (CTFL)'],
    specialisations: [
      spec('qa-e2e', 'E2E Test Automation Engineer', 'Reliable Playwright/Cypress cross-browser regression suites.', [
        sk('UI Testing', 'tools', 5, 5, true, 'Stable selectors, network stubs, and visual checks.'),
      ], ['Playwright', 'TypeScript', 'GitHub Actions', 'Docker']),
      spec('qa-perf', 'Performance & Load Engineer', 'Stress testing, latency percentile analysis, and bottlenecks.', [
        sk('Performance Testing', 'architecture', 4, 5, true, 'p95/p99 latency curves and bottleneck isolation.'),
      ], ['k6', 'JMeter', 'Grafana', 'Prometheus']),
    ],
    relatedCareerIds: ['frontend-developer', 'backend-developer', 'devops-engineer'],
    responsibilities: ['Design resilient test strategies.', 'Automate critical user and API flows.', 'Eliminate flaky tests blocking CI.'],
    beginnerToAdvancedPath: ['Manual exploratory testing & bug reports', 'Unit & API test automation', 'Playwright E2E + CI sharding', 'Load & contract testing'],
    suggestedProjects: ['Playwright E2E suite testing auth, forms, and error states in CI'],
    interviewTopics: ['Debugging flaky browser tests', 'Unit vs integration vs E2E trade-offs'],
    entryExpectations: 'Writes clean test plans and basic automated API/UI checks.',
    intermediateExpectations: 'Builds scalable test platforms accelerating safe daily releases.',
  }),
  // Robotics & Embedded Systems
  makeRole({
    id: 'robotics-embedded-engineer',
    title: 'Robotics & Embedded Systems Engineer',
    domainId: 'robotics-embedded',
    summary: 'Develops deterministic firmware, ROS 2 autonomy nodes, sensor fusion, and real-time control software.',
    aliases: ['robotics', 'embedded', 'firmware', 'ros', 'iot', 'stm32', 'rtos'],
    requirements: [
      sk('C / C++ & Firmware', 'core', 4, 5, true, 'Memory-safe, low-latency embedded software.'),
      sk('Linux & CLI', 'tools', 4, 4, true, 'Cross-compilation, debugging, and embedded targets.'),
      sk('Hardware Interfaces & RTOS', 'architecture', 4, 5, true, 'SPI/I2C/UART/CAN, interrupts, and task scheduling.'),
      sk('Python', 'core', 3, 3, false, 'Simulation, telemetry tooling, and rapid testing.'),
      sk('Testing Fundamentals', 'tools', 3, 4, true, 'Hardware-in-the-loop and deterministic unit tests.'),
    ],
    preferredSkills: ['ROS 2', 'Gazebo', 'Kalman Filters', 'MQTT'],
    technologies: ['C', 'C++', 'ROS 2', 'FreeRTOS', 'STM32', 'ESP32', 'Python', 'Gazebo', 'Git'],
    concepts: ['Interrupt latency', 'PID control', 'Sensor fusion', 'DMA & memory budgets'],
    recommendedCertifications: ['ARM Accredited Engineer (reference)'],
    specialisations: [
      spec('rob-firmware', 'Embedded Firmware Engineer', 'Bare-metal & RTOS drivers for microcontrollers.', [
        sk('Hardware Interfaces & RTOS', 'architecture', 5, 5, true, 'Timers, DMA, low-power modes, and bootloaders.'),
      ], ['C', 'FreeRTOS', 'STM32', 'Oscilloscope', 'Git']),
      spec('rob-ros', 'ROS 2 Robotics Engineer', 'Perception, navigation, simulation, and control nodes.', [
        sk('ROS 2 & Simulation', 'tools', 4, 5, true, 'DDS topics, TF frames, Nav2, and Gazebo sims.'),
      ], ['ROS 2', 'C++', 'Python', 'Gazebo', 'Linux']),
    ],
    relatedCareerIds: ['autonomous-systems-engineer', 'hardware-rtl-engineer', 'ai-ml-engineer'],
    responsibilities: ['Write reliable drivers and control loops.', 'Validate timing on real hardware.', 'Debug via JTAG/logic analyzers.'],
    beginnerToAdvancedPath: ['C fundamentals & microcontroller GPIO', 'I2C/SPI/UART + FreeRTOS', 'Control loops & HIL testing', 'ROS 2 & distributed robotics'],
    suggestedProjects: ['ESP32 sensor logger with ring buffer, watchdog timer, and MQTT telemetry'],
    interviewTopics: ['volatile keyword & race conditions', 'Polling vs interrupts vs DMA'],
    entryExpectations: 'Reads schematics, writes basic C drivers, and debugs serial/I2C sensors.',
    intermediateExpectations: 'Delivers safety-conscious firmware with OTA updates and deterministic timing.',
  }),
  // Game Dev & AR/VR
  makeRole({
    id: 'game-xr-developer',
    title: 'Game & AR/VR (XR) Developer',
    domainId: 'game-dev-ar-vr',
    summary: 'Builds interactive real-time 3D worlds, gameplay mechanics, shaders, and spatial AR/VR applications.',
    aliases: ['game dev', 'unity', 'unreal', 'ar', 'vr', 'xr', '3d', 'spatial'],
    requirements: [
      sk('3D Math & Physics', 'core', 4, 5, true, 'Vectors, quaternions, matrices, and collision math.'),
      sk('Game Engine (Unity / Unreal)', 'tools', 4, 5, true, 'Scene graphs, rendering, animation, and profiling.'),
      sk('C# / C++', 'core', 4, 5, true, 'Responsive gameplay loops and memory management.'),
      sk('Web Performance', 'architecture', 3, 4, true, 'Maintaining 60–90fps frame budgets with minimal GC spikes.'),
      sk('UI Design & Visual Hierarchy', 'design', 3, 3, false, 'Readable HUDs and comfortable XR ergonomics.'),
    ],
    preferredSkills: ['HLSL/GLSL Shaders', 'Multiplayer Netcode', 'OpenXR'],
    technologies: ['Unity', 'C#', 'Unreal Engine', 'C++', 'Godot', 'Blender', 'OpenXR', 'GLSL'],
    concepts: ['Frame budgets', 'Object pooling', 'Spatial comfort', 'Shader pipelines'],
    recommendedCertifications: ['Unity Certified Programmer', 'Unreal Engine Authorized Training'],
    specialisations: [
      spec('xr-unity', 'Unity / C# Developer', '2D/3D cross-platform games and interactive apps.', [
        sk('Game Engine (Unity / Unreal)', 'tools', 4, 5, true, 'Prefabs, physics, profiling, and asset bundles.'),
      ], ['Unity', 'C#', 'HLSL', 'Git LFS']),
      spec('xr-spatial', 'AR/VR Spatial Engineer', 'Comfortable low-latency XR interactions using OpenXR.', [
        sk('Spatial Interaction & XR', 'design', 4, 5, true, 'Hand tracking, locomotion comfort, and 90fps tuning.'),
      ], ['Unity', 'OpenXR', 'VisionOS / Quest SDK', 'C#']),
    ],
    relatedCareerIds: ['frontend-developer', 'ui-ux-designer', 'mobile-app-developer'],
    responsibilities: ['Prototype core mechanics quickly.', 'Profile CPU/GPU frame drops.', 'Polish tactile audio-visual feedback.'],
    beginnerToAdvancedPath: ['C# & 3D vector math', 'Complete 2 small playable game loops', 'Profiling & shader basics', 'Multiplayer or OpenXR deployment'],
    suggestedProjects: ['Playable 3D puzzle room with pooled particles, sound cues, and profiler report'],
    interviewTopics: ['Quaternion vs Euler angles', 'Eliminating garbage-collection stutter'],
    entryExpectations: 'Ships polished mini-games with clean state transitions and steady framerates.',
    intermediateExpectations: 'Architects scalable gameplay systems, netcode, or custom rendering pipelines.',
  }),
  // Enterprise & Business Technology
  makeRole({
    id: 'solutions-architect',
    title: 'Solutions & Enterprise Architect',
    domainId: 'enterprise-business-tech',
    summary: 'Bridges business requirements and technical platforms across CRM/ERP integrations, APIs, and cloud rollouts.',
    aliases: ['solutions engineer', 'salesforce', 'sap', 'erp', 'crm', 'enterprise architect'],
    requirements: [
      sk('System Architecture', 'architecture', 4, 5, true, 'Integrates SaaS, ERP, identity, and API layers cleanly.'),
      sk('Cloud Fundamentals', 'cloud', 4, 4, true, 'Security, cost estimation, and deployment options.'),
      sk('REST API Design', 'architecture', 3, 4, true, 'Webhooks, sync jobs, and enterprise SSO integration.'),
      sk('SQL & PostgreSQL', 'data', 3, 3, true, 'Data migration validation and reporting schemas.'),
      sk('Technical Communication', 'soft', 5, 5, true, 'Leads discovery calls, demos, and executive architecture reviews.'),
    ],
    preferredSkills: ['Salesforce', 'SAP BTP', 'ServiceNow', 'SAML/OIDC'],
    technologies: ['Salesforce', 'SAP', 'ServiceNow', 'AWS', 'REST APIs', 'OAuth/SAML', 'SQL'],
    concepts: ['Discovery scoping', 'Enterprise SSO', 'Data migration mapping', 'TCO estimation'],
    recommendedCertifications: ['Salesforce Certified Administrator', 'AWS Solutions Architect – Associate'],
    specialisations: [
      spec('ent-sf', 'Salesforce Developer / Architect', 'Apex, Lightning Web Components, and CRM automation.', [
        sk('CRM Automation & Apex', 'tools', 4, 5, true, 'Declarative flows and governor-limit-safe code.'),
      ], ['Salesforce', 'Apex', 'LWC', 'SOQL']),
    ],
    relatedCareerIds: ['cloud-engineer', 'software-architect', 'product-manager'],
    responsibilities: ['Translate business workflows into diagrams.', 'Design safe integration prototypes.', 'Guide enterprise stakeholders through trade-offs.'],
    beginnerToAdvancedPath: ['Solid API/cloud fundamentals', 'Discovery & prototyping demos', 'Enterprise SSO/ERP integrations', 'Multi-year platform strategy'],
    suggestedProjects: ['Reference architecture doc integrating CRM, identity provider, and billing API'],
    interviewTopics: ['Scoping an ambiguous RFP', 'Handling batch vs real-time ERP sync'],
    entryExpectations: 'Explains technical architectures clearly to both engineers and business teams.',
    intermediateExpectations: 'Owns end-to-end enterprise solution designs and complex migrations.',
  }),
  // Product & Technology Management
  makeRole({
    id: 'product-manager',
    title: 'Product Manager (Technical)',
    domainId: 'product-tech-management',
    summary: 'Defines product vision, prioritizes roadmaps with evidence, aligns engineering/design, and measures launch outcomes.',
    aliases: ['pm', 'product manager', 'tpm', 'technical product manager', 'agile'],
    popular: true,
    requirements: [
      sk('Product Thinking', 'architecture', 5, 5, true, 'Prioritization frameworks, scoping MVPs, and user value.'),
      sk('Metric Definition & KPIs', 'data', 4, 5, true, 'Sets clear outcomes, baselines, and guardrail metrics.'),
      sk('UX Research & Discovery', 'design', 3, 4, true, 'Synthesizes customer interviews into real problem statements.'),
      sk('Technical Communication', 'soft', 5, 5, true, 'Writes crisp PRDs, aligns stakeholders, and negotiates trade-offs.'),
      sk('SQL & PostgreSQL', 'data', 2, 3, false, 'Pulls quick self-serve metrics without waiting on queues.'),
    ],
    preferredSkills: ['Experiment Design', 'Jira/Linear', 'API Basics', 'AI Product Evals'],
    technologies: ['Linear', 'Jira', 'Figma', 'Amplitude', 'SQL', 'Notion'],
    concepts: ['PRDs & specs', 'Opportunity sizing', 'RICE prioritization', 'Launch guardrails'],
    recommendedCertifications: ['Pragmatic Institute Foundations (reference)', 'Professional Scrum Product Owner (PSPO I)'],
    specialisations: [
      spec('pm-ai', 'AI Product Manager', 'Evals, model reliability trade-offs, safety, and UX trust.', [
        sk('LLM & Prompt Engineering', 'architecture', 3, 4, true, 'Defines realistic AI eval rubrics and fallbacks.'),
      ], ['Eval Rubrics', 'Amplitude', 'SQL', 'Figma']),
      spec('pm-tpm', 'Technical Program Manager', 'Cross-team dependencies, risk tracking, and delivery execution.', [
        sk('Delivery & Risk Planning', 'architecture', 4, 5, true, 'Coordinates complex launches across orgs.'),
      ], ['Linear', 'Jira', 'Confluence', 'Roadmaps']),
    ],
    relatedCareerIds: ['product-analyst', 'ui-ux-designer', 'solutions-architect'],
    responsibilities: ['Prioritize high-impact user problems.', 'Write crisp specs and success criteria.', 'Evaluate launches honestly against metrics.'],
    beginnerToAdvancedPath: ['Ship small user-facing features or case studies', 'Learn funnel metrics & discovery', 'Own end-to-end PRDs', 'Lead multi-quarter product strategy'],
    suggestedProjects: ['Full PRD & launch metrics plan for improving student onboarding retention'],
    interviewTopics: ['Product teardown and improvement', 'Saying no to stakeholder requests with data'],
    entryExpectations: 'Frames problems clearly, thinks in trade-offs, and communicates concisely.',
    intermediateExpectations: 'Owns product line outcomes end to end with strong engineering partnership.',
  }),
  // Quantum Computing
  makeRole({
    id: 'quantum-algorithm-engineer',
    title: 'Quantum Software & Algorithm Engineer',
    domainId: 'quantum-computing',
    summary: 'Designs and simulates quantum circuits, hybrid variational algorithms, and error-mitigation workflows.',
    aliases: ['quantum', 'qiskit', 'cirq', 'quantum computing', 'qubits'],
    requirements: [
      sk('Python', 'core', 4, 5, true, 'Primary ecosystem for Qiskit, Cirq, and PennyLane.'),
      sk('Statistics & Linear Algebra', 'data', 5, 5, true, 'Hilbert spaces, unitary operators, and measurement stats.'),
      sk('Quantum Circuit Programming', 'core', 4, 5, true, 'Gates, entanglement, transpilation, and noise models.'),
      sk('Testing Fundamentals', 'tools', 3, 3, false, 'Statevector sanity checks and simulator comparisons.'),
      sk('Technical Communication', 'soft', 3, 3, true, 'Explains honest speedup boundaries vs classical baselines.'),
    ],
    preferredSkills: ['Error Correction', 'C++', 'Post-Quantum Crypto'],
    technologies: ['Python', 'Qiskit', 'Cirq', 'PennyLane', 'NumPy', 'SciPy'],
    concepts: ['Superposition & entanglement', 'Circuit depth & noise', 'VQE/QAOA', 'Quantum-classical hybrids'],
    recommendedCertifications: ['IBM Quantum Developer Certification'],
    specialisations: [
      spec('qc-sim', 'Quantum Simulation Engineer', 'Chemistry/optimization circuits benchmarked against classical solvers.', [
        sk('Quantum Circuit Programming', 'core', 4, 5, true, 'Circuit transpilation and noise mitigation.'),
      ], ['Qiskit', 'PennyLane', 'SciPy', 'Python']),
    ],
    relatedCareerIds: ['ai-research-scientist', 'data-scientist'],
    responsibilities: ['Implement and benchmark quantum circuits.', 'Compare honestly against strong classical baselines.', 'Model hardware noise and transpilation depth.'],
    beginnerToAdvancedPath: ['Linear algebra & Python', 'Single/two-qubit circuits in Qiskit', 'Noise models & VQE/Grover', 'Error mitigation research'],
    suggestedProjects: ['Qiskit circuit demo comparing ideal vs noisy simulator outputs'],
    interviewTopics: ['Quantum measurement collapse', 'Why circuit depth limits NISQ devices'],
    entryExpectations: 'Strong linear algebra and working simulation notebooks in Qiskit/Cirq.',
    intermediateExpectations: 'Builds hybrid research pipelines with rigorous classical baselines.',
  }),
  // Financial Technology (FinTech)
  makeRole({
    id: 'fintech-platform-engineer',
    title: 'FinTech & Payments Engineer',
    domainId: 'fintech',
    summary: 'Engineers double-entry ledgers, idempotent payment rails, fraud controls, and PCI-aware financial services.',
    aliases: ['fintech', 'payments', 'banking', 'ledger', 'stripe', 'pci', 'kyc'],
    requirements: [
      sk('SQL & PostgreSQL', 'data', 5, 5, true, 'Strict ACID transactions and immutable double-entry ledgers.'),
      sk('REST API Design', 'architecture', 4, 5, true, 'Idempotency keys, webhooks, and reconciliation APIs.'),
      sk('Authentication & Security', 'security', 4, 5, true, 'PCI scoping, tokenization, and audit logging.'),
      sk('Node.js & Express', 'core', 4, 4, true, 'Reliable backend settlement workers (or Java/Go equivalent).'),
      sk('Testing Fundamentals', 'tools', 4, 4, true, 'Race-condition and decimal-precision test suites.'),
    ],
    preferredSkills: ['Stripe/Adyen APIs', 'ISO 20022', 'Kafka', 'Fraud ML'],
    technologies: ['PostgreSQL', 'Go', 'Node.js', 'TypeScript', 'Stripe API', 'Kafka', 'Docker'],
    concepts: ['Double-entry accounting', 'Idempotency keys', 'Integer minor-unit math', 'Reconciliation'],
    recommendedCertifications: ['PCI-DSS Fundamentals (reference)'],
    specialisations: [
      spec('fin-payments', 'Payments & Ledger Engineer', 'Settlement flows, retries, chargebacks, and ledger consistency.', [
        sk('System Architecture', 'architecture', 4, 5, true, 'Consistent financial state machines.'),
      ], ['PostgreSQL', 'Go', 'Stripe', 'Kafka']),
      spec('fin-fraud', 'Fraud & Risk Analytics Engineer', 'Anomaly rules, velocity checks, and risk scoring.', [
        sk('Machine Learning Fundamentals', 'data', 4, 4, true, 'Low false-positive fraud scoring models.'),
      ], ['Python', 'SQL', 'XGBoost', 'Redis']),
    ],
    relatedCareerIds: ['backend-developer', 'database-engineer', 'data-scientist'],
    responsibilities: ['Prevent duplicate charges and race conditions.', 'Maintain auditable financial ledgers.', 'Reconcile external processor webhooks.'],
    beginnerToAdvancedPath: ['Backend APIs & ACID SQL', 'Integer money math & idempotency', 'Webhook reconciliation & audit logs', 'Distributed clearing & compliance'],
    suggestedProjects: ['Double-entry wallet API with idempotency keys and concurrency tests'],
    interviewTopics: ['Why floats fail for currency', 'Handling duplicate payment webhooks safely'],
    entryExpectations: 'Understands transactions, idempotency, and safe decimal handling.',
    intermediateExpectations: 'Operates compliant, auditable high-volume payment systems.',
  }),
  // Health Technology & Bioinformatics
  makeRole({
    id: 'bioinformatics-healthtech-engineer',
    title: 'HealthTech & Bioinformatics Engineer',
    domainId: 'healthtech-bioinformatics',
    summary: 'Builds clinical data interoperability (FHIR/HL7), genomic pipelines, and privacy-first healthcare software.',
    aliases: ['healthtech', 'bioinformatics', 'fhir', 'hl7', 'genomics', 'hipaa'],
    requirements: [
      sk('Python', 'core', 4, 5, true, 'Bioinformatics pipelines, data cleaning, and ML workflows.'),
      sk('SQL & PostgreSQL', 'data', 4, 4, true, 'Structured clinical cohorts and longitudinal records.'),
      sk('Statistics & Probability', 'data', 4, 4, true, 'Biostatistics, sensitivity/specificity, and confounding.'),
      sk('Authentication & Security', 'security', 4, 4, true, 'PHI privacy isolation, audit trails, and least privilege.'),
      sk('Technical Communication', 'soft', 4, 4, true, 'Collaborates clearly with clinicians and scientists.'),
    ],
    preferredSkills: ['HL7 FHIR', 'Nextflow', 'Bioconductor', 'Docker'],
    technologies: ['Python', 'R', 'SQL', 'Nextflow', 'HL7 FHIR', 'Docker', 'AWS'],
    concepts: ['HIPAA/PHI isolation', 'Clinical sensitivity vs specificity', 'Reproducible pipelines', 'Interoperability'],
    recommendedCertifications: ['HL7 FHIR Fundamentals (reference)'],
    specialisations: [
      spec('ht-fhir', 'Clinical Interoperability Engineer', 'FHIR APIs, EHR sync, and healthcare compliance.', [
        sk('REST API Design', 'architecture', 4, 5, true, 'FHIR resource modeling and consent scopes.'),
      ], ['HL7 FHIR', 'TypeScript', 'PostgreSQL', 'OAuth SMART']),
      spec('ht-genomics', 'Genomics Pipeline Engineer', 'Reproducible sequencing workflows with Nextflow/Docker.', [
        sk('Data Wrangling & SQL', 'data', 4, 5, true, 'Quality control and variant analysis workflows.'),
      ], ['Python', 'Nextflow', 'Docker', 'Linux']),
    ],
    relatedCareerIds: ['data-engineer', 'data-scientist', 'ai-ml-engineer'],
    responsibilities: ['Build reproducible biological/clinical pipelines.', 'Protect sensitive health data strictly.', 'Document data provenance transparently.'],
    beginnerToAdvancedPath: ['Python/SQL & stats', 'Containerized analysis pipelines', 'FHIR or genomic workflows', 'Clinical validation & compliance'],
    suggestedProjects: ['Synthetic FHIR patient summary dashboard with strict role separation'],
    interviewTopics: ['Handling false positives in screening models', 'PHI audit logging best practices'],
    entryExpectations: 'Strong Python/data foundations with respect for privacy and validation.',
    intermediateExpectations: 'Ships audited clinical pipelines and interoperable health platforms.',
  }),
  // Computer Engineering & Hardware
  makeRole({
    id: 'hardware-rtl-engineer',
    title: 'Computer Hardware & RTL Engineer',
    domainId: 'computer-hardware',
    summary: 'Designs and verifies digital logic, FPGA prototypes, ASIC blocks, and hardware-software interfaces.',
    aliases: ['vlsi', 'fpga', 'rtl', 'verilog', 'systemverilog', 'asic', 'pcb', 'hardware'],
    requirements: [
      sk('Digital Logic & Verilog/SV', 'core', 4, 5, true, 'Combinational/sequential design and timing closure.'),
      sk('Hardware Verification', 'tools', 4, 5, true, 'Simulation testbenches, assertions, and coverage.'),
      sk('C / C++ & Firmware', 'core', 3, 4, true, 'Low-level bring-up and hardware drivers.'),
      sk('Python', 'core', 3, 3, false, 'Automation scripts and regression runners.'),
      sk('Linux & CLI', 'tools', 3, 3, true, 'EDA toolchains and build flows.'),
    ],
    preferredSkills: ['UVM', 'KiCad PCB', 'RISC-V'],
    technologies: ['SystemVerilog', 'Verilog', 'VHDL', 'Python', 'C', 'Vivado', 'Verilator', 'KiCad'],
    concepts: ['Setup/hold timing', 'Clock domain crossing', 'FSM design', 'Pipelining'],
    recommendedCertifications: ['AMD/Xilinx FPGA Fundamentals (reference)'],
    specialisations: [
      spec('hw-fpga', 'FPGA Design Engineer', 'RTL synthesis, timing closure, and hardware bring-up.', [
        sk('Digital Logic & Verilog/SV', 'core', 5, 5, true, 'Synthesis-safe pipelined datapaths.'),
      ], ['SystemVerilog', 'Vivado', 'Verilator', 'Python']),
      spec('hw-verif', 'Design Verification (DV) Engineer', 'Constrained-random testbenches and functional coverage.', [
        sk('Hardware Verification', 'tools', 5, 5, true, 'Scoreboards, assertions, and edge-case closure.'),
      ], ['SystemVerilog', 'UVM', 'Python', 'Verilator']),
    ],
    relatedCareerIds: ['robotics-embedded-engineer', 'autonomous-systems-engineer'],
    responsibilities: ['Author clean, synthesizable RTL.', 'Close functional coverage in simulation.', 'Debug timing and board bring-up issues.'],
    beginnerToAdvancedPath: ['Boolean logic & FSMs', 'Verilog simulation with Verilator', 'FPGA synthesis & timing', 'UVM / SoC architecture'],
    suggestedProjects: ['Simple pipelined RISC-V ALU + testbench in Verilator'],
    interviewTopics: ['Setup vs hold violations', 'Synchronizing signals across clock domains'],
    entryExpectations: 'Clean Verilog FSMs verified with self-checking testbenches.',
    intermediateExpectations: 'Owns RTL subsystem design, timing closure, and verification sign-off.',
  }),
  // Autonomous Systems & Automotive
  makeRole({
    id: 'autonomous-systems-engineer',
    title: 'Autonomous Systems & Automotive Engineer',
    domainId: 'autonomous-automotive',
    summary: 'Develops perception, localization, planning, and safety-critical embedded software for vehicles and drones.',
    aliases: ['adas', 'self-driving', 'autonomous', 'lidar', 'slam', 'autosar', 'ev'],
    requirements: [
      sk('C / C++ & Firmware', 'core', 4, 5, true, 'High-performance real-time perception and planning nodes.'),
      sk('Python', 'core', 4, 4, true, 'Model training, simulation scripts, and log replay.'),
      sk('Statistics & Linear Algebra', 'data', 4, 5, true, 'Coordinate transforms, Kalman filters, and SLAM.'),
      sk('ROS 2 & Simulation', 'tools', 4, 4, true, 'Sensor integration and scenario replay.'),
      sk('Testing Fundamentals', 'tools', 4, 4, true, 'Safety-critical regression and closed-loop simulation.'),
    ],
    preferredSkills: ['CUDA', 'CAN Bus / AUTOSAR', 'LiDAR Point Clouds'],
    technologies: ['C++', 'Python', 'ROS 2', 'OpenCV', 'PyTorch', 'CAN Bus', 'Gazebo'],
    concepts: ['SLAM & localization', 'Sensor fusion', 'Motion planning', 'ISO 26262 safety awareness'],
    recommendedCertifications: ['Self-Driving / Robotics Nanodegree (reference)'],
    specialisations: [
      spec('auto-perc', 'Perception Engineer', 'Camera/LiDAR 3D detection and multi-object tracking.', [
        sk('Deep Learning & PyTorch', 'core', 4, 5, true, 'Real-time 3D/2D inference pipelines.'),
      ], ['PyTorch', 'OpenCV', 'C++', 'CUDA', 'ROS 2']),
      spec('auto-plan', 'Localization & Planning Engineer', 'SLAM, state estimation, and collision-free trajectories.', [
        sk('Statistics & Linear Algebra', 'data', 5, 5, true, 'EKF, graph optimization, and kinematics.'),
      ], ['C++', 'Eigen', 'ROS 2', 'Python']),
    ],
    relatedCareerIds: ['robotics-embedded-engineer', 'ai-ml-engineer', 'hardware-rtl-engineer'],
    responsibilities: ['Fuse noisy sensor streams reliably.', 'Validate safety regressions in simulation.', 'Optimize real-time latency budgets.'],
    beginnerToAdvancedPath: ['C++ & linear algebra', '2D Kalman filter & OpenCV', 'ROS 2 simulation replay', 'Sensor fusion & safety validation'],
    suggestedProjects: ['Simulated 2D Extended Kalman Filter fusing odometry + noisy GPS'],
    interviewTopics: ['EKF prediction vs update step', 'Handling sensor dropouts safely'],
    entryExpectations: 'Solid C++/Python math and simulation-based sensor projects.',
    intermediateExpectations: 'Delivers latency-bounded perception or planning stacks with safety validation.',
  }),
  // Digital Marketing & MarTech
  makeRole({
    id: 'martech-specialist',
    title: 'MarTech & Growth Engineer',
    domainId: 'digital-marketing-martech',
    summary: 'Combines SEO/SEM technical craft, analytics instrumentation, CRM automation, and conversion experiments.',
    aliases: ['martech', 'digital marketing', 'seo', 'sem', 'growth', 'cro', 'ga4', 'hubspot'],
    requirements: [
      sk('Metric Definition & KPIs', 'data', 4, 5, true, 'CAC, LTV, attribution models, and conversion funnels.'),
      sk('Data Visualization', 'design', 3, 4, true, 'Channel performance dashboards and cohort memos.'),
      sk('HTML & CSS', 'core', 3, 3, false, 'Landing page tests, structured schema markup, and technical SEO.'),
      sk('Experiment Design', 'data', 4, 4, true, 'A/B testing headlines, flows, and onboarding steps.'),
      sk('Technical Communication', 'soft', 4, 5, true, 'Clear messaging, stakeholder alignment, and experiment readouts.'),
    ],
    preferredSkills: ['SQL', 'GA4', 'Tag Manager', 'HubSpot/CRM APIs'],
    technologies: ['GA4', 'Google Tag Manager', 'Looker Studio', 'HubSpot', 'SQL', 'Webflow', 'Ahrefs'],
    concepts: ['Technical SEO', 'Funnel attribution', 'CRO testing', 'Lifecycle automation'],
    recommendedCertifications: ['Google Analytics Certification', 'HubSpot Marketing Software Certification'],
    specialisations: [
      spec('mkt-seo', 'Technical SEO & Web Growth', 'Core Web Vitals, crawlability, schema markup, and content ops.', [
        sk('Web Performance', 'architecture', 3, 4, true, 'Speed, indexing, and structured data audits.'),
      ], ['Search Console', 'Lighthouse', 'Ahrefs', 'HTML/Schema']),
      spec('mkt-ops', 'Marketing Ops & Analytics', 'Event tracking, CRM sync, and multi-touch attribution.', [
        sk('SQL & PostgreSQL', 'data', 3, 4, true, 'Joining ad spend with downstream revenue cohorts.'),
      ], ['GA4', 'HubSpot', 'SQL', 'Looker Studio', 'GTM']),
    ],
    relatedCareerIds: ['data-analyst', 'product-analyst', 'ui-ux-designer'],
    responsibilities: ['Audit tracking accuracy across funnels.', 'Run disciplined CRO experiments.', 'Automate CRM segmentation and reporting.'],
    beginnerToAdvancedPath: ['Analytics basics & funnel math', 'GA4/GTM tracking plans', 'Technical SEO + CRO tests', 'SQL attribution & lifecycle automation'],
    suggestedProjects: ['Tracking plan + Looker dashboard measuring simulated organic-to-signup funnel'],
    interviewTopics: ['First-touch vs last-touch attribution limits', 'Diagnosing a sudden organic traffic drop'],
    entryExpectations: 'Understands clean analytics tagging, SEO hygiene, and structured testing.',
    intermediateExpectations: 'Owns measurable acquisition/retention systems across product and marketing.',
  }),
];

export const ENRICHED_CURATED_CAREERS: CareerProfile[] = [
  ...CURATED_CAREERS.map((c) => {
    const overlay = EXISTING_OVERLAYS[c.id];
    if (!overlay) return c;
    return {
      ...c,
      ...overlay,
    };
  }),
  ...NEW_DOMAIN_ROLES,
];

export const POPULAR_CAREER_IDS: string[] = ENRICHED_CURATED_CAREERS.filter((c) => c.popular).map(
  (c) => c.id
);

/**
 * Deterministically merges a career's baseline curated requirements with the selected
 * specialisation's focus skills and technology hints WITHOUT mutating the baseline object.
 */
export function resolveCareerProfile(
  baseCareer: CareerProfile,
  specialisationId?: string,
  selectedTechnologies?: string[],
  experienceTier?: CareerExperienceTier
): CareerProfile {
  if (!specialisationId && (!selectedTechnologies || selectedTechnologies.length === 0) && !experienceTier) {
    return baseCareer;
  }

  const chosenSpec = specialisationId
    ? baseCareer.specialisations?.find((s) => s.id === specialisationId)
    : undefined;

  const mergedReqsMap = new Map<string, CareerSkillRequirement>();
  for (const r of baseCareer.requirements) {
    mergedReqsMap.set(normalizeSkillName(r.canonicalName || r.skill).toLowerCase(), { ...r });
  }

  if (chosenSpec) {
    for (const fs of chosenSpec.focusSkills) {
      const key = normalizeSkillName(fs.canonicalName || fs.skill).toLowerCase();
      const existing = mergedReqsMap.get(key);
      if (existing) {
        // Strengthen target level/weight when explicitly emphasized by specialisation
        mergedReqsMap.set(key, {
          ...existing,
          requiredLevel: Math.max(existing.requiredLevel, fs.requiredLevel) as SkillProficiency,
          weight: Math.max(existing.weight, fs.weight),
          isCore: existing.isCore || fs.isCore,
          rationale: fs.rationale || existing.rationale,
        });
      } else {
        mergedReqsMap.set(key, { ...fs });
      }
    }
  }

  // Adjust requirement target subtly for Student/Beginner vs Advanced ONLY as transparent tier scaling
  const tierOffset =
    experienceTier === 'beginner'
      ? -1
      : experienceTier === 'advanced'
        ? 1
        : 0;

  const finalReqs = Array.from(mergedReqsMap.values()).map((r) => {
    if (tierOffset === 0) return r;
    const adjusted = Math.max(1, Math.min(5, r.requiredLevel + tierOffset)) as SkillProficiency;
    return { ...r, requiredLevel: adjusted };
  });

  const combinedTech = Array.from(
    new Set([
      ...(chosenSpec?.technologies || []),
      ...(baseCareer.technologies || []),
      ...(selectedTechnologies || []),
    ])
  );

  return {
    ...baseCareer,
    specialisationId: chosenSpec?.id,
    specialisationName: chosenSpec?.name,
    summary: chosenSpec ? `${chosenSpec.summary} (${baseCareer.title} track)` : baseCareer.summary,
    requirements: finalReqs,
    technologies: combinedTech,
    recommendedCertifications: Array.from(
      new Set([...(chosenSpec?.recommendedCertifications || []), ...(baseCareer.recommendedCertifications || [])])
    ),
    suggestedProjects: Array.from(
      new Set([...(chosenSpec?.suggestedProjects || []), ...baseCareer.suggestedProjects])
    ),
  };
}

export interface CareerSearchFilters {
  query?: string;
  domainId?: string;
  category?: string;
  technology?: string;
  specialisation?: string;
}

export function searchCareers(
  careers: CareerProfile[],
  filters: CareerSearchFilters
): CareerProfile[] {
  const q = (filters.query || '').trim().toLowerCase();
  const techFilter = (filters.technology || '').trim().toLowerCase();
  const specFilter = (filters.specialisation || '').trim().toLowerCase();

  return careers.filter((c) => {
    const domainObj = getDomainById(c.domainId);
    if (filters.domainId && filters.domainId !== 'All' && c.domainId !== filters.domainId) {
      return false;
    }
    if (filters.category && filters.category !== 'All' && domainObj?.category !== filters.category) {
      return false;
    }
    if (techFilter && techFilter !== 'all') {
      const hasTech =
        c.technologies?.some((t) => t.toLowerCase().includes(techFilter)) ||
        c.requirements.some((r) => r.skill.toLowerCase().includes(techFilter)) ||
        c.specialisations?.some((s) => s.technologies.some((t) => t.toLowerCase().includes(techFilter)));
      if (!hasTech) return false;
    }
    if (specFilter && specFilter !== 'all') {
      const hasSpec = c.specialisations?.some((s) => s.name.toLowerCase().includes(specFilter));
      if (!hasSpec) return false;
    }
    if (!q) return true;

    const terms = q.split(/\s+/).filter(Boolean);
    const haystack = [
      c.title,
      c.domain,
      c.summary,
      ...(c.aliases || []),
      ...(domainObj?.aliases || []),
      ...(c.technologies || []),
      ...(c.preferredSkills || []),
      ...(c.concepts || []),
      ...c.requirements.map((r) => `${r.skill} ${r.canonicalName}`),
      ...(c.specialisations || []).flatMap((s) => [s.name, s.summary, ...s.technologies]),
    ]
      .join(' ')
      .toLowerCase();

    return terms.every((term) => haystack.includes(term));
  });
}

export function getAllAvailableTechnologies(careers: CareerProfile[]): string[] {
  const counts = new Map<string, number>();
  for (const c of careers) {
    for (const t of c.technologies || []) {
      counts.set(t, (counts.get(t) || 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 40)
    .map(([name]) => name);
}

export { CAREER_DOMAINS };
