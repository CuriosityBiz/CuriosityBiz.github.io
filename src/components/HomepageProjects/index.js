import Link from '@docusaurus/Link';
import clsx from 'clsx';
import {projects} from '@site/src/data/projects';
import styles from './index.module.css';

/**
 * The showcase grid. Grows by adding entries to src/data/projects.js.
 */
export default function HomepageProjects() {
  return (
    <div className={styles.grid}>
      {projects.map((project) => (
        <div
          key={project.title}
          className={clsx(styles.card, project.placeholder && styles.placeholder)}>
          <h3 className={styles.cardTitle}>{project.title}</h3>
          <p className={styles.cardDescription}>{project.description}</p>
          {!project.placeholder && (
            <Link to={project.link} className={styles.cardLink}>
              {project.linkLabel} →
            </Link>
          )}
        </div>
      ))}
    </div>
  );
}