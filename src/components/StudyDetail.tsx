'use client';

import { useState } from 'react';

const examples = {
  'nixos-pulse': {
    title: 'Explore the MCP tools',
    caption: 'Interface guide · No connection to a live machine',
    items: [
      ['system_health', 'Check memory, load, disks, uptime and the number of failed services.'],
      ['rebuild_readiness', 'Get a go, caution or no-go verdict with suggested limits for jobs and cores.'],
      ['failed_services', 'List the names of failed systemd units without returning journal contents.'],
      ['generations', 'Find the current system generation in a list ordered from newest to oldest.'],
      ['flake_status', 'Check the age of locked inputs and whether the working tree has changes.'],
    ],
  },
  approveit: {
    title: 'Follow a PDF request',
    caption: 'Conceptual data flow · No client files',
    items: [
      ['Original preview', 'The viewer asks for a preview. PHP loads the entire document into memory before delivery begins.'],
      ['Streaming patch', 'The viewer requests a byte range. The server streams that portion of the PDF to the viewer.'],
      ['Cache validation', 'An ETag identifies a version of the file. When the version still matches, the viewer can reuse its cached copy.'],
    ],
  },
  fidzhome: {
    title: 'Inside fidzhome',
    caption: 'Logical overview · No live telemetry',
    items: [
      ['Debian + Docker', 'I deploy and maintain containerized services on my home server, alongside bots and AI agent tools.'],
      ['Storage', 'I monitor free disk space and check SSD health. I also manage backups.'],
      ['Tailscale', 'I use a private network to reach my infrastructure. The hostnames and addresses stay private.'],
    ],
  },
};

export function StudyDetail({ slug }: { slug: string }) {
  const [selected, setSelected] = useState(0);
  const guide = examples[slug as keyof typeof examples];
  if (!guide) return null;
  return (
    <aside className="study-guide" data-reveal>
      <h2>{guide.title}</h2>
      <div className="mono">{guide.caption}</div>
      <div className="guide-buttons">
        {guide.items.map(([title], i) => (
          <button type="button" key={title} aria-pressed={selected === i}
            onClick={() => setSelected(i)}>{title}</button>
        ))}
      </div>
      <p aria-live="polite">{guide.items[selected][1]}</p>
    </aside>
  );
}
