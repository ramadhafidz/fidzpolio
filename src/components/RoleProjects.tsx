import Link from 'next/link';
import type { Experience } from '@/data/content';
import { ActionIcon } from './ActionIcon';
import { TimelineProjectLink } from './WorkSelection';

type Props = {
  projects: NonNullable<Experience['projects']>;
  timelineEntry?: string;
};

export function RoleProjects({ projects, timelineEntry }: Props) {
  return (
    <div className="record-projects">
      {projects.map(({ project, label, contribution }) => {
        const content = (
          <>
            <span>{label} <ActionIcon name="right" /></span>
            <span>{contribution}</span>
          </>
        );
        return timelineEntry ? (
          <TimelineProjectLink entry={timelineEntry} project={project} key={project}>
            {content}
          </TimelineProjectLink>
        ) : (
          <Link key={project} href={'/work/' + project + '/?from=experience'}>{content}</Link>
        );
      })}
    </div>
  );
}
