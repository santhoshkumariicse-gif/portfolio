import { projectsData } from './projects';
import { ProjectItem } from '../types';

export type CaseStudyLayout =
  | 'dispatch'    // Horizontal split telemetry sheet
  | 'pipeline'    // Vertical numbered manifest
  | 'retrieval'   // Asymmetric serif monograph
  | 'audit'       // Security matrix dossier
  | 'terminal'    // Log-stream engineering brief
  | 'lab';        // Compact field-notes layout

export interface ProjectCaseStudy extends ProjectItem {
  shortName: string;
  objective: string;
  yearTag: string;
  layoutVariant: CaseStudyLayout;
  primaryImage: string;
  secondaryImage: string;
  imageAlt: string;
  imageCaption: string;
  architectureStages: {
    code: string;
    name: string;
    detail: string;
    tech: string;
  }[];
  metricsLabel: string;
}

const baseUrl = import.meta.env.BASE_URL || '/';
export const resolveAsset = (path: string) => `${baseUrl}${path.replace(/^\//, '')}`;

interface Enrichment {
  shortName: string;
  objective: string;
  yearTag: string;
  layoutVariant: CaseStudyLayout;
  primaryImage: string;
  secondaryImage: string;
  imageAlt: string;
  imageCaption: string;
  architectureStages: { code: string; name: string; detail: string; tech: string }[];
  metricsLabel: string;
}

const ENRICHMENTS: Record<string, Enrichment> = {
  'rda-lorrybook': {
    shortName: 'LorryBook / RDA',
    objective:
      'Replace fragmented phone-based freight dispatching with a structured, geofence-aware booking and proof-of-delivery workflow.',
    yearTag: 'PROTOTYPE · LOGISTICS',
    layoutVariant: 'dispatch',
    primaryImage: 'assets/portfolio/billboards/km4a-lorrybook-telemetry.jpg',
    secondaryImage: 'assets/projects/systems-lab-optical-bus.jpg',
    imageAlt: 'LorryBook / RDA fleet dispatch telemetry preview',
    imageCaption: 'Dispatch queue state model & geofenced driver check-in schematic.',
    architectureStages: [
      { code: 'ST_01', name: 'Gate In', detail: 'Driver check-in triggered inside configured zone boundaries.', tech: 'Leaflet / Geofencing' },
      { code: 'ST_02', name: 'Availability Queue', detail: 'Indexed standby pool tracking vehicle & driver readiness.', tech: 'PostgreSQL' },
      { code: 'ST_03', name: 'Role-Gated Dispatch', detail: 'Operator route assignment validated via REST contracts.', tech: 'FastAPI' },
      { code: 'ST_04', name: 'POD Reconciliation', detail: 'Digital delivery confirmation linked to trip logs.', tech: 'REST APIs' }
    ],
    metricsLabel: '4-STAGE DISPATCH MODEL'
  },
  'hr-recruitment-suite': {
    shortName: 'NexusATS',
    objective:
      'Streamline high-volume technical resume screening while introducing blind identifier masking and structured stage-gate triage.',
    yearTag: 'IN DEV · AUTOMATION',
    layoutVariant: 'pipeline',
    primaryImage: 'assets/portfolio/billboards/km4b-nexusats-telemetry.jpg',
    secondaryImage: 'assets/backgrounds/curved-workstation-reference.jpg',
    imageAlt: 'NexusATS recruitment parsing pipeline preview',
    imageCaption: 'Candidate ingestion, PII sanitization, and structured evaluation workflow.',
    architectureStages: [
      { code: 'ST_01', name: 'Schema Ingest', detail: 'Validate uploaded candidate payloads against explicit structure.', tech: 'JSON Schema' },
      { code: 'ST_02', name: 'Taxonomy Parse', detail: 'Extract structured technical skill tokens from raw resume text.', tech: 'Python / Regex' },
      { code: 'ST_03', name: 'Blind Masking', detail: 'Strip identifying personal headers before initial review.', tech: 'Python Filter' },
      { code: 'ST_04', name: 'Stage-Gate UI', detail: 'Track review transitions cleanly in a responsive triage board.', tech: 'FastAPI / SQLite' }
    ],
    metricsLabel: 'BLIND TRIAGE PIPELINE'
  },
  'recall-ai': {
    shortName: 'Recall AI',
    objective:
      'Explore offline semantic retrieval so unstructured study notes and technical documents can be queried by concept rather than exact keyword.',
    yearTag: 'HACKATHON · RETRIEVAL',
    layoutVariant: 'retrieval',
    primaryImage: 'assets/portfolio/billboards/km4c-recallai-telemetry.jpg',
    secondaryImage: 'assets/projects/ai-brain-neural-architecture.jpg',
    imageAlt: 'Recall AI contextual retrieval architecture preview',
    imageCaption: 'Local semantic chunking and vector similarity lookup prototype.',
    architectureStages: [
      { code: 'ST_01', name: 'Tokenize & Window', detail: 'Split documents into overlapping semantic chunks for recall.', tech: 'Python' },
      { code: 'ST_02', name: 'Vector Index', detail: 'Represent chunk meaning numerically inside a local store.', tech: 'Embeddings' },
      { code: 'ST_03', name: 'Context Lookup', detail: 'Retrieve most relevant passages matching query intent.', tech: 'Similarity Search' },
      { code: 'ST_04', name: 'Reference Output', detail: 'Surface grounded excerpts from local JSON document store.', tech: 'JSON Storage' }
    ],
    metricsLabel: 'OFFLINE RAG PROTOTYPE'
  },
  'web-sec-testing': {
    shortName: 'Web Sec Audits',
    objective:
      'Study real-world OWASP Top 10 attack surfaces in authorized labs to translate findings directly into safer web engineering practices.',
    yearTag: 'LABS · DEFENSIVE SEC',
    layoutVariant: 'audit',
    primaryImage: 'assets/cybersecurity/cyber-soc-threat-command.jpg',
    secondaryImage: 'assets/backgrounds/jarvis-holographic-lab.jpg',
    imageAlt: 'Web application security assessment lab preview',
    imageCaption: 'Controlled lab inspection covering SQLi, XSS, and parameter hygiene.',
    architectureStages: [
      { code: 'ST_01', name: 'Authorized Scope', detail: 'Target DVWA & PortSwigger Web Security Academy sandboxes.', tech: 'Lab Sandboxes' },
      { code: 'ST_02', name: 'HTTP Interception', detail: 'Inspect request parameters, cookies, and session boundaries.', tech: 'Burp Suite / ZAP' },
      { code: 'ST_03', name: 'Flaw Reproduction', detail: 'Verify SQL injection, reflected/stored XSS, and CSRF vectors.', tech: 'OWASP Top 10' },
      { code: 'ST_04', name: 'Defensive Fix', detail: 'Document parameterized queries and strict input sanitization.', tech: 'Python / SQL' }
    ],
    metricsLabel: 'OWASP TOP 10 LABS'
  },
  'python-security-automation': {
    shortName: 'Python Log Tooling',
    objective:
      'Automate repetitive authentication log inspection and anomaly reporting using maintainable, headless Python scripts.',
    yearTag: 'COMPLETED · TOOLING',
    layoutVariant: 'terminal',
    primaryImage: 'assets/ai-interface/san-ai-keynote-telemetry.jpg',
    secondaryImage: 'assets/cybersecurity/cyber-soc-threat-command.jpg',
    imageAlt: 'Python security log parsing automation preview',
    imageCaption: 'Regex-driven syslog classification and JSON/CSV export routines.',
    architectureStages: [
      { code: 'ST_01', name: 'Log Ingestion', detail: 'Stream raw syslog and auth records with safe file handling.', tech: 'Python File I/O' },
      { code: 'ST_02', name: 'Event Classification', detail: 'Extract IPs, timestamps, and auth statuses via patterns.', tech: 'Regex Engine' },
      { code: 'ST_03', name: 'Threshold Checks', detail: 'Flag repeated failed login probes exceeding safe limits.', tech: 'CLI Automation' },
      { code: 'ST_04', name: 'Daily Export', detail: 'Emit structured operational reports ready for scheduled jobs.', tech: 'JSON / CSV' }
    ],
    metricsLabel: 'INTERNSHIP DELIVERABLE'
  },
  'ctf-challenge-practice': {
    shortName: 'CTF & Crypto Labs',
    objective:
      'Sharpen practical security reasoning, network packet analysis, and decoding speed through collaborative CTF challenges.',
    yearTag: 'CLUB · RECON & CRYPTO',
    layoutVariant: 'lab',
    primaryImage: 'assets/ai-interface/san-ai-crimson-hud-reference.jpg',
    secondaryImage: 'assets/ai-interface/avatar-wireframe-diagnostics.jpg',
    imageAlt: 'CTF challenge practice and cryptography lab preview',
    imageCaption: 'Packet capture analysis, encoding inspection, and club writeups.',
    architectureStages: [
      { code: 'ST_01', name: 'Service Recon', detail: 'Map open ports and exposed lab services systematically.', tech: 'Nmap / Linux CLI' },
      { code: 'ST_02', name: 'Packet Capture', detail: 'Trace HTTP payloads and protocol anomalies in pcaps.', tech: 'Wireshark' },
      { code: 'ST_03', name: 'Cipher Decoding', detail: 'Unwrap layered Base64/XOR and classical challenge encodings.', tech: 'Python / CLI' },
      { code: 'ST_04', name: 'Team Writeups', detail: 'Document reproducible reasoning and takeaways for club peers.', tech: 'Markdown Notes' }
    ],
    metricsLabel: 'CYBERSECURITY CLUB'
  }
};

export const projectCaseStudies: ProjectCaseStudy[] = [...projectsData]
  .sort((a, b) => a.order - b.order)
  .map((project) => {
    const enrich = ENRICHMENTS[project.id] || ENRICHMENTS['rda-lorrybook'];
    return {
      ...project,
      ...enrich
    };
  });
