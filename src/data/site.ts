export type DiagramNode = {
  id: string;
  label: string;
  role: string;
};

export type Project = {
  slug: string;
  index: string;
  placeholder: true;
  title: string;
  shortTitle: string;
  category: string;
  focus: string;
  summary: string;
  note: string;
  blueprintSummary: string;
  stateFlow: string[];
  diagramNodes: DiagramNode[];
  architecture: {
    label: string;
    detail: string;
  }[];
  contract: string[];
  deliverableSlots: string[];
  tone: [number, number, number];
};

export type TopologyLayer = {
  id: string;
  code: string;
  title: string;
  zone: string;
  summary: string;
  diagramLabel: string;
  diagramPath: string[];
  principles: string[];
};

export const site = {
  brand: 'fidzpolio',
  monogram: 'FP',
  owner: 'Hafidz Ramadhan',
  role: 'Full-stack & DevOps Engineer',
  url: 'http://localhost:3000',
  siteUrl: 'http://localhost:3000',
  title: 'Hafidz Ramadhan | Full-stack & DevOps',
  description:
    'Hafidz Ramadhan’s portfolio exploring web development, self-hosted systems, and interactive experiments.',
  emailPlaceholder: 'halo@hafidzramadhan.studio',
  emailPlaceholderNote:
    'Local placeholder. Replace it with an official contact channel before deployment.',
  statusLine: 'Local Concept Edition · Structured Slots',
  coordLine: 'JAKARTA UTC+7 · LOCAL',
  colophon: 'Web Architecture: Next.js · OGL · GSAP · Lenis',
};

export const navLinks = [
  { href: '/#karya', label: 'Work', code: '01' },
  { href: '/#topologi', label: 'Topology', code: '02' },
  { href: '/#dunia-piksel', label: 'Pixel World', code: '03' },
  { href: '/about/', label: 'About', code: '04' },
];

export const heroContent = {
  eyebrow: 'LAYER 00 // CONCEPTUAL TELEMETRY FRAME',
  telemetryTags: [
    'LOCAL EDITION v2',
    'WEB SYSTEMS · SERVERS · PIXELS',
    'STATUS: OPEN CONCEPT',
  ],
  headlinePrefix: 'HAFIDZ',
  headlineSuffix: 'RAMADHAN',
  roleLead: 'Full-stack Web, Personal Server Architecture,',
  roleAccent: '& Interactive Pixel Worlds.',
  lead:
    'Building considered web interfaces, shaping clear boundaries for a four-layer home server, and exploring canvas-based 2D pixel experiments.',
  ctaPrimary: { label: 'Explore the work', href: '#karya' },
  ctaSecondary: { label: 'Enter Silicon Bay 03', href: '#dunia-piksel' },
  pillars: [
    {
      index: '01',
      title: 'Fullstack Web & API',
      href: '#karya',
      tag: 'WORK SLOT',
    },
    {
      index: '02',
      title: 'Home Server Topology',
      href: '#topologi',
      tag: 'CONCEPTUAL · 4 LAYERS',
    },
    {
      index: '03',
      title: 'Pixel World Lab',
      href: '#dunia-piksel',
      tag: '320×180 CANVAS',
    },
  ],
};

export const projects: Project[] = [
  {
    slug: 'platform-web-terpadu',
    index: '01',
    placeholder: true,
    title: 'Integrated Web Platform',
    shortTitle: 'Web Platform',
    category: 'Placeholder · Full-stack',
    focus: 'Full-stack Architecture & Interfaces',
    summary:
      'An end-to-end web app case study framework separating public routes, API schema validation, and UI transitions without layout shifts.',
    note:
      'An open slot for a product name, original screenshots, and source code links.',
    blueprintSummary: 'A map of interface contracts to typed data endpoints.',
    stateFlow: ['UI Client', 'Schema Validation', 'API Route', 'Local Store'],
    diagramNodes: [
      { id: 'UI', label: 'UI & Transition Layer', role: 'App Router' },
      { id: 'API', label: 'JSON Contract Gateway', role: 'Strictly Typed' },
      { id: 'DB', label: 'Structured Persistence', role: 'Placeholder Store' },
    ],
    architecture: [
      {
        label: 'Interface Layer',
        detail:
          'App Router navigation with stable typography and interactive targets at least 44 px wide.',
      },
      {
        label: 'API & State Contracts',
        detail:
          'A standardized data exchange schema so every state mutation can be inspected.',
      },
      {
        label: 'Integration Readiness',
        detail:
          'Every component slot can connect to a real repository without rebuilding the page structure.',
      },
    ],
    contract: [
      'Show screen flows and technical specifications once the original assets are added.',
      'Avoid unverified traffic metrics or invented client names.',
      'Keep the layout responsive from desktop down to a 390 px phone screen.',
    ],
    deliverableSlots: [
      'Technical challenge summary (slot)',
      'Database schema diagram (slot)',
      'Interactive demo & repository (slot)',
    ],
    tone: [0.96, 0.34, 0.16],
  },
  {
    slug: 'panel-telemetri-layanan',
    index: '02',
    placeholder: true,
    title: 'Service Telemetry Dashboard',
    shortTitle: 'Telemetry Dashboard',
    category: 'Placeholder · Systems',
    focus: 'Data Flow & Operations Console',
    summary:
      'A dashboard framework for monitoring job queues, event logs, and service health with a scannable monospace number hierarchy.',
    note:
      'A systems project placeholder; real metrics and integrations are not connected yet.',
    blueprintSummary: 'A visualization of event queues and log-reading priorities.',
    stateFlow: ['Collector', 'Log Normalization', 'Job Queue', 'Web Console'],
    diagramNodes: [
      { id: 'ING', label: 'Event Channel', role: 'Conceptual Stream' },
      { id: 'QUE', label: 'Queue Manager', role: 'Load Isolation' },
      { id: 'MON', label: 'Operator Panel', role: 'Monospace Grid' },
    ],
    architecture: [
      {
        label: 'Information Hierarchy',
        detail:
          'A numeric table layout for process duration, service status, and event history.',
      },
      {
        label: 'Fast Interaction',
        detail:
          'Filter lists directly from the keyboard so operators can focus without extra menus.',
      },
      {
        label: 'Local Privacy Boundaries',
        detail:
          'Private IP addresses, personal domain names, and node credentials are never displayed.',
      },
    ],
    contract: [
      'Add internal automation and observability documentation in a future release.',
      'Keep visual UI examples clearly separate from real production systems.',
      'Respect reduced-motion preferences consistently.',
    ],
    deliverableSlots: [
      'Real dashboard interface capture (slot)',
      'Event & queue specification (slot)',
      'System architecture notes (slot)',
    ],
    tone: [0.3, 0.9, 0.82],
  },
  {
    slug: 'pipeline-publikasi-editorial',
    index: '03',
    placeholder: true,
    title: 'Editorial Publishing Pipeline',
    shortTitle: 'Editorial Pipeline',
    category: 'Placeholder · Web Product',
    focus: 'Render Performance & Measured Releases',
    summary:
      'A framework for taking technical notes through static export, with a lean bundle, stable pre-rendering, and a clear reading hierarchy.',
    note:
      'A third project framework to round out the index until the final content is ready.',
    blueprintSummary: 'A compilation graph from source content to ready-to-serve static output.',
    stateFlow: ['MDX Source', 'Asset Validation', 'Static Export', 'Cache Headers'],
    diagramNodes: [
      { id: 'AST', label: 'Content Parser', role: 'Strict Schema' },
      { id: 'BLD', label: 'Static Bundler', role: 'Zero Layout Shift' },
      { id: 'OUT', label: 'Release Artifact', role: 'Local Asset' },
    ],
    architecture: [
      {
        label: 'Build Process',
        detail:
          'Steps for transforming source files into static pages with minimal dependencies.',
      },
      {
        label: 'Quality Checks',
        detail:
          'Automated checks for internal links, unique route metadata, and page heading structure.',
      },
      {
        label: 'Readable Typography',
        detail:
          'Open line spacing paired with technical monospace accents to distinguish narrative from specifications.',
      },
    ],
    contract: [
      'Can become an engineering article series or a website launch case study.',
      'Keep the JavaScript bundle and local fonts within a reasonable mobile budget.',
      'Original images are not included yet; no stock photos or fabricated claims are used.',
    ],
    deliverableSlots: [
      'Technical article sample (slot)',
      'Build pipeline configuration (slot)',
      'Real performance audit (slot)',
    ],
    tone: [0.98, 0.62, 0.28],
  },
];

export const topologySection = {
  eyebrow: 'LAYER 02 // CONCEPTUAL HOME SERVER ARCHITECTURE',
  title: 'A Four-Layer Personal Network Topology',
  subtitle:
    'A service trust-zone separation diagram that does not reveal private network addresses, real port numbers, or hardware specifications.',
  disclaimer:
    'An educational concept diagram; all real operational parameters remain private.',
  layers: [
    {
      id: 'ingress',
      code: 'L-01',
      title: 'Network Boundaries',
      zone: 'Gateway & Restricted Access',
      summary:
        'A single gateway strictly filters external requests while administrative access stays behind an authenticated private channel.',
      diagramLabel: 'EXTERNAL ZONE -> POLICY FILTER -> PRIVATE ADMIN ROUTE',
      diagramPath: ['Public Traffic', 'Default-Deny Firewall', 'Private Tunnel'],
      principles: [
        'Default-deny firewall rules for ports that are not explicitly opened',
        'Management access restricted through a private tunnel with key-based authentication',
        'No home IP address or port map exposed in a public repository',
      ],
    },
    {
      id: 'proxy',
      code: 'L-02',
      title: 'Application Routing',
      zone: 'Reverse Proxy & TLS',
      summary:
        'A reverse proxy provides a single HTTPS entry point to internal containers, centralizing certificates, security headers, and route mapping.',
      diagramLabel: 'TLS TERMINATION -> HEADER FILTER -> INTERNAL CONTAINER ROUTE',
      diagramPath: ['TLS Termination', 'Central Proxy', 'Internal Services'],
      principles: [
        'Automatic TLS certificate renewal and forced redirects to encrypted connections',
        'Separate virtual hosts for each app without opening many ports on the main host',
        'Concise access logs to monitor errors without recording sensitive payloads',
      ],
    },
    {
      id: 'containers',
      code: 'L-03',
      title: 'Workload Isolation',
      zone: 'Containers & Runtime',
      summary:
        'Each service runs in its own container with memory limits, a non-root user, and a segmented internal network.',
      diagramLabel: 'CONTAINER NAMESPACE -> RESOURCE LIMITS -> SUBNET SEGMENT',
      diagramPath: ['Pinned Image', 'Non-Root Container', 'Isolated Network'],
      principles: [
        'CPU and RAM quotas so one busy service cannot stop the others',
        'Declarative service configuration for consistent recovery',
        'Database network isolation so only its owning app can access it',
      ],
    },
    {
      id: 'backup',
      code: 'L-04',
      title: 'Persistence & Backups',
      zone: 'Data Resilience',
      summary:
        'Persistent volumes are kept separate from container lifecycles, with scheduled encrypted snapshots and regular recovery checks.',
      diagramLabel: 'ISOLATED VOLUME -> ENCRYPTED SNAPSHOT -> REGULAR RESTORE TEST',
      diagramPath: ['Persistent Volume', 'Encrypted Snapshot', 'Separate Storage'],
      principles: [
        'Encrypted backups stored separately from the host running the services',
        'Regular restore simulations verify that backup archives remain readable',
        'Environment secrets (.env) kept out of container images and public indexes',
      ],
    },
  ] as TopologyLayer[],
};

export const gameBayContent = {
  eyebrow: 'LAYER 03 // PIXEL WORLD CONSOLE',
  title: 'Silicon Bay 03',
  lead:
    'A 320×180 canvas-based 2D world inside an instrument console. Activate the canvas to move between three concept stations; press Esc at any time to return focus to the page.',
};

export const aboutSection = {
  eyebrow: 'LAYER 04 // PROFILE & AREAS OF FOCUS',
  title: 'A Considered Approach to Web and Systems',
  lead:
    'Combining care for interactive browser interfaces with order behind the scenes.',
  pillars: [
    {
      code: 'FOCUS 01',
      title: 'Fullstack Web Engineering',
      body:
        'Building web apps with clear type boundaries, predictable state management, and motion that supports readability.',
    },
    {
      code: 'FOCUS 02',
      title: 'Systems & Deployment',
      body:
        'Organizing self-hosted services with isolated containers, a clear reverse proxy, secret separation, and tested backups.',
    },
    {
      code: 'FOCUS 03',
      title: 'Lightweight Interactive Experiments',
      body:
        'Designing 2D/WebGL canvases and accessible controls for desktop and mobile within a tight performance budget.',
    },
  ],
  workflowSteps: [
    { step: '01', name: 'Structure & Contracts', detail: 'Define data boundaries, UI schemas, and route structure from the start.' },
    { step: '02', name: 'Precise Implementation', detail: 'Make sure typography, color contrast, and motion controls work smoothly.' },
    { step: '03', name: 'Measured Verification', detail: 'Check lint, static builds, 390 px responsiveness, and reduced-motion mode.' },
  ],
};
