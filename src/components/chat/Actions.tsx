import { ActionIcon } from '@/components/ActionIcon';
import { useContext } from 'react';
import { ChatContentContext } from './ChatContent';
import type { Action } from '@/data/chat';
import { cv, email, github, linkedin } from '@/data/portfolio';
import styles from './Panel.module.css';

const destinations = {
  cv: [cv, 'Download CV', 'download'],
  email: ['mailto:' + email, 'Email Hafidz', 'external'],
  github: [github, 'GitHub', 'external'],
  linkedin: [linkedin, 'LinkedIn', 'external'],
  contact: ['#contact', 'Contact', 'down'],
} as const;

export function Actions({ actions, close }: { actions: Action[]; close: () => void }) {
  const { studies } = useContext(ChatContentContext);
  if (!actions.length) return null;
  return (
    <div className={styles.actions}>
      {actions.map(action => {
        if (action.type === 'project') {
          const project = studies.find(study => study.slug === action.slug);
          return project && <a key={project.slug} href={`/work/${project.slug}/`}>View {project.title} <ActionIcon name="right" /></a>;
        }
        const [href, label, icon] = destinations[action.type];
        const external = action.type === 'email' || action.type === 'github' || action.type === 'linkedin';
        return <a key={action.type} href={href} download={action.type === 'cv'}
          target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}
          onClick={action.type === 'contact' ? close : undefined}>{label} <ActionIcon name={icon} /></a>;
      })}
    </div>
  );
}
