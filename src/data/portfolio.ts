export const github = 'https://github.com/ramadhafidz';
export const linkedin = 'https://www.linkedin.com/in/ramadhafidz';
export const email = 'hrghiffari@gmail.com';
export const cv = '/Hafidz-Ramadhan-CV.pdf';

export type Study = {
  slug: string;
  title: string;
  category: string;
  status: string;
  stack: string;
  repo?: string;
  demoUrl?: `https://${string}`;
  summary: string;
  media: {
    image: string;
    video?: string;
    captions?: string;
    placeholder?: boolean;
    alt: string;
    caption: string;
  };
  notes: [string, string][];
};

export function mediaLabel(media: Study['media']) {
  if (media.placeholder) return media.video ? 'Placeholder video' : 'Placeholder image';
  return media.video ? 'Demo video' : 'Screenshot';
}

export const studies: Study[] = [
  {
    slug: 'approveit', title: 'ApproveIt', category: 'Client work', status: 'Deployed · Private source',
    stack: 'Laravel / PHP / Google authentication',
    summary: 'A document approval app for school and office workflows, running on a client’s server.',
    media: {
      image: '/projects/approveit.png', placeholder: true,
      caption: 'Document review',
      alt: 'Sample proposal beside a review timeline and an approval button.',
    },
    notes: [
      ['The workflow', 'I built a Laravel application for handling approvals, with Google sign-in. The application runs on the client’s office server. One of the most important interactions is also one of the simplest: opening a document to review it.'],
      ['The bottleneck', 'Large PDF previews felt slow. The application downloaded the entire file into PHP memory before sending it on to the viewer. Even a request for part of a document had to wait for the whole file.'],
      ['A different delivery path', 'I prepared a streaming patch that handles HTTP Range requests. The viewer can ask for a byte range, and PHP can stream that portion. I also added caching and ETags so a client can check whether its cached copy is current.'],
      ['What’s live', 'The approval application is deployed. The streaming change is a prepared patch. My next check would compare peak PHP memory and time to first preview on the same document before and after the change.'],
    ],
  },
  {
    slug: 'nixos-pulse', title: 'nixos-pulse', category: 'Open source', status: 'In personal use · Public source',
    stack: 'NixOS / MCP / Agent skills', repo: github + '/nixos-pulse',
    summary: 'Read-only system checks that help AI agents assess a NixOS machine before a rebuild.',
    media: {
      image: '/projects/nixos-pulse.png', placeholder: true,
      caption: 'Rebuild readiness',
      alt: 'Example terminal output showing memory, disk space and a GO verdict for a NixOS rebuild.',
    },
    notes: [
      ['Before a rebuild', 'I wanted my agent to answer a practical question before rebuilding NixOS. Does this machine have the resources for the job? A package description alone can’t tell me how much memory or disk space is available right now.'],
      ['What the agent sees', 'I built an MCP server with tools for system health, rebuild readiness, generations, failed services and flake inputs. A readiness check can report go, caution or no-go and suggest limits for parallel jobs and cores.'],
      ['A narrow interface', 'The server exposes read-only checks. It has no shell passthrough or write tool. For failed services, the agent gets unit names without the contents of the system journal.'],
      ['In daily use', 'I installed nixos-pulse in my own NixOS agent setup. The accompanying skills describe how to use the checks during maintenance and configuration changes.'],
    ],
  },
  {
    slug: 'luma-dots', title: 'luma-dots', category: 'Desktop UI', status: 'Private source · MIT license',
    stack: 'QML / Quickshell / Nix / Home Manager',
    summary: 'A custom layer for KDE Plasma on Wayland, with a Quickshell notch one shortcut away.',
    media: {
      image: '/projects/luma-dots.png', video: '/projects/luma-dots.webm', placeholder: true,
      caption: 'Desktop launcher',
      alt: 'Meta + Space opens the launcher over a pixel landscape. The selection moves from Terminal to Settings before Escape closes the launcher.',
    },
    notes: [
      ['One shortcut', 'I wanted a desktop interaction I could reach from the keyboard. In luma-dots, pressing Meta + Space activates notch-smart, a Quickshell notch on top of KDE Plasma Wayland.'],
      ['Two layers', 'I built the interface with QML and Quickshell. Nix and Home Manager handle the configuration around it. That separation lets me work on the visual interaction and the way it gets installed independently.'],
      ['Preparing a release', 'I tested a clean activation successfully and prepared the project for a public release under the MIT license. The repository is still private.'],
    ],
  },
  {
    slug: 'fidzhome', title: 'fidzhome', category: 'Infrastructure', status: 'Personal server · Private network',
    stack: 'Debian / Docker / Tailscale',
    summary: 'The Debian home server where I deploy services, run bots and maintain AI agent tools.',
    media: {
      image: '/projects/fidzhome.png', placeholder: true,
      caption: 'Backup storage',
      alt: 'Sample storage dashboard with a backup drive, SSD health and scheduled tasks.',
    },
    notes: [
      ['Keeping services running', 'I maintain a Debian machine at home. It hosts Docker services, bots and AI agent tools, giving me a place to manage software beyond development.'],
      ['After deployment', 'My responsibilities include monitoring disk space and SSD health, maintaining backups and managing the private network with Tailscale.'],
      ['What stays private', 'The dashboard preview uses sample data. I keep hostnames, live telemetry, access details and the actual network layout private.'],
    ],
  },
  {
    slug: 'cellavault', title: 'CellaVault', category: 'Personal software', status: 'Private source',
    stack: 'Encrypted gallery / Session management / Tailscale',
    summary: 'A private photo gallery with a five-minute auto-lock and one active session at a time.',
    media: {
      image: '/projects/cellavault.png', placeholder: true,
      caption: 'Gallery lock',
      alt: 'An empty passcode field in front of a blurred gallery of pixel landscapes.',
    },
    notes: [
      ['A personal boundary', 'I built CellaVault for my own encrypted gallery. HTTPS access is limited to my private Tailscale network.'],
      ['Leaving the gallery', 'The gallery locks automatically after five minutes. I also limited the application to one active session, a deliberate choice for a single-user gallery.'],
      ['Recovery trade-offs', 'The web interface has no forgot-passcode flow. I chose command-line recovery, accepting a less convenient recovery process for a smaller web interface.'],
    ],
  },
];

export const selected = studies.slice(0, 3);
