import Link from '@docusaurus/Link';
import clsx from 'clsx';
import {projects} from '@site/src/data/projects';
import styles from './index.module.css';

/* ---------------------------------------------------------------------------
 * Small hand-made inline SVG illustrations.
 * Motifs: mem-core = layered memory grid, loci = connected nodes,
 * more-soon = empty shelf doodle. Blue #2160fd leads; orange #f13e1b is a
 * rare dot accent. Theme-aware strokes/fills come from CSS variables set in
 * custom.css (.art-line / .art-fill).
 * ------------------------------------------------------------------------- */

function MemCoreArt() {
  return (
    <svg viewBox="0 0 260 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      {/* stacked memory layers, offset like cards in a deck */}
      <rect x="58" y="14" width="144" height="52" rx="10" className="art-fill art-stroke" strokeWidth="1.5" />
      <rect x="44" y="34" width="144" height="52" rx="10" className="art-fill art-stroke" strokeWidth="1.5" />
      <rect x="30" y="54" width="144" height="52" rx="10" fill="var(--cl-card-bg)" stroke="#2160fd" strokeWidth="1.5" />
      {/* memory grid on the top layer */}
      <g stroke="#2160fd" strokeWidth="1.2" opacity="0.75">
        <rect x="42" y="64" width="13" height="13" rx="3" fill="none" />
        <rect x="61" y="64" width="13" height="13" rx="3" fill="none" />
        <rect x="80" y="64" width="13" height="13" rx="3" fill="none" />
        <rect x="42" y="83" width="13" height="13" rx="3" fill="none" />
        <rect x="80" y="83" width="13" height="13" rx="3" fill="none" />
        <rect x="99" y="64" width="13" height="13" rx="3" fill="none" />
        <rect x="99" y="83" width="13" height="13" rx="3" fill="none" />
      </g>
      {/* one highlighted memory + rare orange dot */}
      <rect x="61" y="83" width="13" height="13" rx="3" fill="#2160fd" />
      <circle cx="188" cy="60" r="5" fill="#f13e1b" />
      <path d="M196 24 h22 M207 13 v22" stroke="#2160fd" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
    </svg>
  );
}

function LociArt() {
  return (
    <svg viewBox="0 0 260 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      {/* connector lines */}
      <g className="art-stroke" fill="none" strokeWidth="1.5">
        <path d="M52 78 L104 40 L162 62 L212 30" fill="none" />
        <path d="M104 40 L128 88 L162 62" fill="none" />
        <path d="M52 78 L128 88" fill="none" opacity="0.6" />
      </g>
      {/* nodes */}
      <circle cx="52" cy="78" r="9" className="art-fill" stroke="#2160fd" strokeWidth="1.5" />
      <circle cx="104" cy="40" r="12" fill="#2160fd" />
      <circle cx="162" cy="62" r="9" className="art-fill" stroke="#2160fd" strokeWidth="1.5" />
      <circle cx="212" cy="30" r="7" fill="#2160fd" opacity="0.85" />
      <circle cx="128" cy="88" r="7" className="art-fill art-stroke" strokeWidth="1.5" />
      {/* rare orange accent node */}
      <circle cx="212" cy="30" r="2.5" fill="#f13e1b" />
      <circle cx="104" cy="40" r="3" fill="#fff" opacity="0.9" />
    </svg>
  );
}

function MoreSoonArt() {
  return (
    <svg viewBox="0 0 260 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      {/* empty shelf doodle */}
      <g className="art-stroke" fill="none" strokeWidth="1.5" strokeLinecap="round">
        <path d="M28 52 h204" />
        <path d="M28 96 h204" />
        <path d="M36 52 v-8 M224 52 v-8" opacity="0.5" />
      </g>
      {/* dashed empty slots */}
      <g stroke="#2160fd" strokeWidth="1.3" strokeDasharray="4 4" opacity="0.7">
        <rect x="48" y="26" width="24" height="24" rx="5" fill="none" />
        <rect x="88" y="30" width="20" height="20" rx="5" fill="none" />
        <rect x="150" y="70" width="24" height="24" rx="5" fill="none" />
      </g>
      {/* sparkle — curiosity, rare orange */}
      <path d="M196 74 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 z" fill="#f13e1b" opacity="0.9" />
      <circle cx="128" cy="80" r="2.5" fill="#2160fd" opacity="0.6" />
    </svg>
  );
}

const ART = {
  'mem-core': MemCoreArt,
  loci: LociArt,
  'more-soon': MoreSoonArt,
};

/* Small title icons, same motifs at 22px. */
function MemCoreIcon() {
  return (
    <svg viewBox="0 0 22 22" className={styles.icon} aria-hidden="true">
      <rect x="2.5" y="2.5" width="7" height="7" rx="2" fill="none" stroke="#2160fd" strokeWidth="1.6" />
      <rect x="12.5" y="2.5" width="7" height="7" rx="2" fill="none" stroke="#2160fd" strokeWidth="1.6" opacity="0.55" />
      <rect x="2.5" y="12.5" width="7" height="7" rx="2" fill="#2160fd" />
      <rect x="12.5" y="12.5" width="7" height="7" rx="2" fill="none" stroke="#2160fd" strokeWidth="1.6" opacity="0.55" />
    </svg>
  );
}

function LociIcon() {
  return (
    <svg viewBox="0 0 22 22" className={styles.icon} aria-hidden="true">
      <path d="M5 16 L11 6 L17 14" fill="none" stroke="#2160fd" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="5" cy="16" r="2.6" fill="#2160fd" />
      <circle cx="11" cy="6" r="2.6" fill="#2160fd" />
      <circle cx="17" cy="14" r="2.6" fill="#f13e1b" />
    </svg>
  );
}

function MoreSoonIcon() {
  return (
    <svg viewBox="0 0 22 22" className={styles.icon} aria-hidden="true">
      <rect x="3" y="3" width="16" height="16" rx="4" fill="none" stroke="#f13e1b" strokeWidth="1.6" strokeDasharray="3.5 3.5" />
      <path d="M11 7.5 v7 M7.5 11 h7" stroke="#2160fd" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

const ICONS = {
  'mem-core': MemCoreIcon,
  loci: LociIcon,
  'more-soon': MoreSoonIcon,
};

/**
 * The showcase grid. Grows by adding entries to src/data/projects.js.
 * Flex-wrap layout: 2 cards per row at desktop width, odd card centers
 * below (staggered/asymmetric, Dyte-style).
 */
export default function HomepageProjects() {
  return (
    <div className={styles.grid}>
      {projects.map((project) => {
        const Art = ART[project.id];
        const Icon = ICONS[project.id];
        return (
          <div
            key={project.id}
            className={clsx('cl-card', styles.card, project.placeholder && 'cl-card--placeholder')}>
            <div className="cl-card-head">
              {Icon && <Icon />}
              <h3 className="cl-card-title">{project.title}</h3>
            </div>
            <p className="cl-card-description">{project.description}</p>
            {!project.placeholder && (
              <div className={styles.cardLinks}>
                <Link to={project.link} className="cl-card-link">
                  {project.linkLabel} →
                </Link>
                {project.secondaryLink && (
                  <Link to={project.secondaryLink} className="cl-card-link">
                    {project.secondaryLabel} →
                  </Link>
                )}
              </div>
            )}
            {Art && (
              <div className="cl-card-art">
                <Art />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}