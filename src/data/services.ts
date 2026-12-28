export interface ServiceItem {
  id: string;
  index: string;
  title: string;
  shortTitle: string;
  discipline: string;
  headline: string;
  description: string;
  deliverables: string[];
  stack: string[];
  architectureNodes: { label: string; sub: string }[];
  relatedProjectIds: string[];
}

export const servicesData: ServiceItem[] = [
  {
    id: 'web-development',
    index: '01',
    title: 'Website Development',
    shortTitle: 'Web Dev',
    discipline: 'FRONTEND · FULL-STACK ARCHITECTURE',
    headline: 'Responsive, accessible web interfaces engineered with clean component systems.',
    description:
      'Building fast, structured web applications using semantic HTML5, modern CSS, React, TypeScript, and Tailwind CSS. Focus on mobile-first usability, clear information hierarchy, and defensive input validation patterns drawn from hands-on web security labs.',
    deliverables: [
      'Responsive multi-viewport layouts (320px to desktop)',
      'Reusable React & TypeScript UI component libraries',
      'Accessible keyboard navigation & semantic markup',
      'Client-side performance & bundle optimization'
    ],
    stack: ['React', 'TypeScript', 'HTML5', 'Tailwind CSS', 'Vite'],
    architectureNodes: [
      { label: 'Markup', sub: 'Semantic HTML' },
      { label: 'Components', sub: 'React / TS' },
      { label: 'Styling', sub: 'Tailwind Tokens' },
      { label: 'Hardening', sub: 'Input Safety' }
    ],
    relatedProjectIds: ['hr-recruitment-suite', 'web-sec-testing']
  },
  {
    id: 'mobile-development',
    index: '02',
    title: 'Mobile Application Development',
    shortTitle: 'Mobile Apps',
    discipline: 'ANDROID · CLIENT ARCHITECTURE',
    headline: 'Structured mobile experiences built for clarity, touch ergonomics, and API sync.',
    description:
      'Developing Android and mobile-first application layouts using Java/Kotlin fundamentals, XML layouts, and clean client-server API patterns. Focused on reliable screen navigation, legible typography, and smooth state handling across compact devices.',
    deliverables: [
      'Native Android layout & screen flow implementation',
      'REST API client integration & error handling',
      'Touch-friendly UI ergonomics & compact state views',
      'Cross-device responsive layout verification'
    ],
    stack: ['Android', 'Java / Kotlin Basics', 'XML Layouts', 'REST Clients', 'Git'],
    architectureNodes: [
      { label: 'UI Layer', sub: 'XML / Touch' },
      { label: 'State', sub: 'Screen Logic' },
      { label: 'Client', sub: 'HTTP / JSON' },
      { label: 'Validation', sub: 'Safe Parsing' }
    ],
    relatedProjectIds: ['rda-lorrybook']
  },
  {
    id: 'custom-software',
    index: '03',
    title: 'Custom Software',
    shortTitle: 'Custom Software',
    discipline: 'SYSTEMS · DATA MODELING',
    headline: 'Purpose-built software tools, internal platforms, and structured data workflows.',
    description:
      'Designing modular backend services, database schemas, and desktop/CLI applications around real operational problems. Emphasis on readable, maintainable Python and TypeScript architectures with clear separation of concerns and honest documentation.',
    deliverables: [
      'Relational & document database schema modeling',
      'Modular backend architecture in Python & Node.js',
      'Role-based workflow logic & stage-gate pipelines',
      'Maintainable codebases with structured docs'
    ],
    stack: ['Python', 'FastAPI', 'PostgreSQL', 'SQLite', 'Node.js'],
    architectureNodes: [
      { label: 'Domain', sub: 'Data Schema' },
      { label: 'Core', sub: 'Service Logic' },
      { label: 'Storage', sub: 'SQL / JSON' },
      { label: 'Review', sub: 'Audit Trails' }
    ],
    relatedProjectIds: ['rda-lorrybook', 'hr-recruitment-suite', 'recall-ai']
  },
  {
    id: 'automation',
    index: '04',
    title: 'Automation',
    shortTitle: 'Automation',
    discipline: 'SCRIPTING · SECURITY TOOLING',
    headline: 'Repeatable Python scripts for log triage, data parsing, and operational hygiene.',
    description:
      'Eliminating error-prone manual routines with lightweight, headless Python automation scripts. Built from practical Cybernaut internship work handling regex log parsing, file I/O processing, structured CSV/JSON reporting, and scheduled CLI execution.',
    deliverables: [
      'Server log parsing & anomaly threshold scripts',
      'Document extraction & structured data normalization',
      'Automated JSON / CSV reporting pipelines',
      'Headless CLI utilities suited for scheduled runs'
    ],
    stack: ['Python 3', 'Regex Engine', 'Linux / Bash', 'JSON / CSV', 'GitHub Actions'],
    architectureNodes: [
      { label: 'Ingest', sub: 'Logs / Files' },
      { label: 'Parse', sub: 'Regex Rules' },
      { label: 'Detect', sub: 'Thresholds' },
      { label: 'Report', sub: 'JSON / CSV' }
    ],
    relatedProjectIds: ['python-security-automation', 'ctf-challenge-practice']
  },
  {
    id: 'api-integrations',
    index: '05',
    title: 'API Integrations',
    shortTitle: 'API Integrations',
    discipline: 'BACKEND · CONTRACT DESIGN',
    headline: 'Clean RESTful endpoints, third-party connections, and defensive payload boundaries.',
    description:
      'Connecting frontend apps, data pipelines, and AI workflows through predictable REST API contracts. Grounded in request schema validation, sanitized input boundaries, authentication patterns, and thorough Postman/HTTP inspection testing.',
    deliverables: [
      'REST API endpoint design with FastAPI / Express',
      'Schema validation & defensive payload sanitization',
      'Third-party & LLM/OpenAI API workflow wiring',
      'Endpoint testing, status handling & documentation'
    ],
    stack: ['REST APIs', 'FastAPI', 'Express', 'JSON Schema', 'Postman'],
    architectureNodes: [
      { label: 'Request', sub: 'Auth & Headers' },
      { label: 'Validate', sub: 'Schema Gate' },
      { label: 'Route', sub: 'Service Call' },
      { label: 'Response', sub: 'Safe Payload' }
    ],
    relatedProjectIds: ['rda-lorrybook', 'recall-ai', 'web-sec-testing']
  }
];
