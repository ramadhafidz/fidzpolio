import { useContext } from 'react';
import { ChatContentContext } from './ChatContent';
import type { Action } from '@/data/chat';
import { cv, email, github, linkedin } from '@/data/portfolio';
import styles from './Panel.module.css';

const destinations = {
  cv: [cv, 'Download CV ↓'],
  email: ['mailto:' + email, 'Email Hafidz ↗'],
  github: [github, 'GitHub ↗'],
  linkedin: [linkedin, 'LinkedIn ↗'],
  contact: ['#contact', 'Contact ↓'],
};

export function Actions({ actions, close }: { actions: Action[]; close: () => void }) {
  const { studies } = useContext(ChatContentContext);
  if (!actions.length) return null;
  return (
    <div className={styles.actions}>
      {actions.map(action => {
        if (action.type === 'project') {
          const project = studies.find(study => study.slug === action.slug);
          return project && <a key={project.slug} href={`/work/${project.slug}/`}>View {project.title} ↗</a>;
        }
        const [href, label] = destinations[action.type];
        return <a key={action.type} href={href} download={action.type === 'cv'}
          onClick={action.type === 'contact' ? close : undefined}>{label}</a>;
      })}
    </div>
  );
}
