import React, {useEffect, useRef, useState} from 'react';
import Link from '@docusaurus/Link';
import {useColorMode} from '@docusaurus/theme-common';
import Mermaid from '@theme/Mermaid';
import styles from './styles.module.css';

/**
 * mem-core pitch deck — Guy Kawasaki's 10-20-30 rule as a scroll-driven
 * vertical deck. Exactly 10 slides, each a full viewport; a slide reveals
 * itself (fade + translate-up, staggered children) as it approaches the
 * viewport (~12% of it inside, 10% above the bottom edge — reveal starts
 * mid-scroll, not after the slide has come to rest). A progress rail on the
 * right edge tracks the active slide. No click controls: pure momentum
 * scroll (no scroll-snap — it made wheel scrolling lurch between 100vh
 * slides and stuttered on touch), keyboard scrolling stays native.
 *
 * Present mode (Present button bottom-right, or Alt+P anywhere on the
 * page): the deck requests fullscreen and keys step between slides —
 * PgDn/Space/ArrowDown/ArrowRight next, PgUp/ArrowUp/ArrowLeft previous,
 * Home/End first/last, Esc exits and restores the reading position. A
 * horizontal swipe steps slides on touch; vertical touch scrolling stays
 * natural. If the browser denies fullscreen the deck still presents,
 * keyboard-driven, and the hint says fullscreen is unavailable. Reading
 * mode is untouched: only Alt+P is intercepted; every other key keeps its
 * browser default.
 *
 * Every claim here is sourced from the mem-core repo (README.md,
 * docs/design.md, eval/RESULTS.md at commit c427bc5 — the sharing slide
 * follows the landed cluster sync at dc07066, PR #19) and the loci repo.
 * Source lines are printed on the slides that carry numbers.
 */

const SLIDES = [
  {id: 'hook', label: 'Hook'},
  {id: 'problem', label: 'Problem'},
  {id: 'solution', label: 'Solution'},
  {id: 'how', label: 'How it recalls'},
  {id: 'storage', label: 'Built to last'},
  {id: 'features', label: 'Smart features'},
  {id: 'sharing', label: 'Sharing'},
  {id: 'trust', label: 'Why trust it'},
  {id: 'quickstart', label: 'Quick start'},
  {id: 'close', label: 'Close'},
];

const MRR_CI = '+0.0956, 95% CI [+0.0246, +0.1721] excludes zero';
const RESULTS_URL =
  'https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/eval/RESULTS.md';
const DESIGN_URL =
  'https://github.com/CuriosityBiz/mem-core/blob/dc070660ffd9908c0ff9d7877aea4ed6ab7695ac/docs/design.md';
const REPO_URL = 'https://github.com/CuriosityBiz/mem-core';

function ArrowMarkers() {
  return (
    <defs>
      <marker
        id="deck-arrow"
        viewBox="0 0 10 10"
        refX="9"
        refY="5"
        markerWidth="8"
        markerHeight="8"
        orient="auto-start-reverse">
        <path className={styles.dgArrowHead} d="M0 0 L10 5 L0 10 z" />
      </marker>
      <marker
        id="deck-arrow-accent"
        viewBox="0 0 10 10"
        refX="9"
        refY="5"
        markerWidth="8"
        markerHeight="8"
        orient="auto-start-reverse">
        <path className={styles.dgArrowHeadAccent} d="M0 0 L10 5 L0 10 z" />
      </marker>
    </defs>
  );
}

/* Slide 4 — hybrid retrieval (mermaid). LR on wide screens; TB on narrow
   ones so the labels stay legible at phone width. */
const RETRIEVAL_LR = `flowchart LR
  Q["your question"] --> E["embed query"]
  E --> V["vector leg<br/>exact kNN<br/>2× top-k"]
  Q --> L["lexical leg<br/>BM25 full text<br/>2× top-k"]
  V --> R["RRF fuse<br/>k = 61<br/>ranks, not scores"]
  L --> R
  R --> H["top-k hits"]
  R -.-> X["explanation record<br/>both leg lists<br/>fused order"]
  class V,E blue
  class L orange
  class X neutral
`;
const RETRIEVAL_TB = `flowchart TB
  Q["your question"] --> E["embed query"]
  E --> V["vector leg<br/>exact kNN<br/>2× top-k"]
  Q --> L["lexical leg<br/>BM25 full text<br/>2× top-k"]
  V --> R["RRF fuse<br/>k = 61<br/>ranks, not scores"]
  L --> R
  R --> H["top-k hits"]
  R -.-> X["explanation record<br/>both leg lists<br/>fused order"]
  class V,E blue
  class L orange
  class X neutral
`;

/* Slide 5 — the storage split (mermaid): SQLite canonical, and the store
   key picks the vector store of record — the vec0 table under the default
   all-SQLite store, the Lance table under the opt-in Lance store; default
   engines sqlite-vec + FTS5, LanceDB opt-in. */
const STORAGE_LR = `flowchart LR
  subgraph SQL["SQLite — canonical"]
    direction TB
    M["memories<br/>verbatim text, no vector blob"]
    F["FTS5 lexical index<br/>default lexical engine<br/>+ topics · strands"]
    V0["vec0 memories_vec table<br/>store of record<br/>(default store)"]
  end
  subgraph LANCE["Lance table — opt-in store of record"]
    direction TB
    V["vector column<br/>the only copy of every vector"]
    C["content column"]
  end
  M -->|"append vectors<br/>(default store)"| V0
  M -->|"republish<br/>text + metadata"| V
  M --> C
  V -->|"derive mirror<br/>(Lance store)"| V0
  C -->|"indexed by"| LF["Lance FTS<br/>opt-in engine"]
  class V,C blue
  class V0 neutral
  class LF orange
`;

const STORAGE_TB = `flowchart TB
  TS["SQLite — canonical<br/>memories: verbatim text<br/>topics · strands · FTS5"]
  TS -->|"store: sqlite (default)"| V0["vec0 memories_vec table<br/>store of record<br/>sqlite-vec default engine"]
  TS -->|"store: lance (opt-in)"| V["Lance table<br/>store of record<br/>vector column: only copy"]
  V --- C["content column<br/>(same Lance table)"]
  V -->|"derive mirror"| V0
  C --> LF["Lance FTS<br/>opt-in engine"]
  class V,C blue
  class V0 neutral
  class LF orange
`;


/* ---- Mermaid, per colour mode ------------------------------------------ */
/* The site config carries the shared base theme (fonts, spacing, sizes).
   Node colours ride on an init directive in the diagram text, so dark mode
   is drawn in dark colours by construction: no light fills to patch. */
const NODE_CLASSES = {
  light: `
  classDef blue fill:#eaf0ff,stroke:#2160fd,stroke-width:2px,color:#1b1f23
  classDef orange fill:#fdeae5,stroke:#f13e1b,stroke-width:2px,color:#1b1f23
  classDef neutral fill:#f4f5f7,stroke:#c9ced6,stroke-width:1.5px,color:#595959`,
  dark: `
  classDef blue fill:#1c2c52,stroke:#6b9aff,stroke-width:2px,color:#f0f3f8
  classDef orange fill:#3d211b,stroke:#f67d65,stroke-width:2px,color:#fbe6e0
  classDef neutral fill:#2a2b2f,stroke:#5a5f68,stroke-width:1.5px,color:#c9ced6`,
};
const MERMAID_INIT = {
  light: `%%{init: {'theme':'base','themeVariables':{'lineColor':'#8a94a6','edgeLabelBackground':'#f9f9f9','clusterBkg':'#f4f5f7','clusterBorder':'#c9ced6','fontSize':21}}}%%
`,
  dark: `%%{init: {'theme':'base','themeVariables':{'lineColor':'#7d8590','edgeLabelBackground':'#202124','primaryColor':'#1c2c52','primaryTextColor':'#f0f3f8','clusterBkg':'#1d1f24','clusterBorder':'#5a5f68','fontSize':21}}}%%
`,
};

function mermaidText(text, dark) {
  const mode = dark ? 'dark' : 'light';
  return MERMAID_INIT[mode] + text + NODE_CLASSES[mode];
}

function useNarrow(maxWidth = 700) {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${maxWidth}px)`);
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return narrow;
}

function MermaidDiagram({wide, narrow, label}) {
  // LR graphs only stay legible from ~1000px up (the LR storage graph is
  // ~1340 units wide); between phone and that, the single-column variant
  // reads better than a scaled-down LR one.
  const isNarrow = useNarrow(999);
  const {colorMode} = useColorMode();
  const dark = colorMode === 'dark';
  return (
    <div
      className={styles.mermaid}
      role="img"
      aria-label={label}
      data-mermaid={isNarrow ? 'tb' : 'lr'}
      data-mode={dark ? 'dark' : 'light'}>
      <Mermaid value={mermaidText(isNarrow ? narrow : wide, dark)} />
    </div>
  );
}

/* Slide 3 — memory clusters (decorative, full-bleed background). Topic
   clusters as small webs of dots: on the solution slide they assemble and
   hold. The orange cluster is fully present and breathes: the memory web
   survives the session. Two fixed layouts (wide / phone) so the dots cover
   the whole slide either way; deterministic positions, no RNG. */
/* One composition, placed as percentages of the slide (centre x / y), so
   every viewport between phone and desktop gets the same picture: clusters
   hug the top-right and bottom-right, away from the copy, with two faint
   ones top-left and bottom-left. Sizes follow the viewport width. Below
   700px the copy stacks and fills the middle, so the same clusters move to
   a top row and a bottom row. Deterministic positions, no RNG. */
const CLUSTERS = [
  {cls: 'blue', x: 78, y: 22, n: 10, phone: {x: 80, y: 9}},
  {cls: 'mauve', x: 82, y: 60, n: 9, phone: {x: 14, y: 5}},
  {cls: 'orange', x: 58, y: 82, n: 8, hold: true, phone: {x: 68, y: 79}},
  {cls: 'mauve', faint: true, x: 11, y: 14, n: 4, phone: null},
  {cls: 'blue', faint: true, x: 12, y: 80, n: 4, phone: {x: 14, y: 92}},
];

/* a cluster is its own small square SVG (200 units, never stretched) */
function ClusterWeb({cluster: c}) {
  const dots = Array.from({length: c.n}, (_, i) => {
    // deterministic "scattered" offsets inside the cluster radius
    const a = (i * 2.39996 + c.x) % (Math.PI * 2);
    const d = 74 * (0.35 + ((i * 37) % 7) / 9);
    return {
      x: Math.round(100 + Math.cos(a) * d),
      y: Math.round(100 + Math.sin(a) * d * 0.85),
      r: 4.5 + ((i * 7) % 3) * 1.5,
      d: (i % 5) * 0.12,
    };
  });
  const tone = styles[`dot_${c.cls}`];
  return (
    <svg
      className={`${styles.cluster} ${tone} ${c.hold ? styles.clusterHold : ''} ${
        c.faint ? styles.clusterFaint : ''
      }`}
      style={{left: `${c.x}%`, top: `${c.y}%`}}
      viewBox="0 0 200 200"
      aria-hidden="true"
      focusable="false">
      {/* the web: every dot links to the cluster hub */}
      {dots.map((d, i) => (
        <line key={`l${i}`} className={styles.clusterEdge} x1={d.x} y1={d.y} x2="100" y2="100" style={{'--d': `${d.d}s`}} />
      ))}
      {dots.map((d, i) => (
        <circle key={i} className={styles.clusterDot} cx={d.x} cy={d.y} r={d.r} style={{'--d': `${d.d}s`}} />
      ))}
      <circle className={`${styles.clusterDot} ${styles.clusterHub}`} cx="100" cy="100" r={c.hold ? 9 : 6.5} style={{'--d': '0s'}} />
    </svg>
  );
}

function MemoryClusters() {
  const isNarrow = useNarrow();
  return (
    <div className={styles.clusterLayer} data-clusters aria-hidden="true">
      {CLUSTERS.filter((c) => !isNarrow || c.phone).map((c, ci) => (
        <ClusterWeb
          key={c.cls + (c.faint ? 'f' : '') + (isNarrow ? 'p' : '')}
          cluster={{...c, ...(isNarrow ? {...c.phone, x: c.phone.x, y: c.phone.y} : {}), ci}}
        />
      ))}
    </div>
  );
}

/* Slide 7 — sharing: members sync both ways with a memory cluster —
   one shared git repo per group. Wide: a ring around the centre. Phone: a
   two-by-two of members around a taller centre so the labels stay >= 16px
   at 390px. */
function SharingDiagram() {
  const isNarrow = useNarrow();
  const members = isNarrow
    ? [
        {x: 12, y: 30, w: 178, h: 74, label: 'you'},
        {x: 210, y: 30, w: 178, h: 74, label: 'a friend'},
        {x: 12, y: 316, w: 178, h: 74, label: 'teammate'},
        {x: 210, y: 316, w: 178, h: 74, label: 'whole company'},
      ]
    : [
        {x: 30, y: 40, w: 200, h: 80, label: 'you'},
        {x: 670, y: 40, w: 200, h: 80, label: 'a friend'},
        {x: 30, y: 280, w: 200, h: 80, label: 'teammate'},
        {x: 650, y: 280, w: 230, h: 80, label: 'whole company'},
      ];
  const centre = isNarrow
    ? {x: 60, y: 170, w: 280, h: 100, top: 170, bottom: 270, left: 60, right: 340}
    : {x: 260, y: 140, w: 380, h: 120, top: 140, bottom: 260, left: 260, right: 640};
  // edge endpoints: member edge → centre edge, per member position
  const edge = (m) => {
    if (isNarrow) {
      return m.y < 200
        ? [[m.x + m.w / 2, m.y + m.h, centre.x + (m.x < 200 ? 90 : 190), centre.top]]
        : [[m.x + m.w / 2, m.y, centre.x + (m.x < 200 ? 90 : 190), centre.bottom]];
    }
    return m.y < 200
      ? m.x < 400
        ? [[m.x + m.w, m.y + m.h / 2, centre.left, 170]]
        : [[m.x, m.y + m.h / 2, centre.right, 170]]
      : m.x < 400
        ? [[m.x + m.w, m.y + m.h / 2, centre.left, 230]]
        : [[m.x, m.y + m.h / 2, centre.right, 230]];
  };
  return (
    <svg
      className={`${styles.diagram} ${isNarrow ? styles.diagramPhone : ''}`}
      viewBox={isNarrow ? '0 0 400 420' : '0 30 900 340'}
      role="img"
      aria-label="You, a teammate, a friend and a whole company each keep a full local store and sync it both ways with a memory cluster — one shared git repo">
      <ArrowMarkers />
      <rect className={styles.dgBoxPrimaryFill} x={centre.x} y={centre.y} width={centre.w} height={centre.h} rx="20" />
      <text className={styles.dgTextBold} x={centre.x + centre.w / 2} y={centre.y + 50} textAnchor="middle">
        <tspan x={centre.x + centre.w / 2} dy="0">memory cluster</tspan>
        <tspan x={centre.x + centre.w / 2} dy="34" className={styles.dgSmallBold}>one shared git repo</tspan>
      </text>
      {members.map((m) => (
        <g key={m.label}>
          <rect className={styles.dgBox} x={m.x} y={m.y} width={m.w} height={m.h} rx="18" />
          <text className={styles.dgText} x={m.x + m.w / 2} y={m.y + m.h / 2 + 9} textAnchor="middle">
            {m.label}
          </text>
        </g>
      ))}
      {members.map((m, i) => {
        const [[x1, y1, x2, y2]] = edge(m);
        return (
          <line
            key={`e${i}`}
            className={styles.dgEdgePrimary}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            markerStart="url(#deck-arrow)"
            markerEnd="url(#deck-arrow)"
          />
        );
      })}
    </svg>
  );
}

/* Slide 7 — the sharing HOW: one sync cycle, two directions. A save is
   local and lands at once; sync is a separate, hand-run push/pull cycle,
   so the legs say "on sync", never "automatically". Wide: one strip with
   the return pull routed underneath. The strip needs ~720px of content
   width for its 20px labels to render >= 16px; with the 300px docs
   sidebar the page only has that from ~1274px viewport up, so below that
   (like the mermaid LR graphs, which fold under 1000px) the strip folds
   top-to-bottom. */
const SYNC_ARIA =
  'How cluster sync works: a save lands in your local store at once and passes the secret guard on its way to the outbox; on sync — a separate, hand-run cycle — mem-core pushes commits to the memory cluster, one shared git repo, and pulls back the other way: deletions land first, imports re-embed locally, and the judge is optional, off by default.';

function SharingCycle() {
  const isNarrow = useNarrow(1273);
  if (isNarrow) {
    return (
      <svg
        className={`${styles.diagram} ${styles.cycle} ${styles.cyclePhone}`}
        viewBox="0 0 400 474"
        role="img"
        aria-label={SYNC_ARIA}>
        <ArrowMarkers />
        {/* local leg, folded top to bottom */}
        <line className={styles.dgEdge} x1="215" y1="62" x2="215" y2="92" markerEnd="url(#deck-arrow)" />
        <text className={styles.dgSmall} x="229" y="82">save</text>
        <line className={styles.dgEdge} x1="215" y1="166" x2="215" y2="196" markerEnd="url(#deck-arrow)" />
        {/* sync legs */}
        <line className={styles.dgEdgePrimary} x1="215" y1="248" x2="215" y2="292" markerEnd="url(#deck-arrow)" />
        <text className={styles.dgSmall} x="229" y="268">push — commits</text>
        <text className={styles.dgSmall} x="229" y="286">on sync</text>
        <line className={styles.dgEdgePrimary} x1="215" y1="356" x2="215" y2="404" markerEnd="url(#deck-arrow)" />
        <text className={styles.dgSmall} x="229" y="376">pull — deletions</text>
        <text className={styles.dgSmall} x="229" y="398">first · on sync</text>
        {/* return pull: the cluster back into your store, up the left */}
        <polyline className={styles.dgEdgePrimary} points="105,330 42,330 42,34 130,34" markerEnd="url(#deck-arrow)" />
        <rect className={styles.dgBox} strokeDasharray="7 5" x="0" y="140" width="84" height="56" rx="12" />
        <text className={styles.dgSmall} x="42" y="162" textAnchor="middle">judge</text>
        <text className={styles.dgSmall} x="42" y="184" textAnchor="middle">(opt-in)</text>
        <text className={styles.dgSmall} x="42" y="222" textAnchor="middle">pull</text>
        <text className={styles.dgSmall} x="42" y="244" textAnchor="middle">on sync</text>
        {/* nodes */}
        <rect className={styles.dgBox} x="130" y="6" width="170" height="56" rx="18" />
        <text className={styles.dgSmallBold} x="215" y="41" textAnchor="middle">your local store</text>
        <rect className={styles.dgBox} x="130" y="92" width="170" height="74" rx="18" />
        <text className={styles.dgSmallBold} x="215" y="114" textAnchor="middle">secret guard</text>
        <text className={styles.dgSmall} x="215" y="136" textAnchor="middle">scans before</text>
        <text className={styles.dgSmall} x="215" y="156" textAnchor="middle">anything leaves</text>
        <rect className={styles.dgBox} x="130" y="196" width="170" height="52" rx="18" />
        <text className={styles.dgSmallBold} x="215" y="229" textAnchor="middle">outbox</text>
        <rect className={styles.dgBoxPrimaryFill} x="105" y="292" width="220" height="64" rx="20" />
        <text className={styles.dgTextBold} x="215" y="318" textAnchor="middle">memory cluster</text>
        <text className={styles.dgSmallBold} x="215" y="346" textAnchor="middle">one shared git repo</text>
        <rect className={styles.dgBox} x="130" y="404" width="170" height="56" rx="18" />
        <text className={styles.dgSmallBold} x="215" y="426" textAnchor="middle">friend&apos;s</text>
        <text className={styles.dgSmallBold} x="215" y="448" textAnchor="middle">local store</text>
      </svg>
    );
  }
  return (
    <svg
      className={`${styles.diagram} ${styles.cycle}`}
      viewBox="0 0 894 240"
      role="img"
      aria-label={SYNC_ARIA}>
      <ArrowMarkers />
      {/* local leg: save through the secret guard into the outbox */}
      <line className={styles.dgEdge} x1="124" y1="78" x2="156" y2="78" markerEnd="url(#deck-arrow)" />
      <text className={styles.dgSmall} x="140" y="26" textAnchor="middle">save</text>
      <line className={styles.dgEdge} x1="306" y1="78" x2="334" y2="78" markerEnd="url(#deck-arrow)" />
      {/* sync legs */}
      <line className={styles.dgEdgePrimary} x1="424" y1="78" x2="488" y2="78" markerEnd="url(#deck-arrow)" />
      <text className={styles.dgSmall} x="456" y="150" textAnchor="middle">push — commits</text>
      <text className={styles.dgSmall} x="456" y="172" textAnchor="middle">on sync</text>
      <line className={styles.dgEdgePrimary} x1="688" y1="78" x2="752" y2="78" markerEnd="url(#deck-arrow)" />
      <text className={styles.dgSmall} x="720" y="150" textAnchor="middle">pull — deletions first</text>
      <text className={styles.dgSmall} x="720" y="172" textAnchor="middle">on sync</text>
      {/* return pull: the cluster back into your store, underneath */}
      <polyline className={styles.dgEdgePrimary} points="588,120 588,204 74,204 74,128" markerEnd="url(#deck-arrow)" />
      <text className={styles.dgSmall} x="170" y="176" textAnchor="middle">pull — import + re-embed</text>
      <text className={styles.dgSmall} x="170" y="196" textAnchor="middle">on sync</text>
      <rect className={styles.dgBox} strokeDasharray="8 6" x="290" y="182" width="150" height="44" rx="12" />
      <text className={styles.dgSmall} x="365" y="211" textAnchor="middle">judge (opt-in)</text>
      {/* nodes */}
      <rect className={styles.dgBox} x="4" y="36" width="120" height="84" rx="18" />
      <text className={styles.dgSmallBold} x="64" y="70" textAnchor="middle">your</text>
      <text className={styles.dgSmallBold} x="64" y="94" textAnchor="middle">local store</text>
      <rect className={styles.dgBox} x="156" y="36" width="150" height="84" rx="18" />
      <text className={styles.dgSmallBold} x="231" y="62" textAnchor="middle">secret guard</text>
      <text className={styles.dgSmall} x="231" y="86" textAnchor="middle">scans before</text>
      <text className={styles.dgSmall} x="231" y="106" textAnchor="middle">anything leaves</text>
      <rect className={styles.dgBox} x="334" y="36" width="90" height="84" rx="18" />
      <text className={styles.dgSmallBold} x="379" y="85" textAnchor="middle">outbox</text>
      <rect className={styles.dgBoxPrimaryFill} x="488" y="36" width="200" height="84" rx="20" />
      <text className={styles.dgTextBold} x="588" y="68" textAnchor="middle">memory cluster</text>
      <text className={styles.dgSmallBold} x="588" y="102" textAnchor="middle">one shared git repo</text>
      <rect className={styles.dgBox} x="752" y="36" width="130" height="84" rx="18" />
      <text className={styles.dgSmallBold} x="817" y="70" textAnchor="middle">friend&apos;s</text>
      <text className={styles.dgSmallBold} x="817" y="94" textAnchor="middle">local store</text>
    </svg>
  );
}

function Slide({id, index, kicker, children, className, background}) {
  return (
    <section
      id={`slide-${index + 1}-${id}`}
      data-slide={index + 1}
      className={`${styles.slide} ${className ?? ''}`}
      aria-label={`Slide ${index + 1}: ${SLIDES[index].label}`}>
      {background}
      <div className={styles.inner}>
        <div className={styles.meta}>
          <span className={styles.number}>{String(index + 1).padStart(2, '0')}</span>
          <span className={styles.kicker}>{kicker}</span>
        </div>
        {children}
      </div>
    </section>
  );
}

function Source({href, children}) {
  return (
    <p className={styles.source}>
      Source:{' '}
      {href ? (
        <Link to={href}>{children}</Link>
      ) : (
        children
      )}
    </p>
  );
}

export default function MemCoreDeck() {
  const rootRef = useRef(null);
  const slideRefs = useRef([]);
  const [active, setActive] = useState(0);
  const [present, setPresent] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);
  const [fsFailed, setFsFailed] = useState(false);
  const presentRef = useRef(false);
  const activeRef = useRef(0);
  const targetRef = useRef(0);
  const flightUntilRef = useRef(0);
  const savedScrollRef = useRef(0);
  const hintTimerRef = useRef(0);

  // the rail's active slide, mirrored for the present-mode key handler
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  const prefersReduced = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Programmatic slide steps: scrollIntoView honours .slide's
  // scroll-margin-top (sticky navbar; zero once the deck itself is
  // fullscreened, see styles) and scrolls whichever ancestor is the active
  // scroller — the page in reading mode, the fullscreened deck in present
  // mode. It also marks a short "in flight" window so rapid key repeats
  // each move exactly one slide.
  const scrollToSlide = (index) => {
    const s = slideRefs.current[index];
    if (!s) return;
    flightUntilRef.current = performance.now() + 900;
    s.scrollIntoView({block: 'start', behavior: prefersReduced() ? 'auto' : 'smooth'});
  };

  const showHint = () => {
    setHintVisible(true);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintVisible(false), 3200);
  };

  const fsElement = () =>
    document.fullscreenElement ?? document.webkitFullscreenElement ?? null;

  const restoreReading = () => {
    window.scrollTo({top: savedScrollRef.current, behavior: prefersReduced() ? 'auto' : 'smooth'});
  };

  // Enter present mode: remember where the reader was, align to the slide
  // the rail marks active, then take the deck fullscreen. Fullscreen is
  // best-effort — a denied or absent API still leaves a keyboard-driven
  // deck, and the hint then says fullscreen is unavailable.
  const enterPresent = () => {
    if (presentRef.current) return;
    savedScrollRef.current = window.scrollY;
    presentRef.current = true;
    targetRef.current = activeRef.current;
    setFsFailed(false);
    setPresent(true);
    showHint();
    scrollToSlide(activeRef.current);
    const root = rootRef.current;
    const reqFs = root?.requestFullscreen ?? root?.webkitRequestFullscreen;
    if (typeof reqFs === 'function') {
      try {
        Promise.resolve(reqFs.call(root)).catch(() => {
          setFsFailed(true);
          showHint();
        });
      } catch {
        setFsFailed(true);
      }
    } else {
      setFsFailed(true);
    }
  };

  const exitPresent = () => {
    if (!presentRef.current) return;
    presentRef.current = false;
    setPresent(false);
    const exitFs = document.exitFullscreen ?? document.webkitExitFullscreen;
    if (fsElement() && typeof exitFs === 'function') {
      Promise.resolve(exitFs.call(document)).then(restoreReading, restoreReading);
    } else {
      restoreReading();
    }
  };

  // One slide per press: while a programmatic step is still in flight the
  // base is the slide we last stepped to (so quick repeats land exactly one
  // slide each); otherwise it is whatever slide the rail currently marks.
  const advance = (dir) => {
    const base =
      performance.now() < flightUntilRef.current ? targetRef.current : activeRef.current;
    const next = Math.max(0, Math.min(SLIDES.length - 1, base + dir));
    targetRef.current = next;
    scrollToSlide(next);
  };

  // Reveal: IntersectionObserver toggles `is-visible` once, as a slide
  // approaches — rootMargin lifts the bottom edge 10% so a slide that has
  // just peeked into view starts revealing; once visible it stays visible
  // (scrolling back up never re-runs the animation). The `deck-anim` class
  // is added only once JS runs, so a no-JS visitor (and the static HTML)
  // sees every slide fully visible.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const slides = Array.from(root.querySelectorAll('section[data-slide]'));
    slideRefs.current = slides;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      slides.forEach((s) => s.classList.add(styles.isVisible));
    } else {
      root.classList.add(styles.deckAnim);
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add(styles.isVisible);
            }
          });
        },
        {threshold: 0.12, rootMargin: '0px 0px -10% 0px'},
      );
      slides.forEach((s) => io.observe(s));
      // eslint-disable-next-line consistent-return
      return () => io.disconnect();
    }
    return undefined;
  }, []);

  // Rail: the active dot follows whichever slide covers the viewport centre.
  // The same observer pattern as the reveal — an IntersectionObserver with a
  // fine threshold ladder fires whenever a slide's visible fraction crosses a
  // step, and only then are the (10) rects read. No scroll listener, so no
  // per-frame math while the user scrolls.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const slides = slideRefs.current;
    if (!slides.length) return undefined;
    const setActiveFromRects = () => {
      const centre = window.innerHeight / 2;
      let best = 0;
      let bestDist = Infinity;
      slides.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        if (r.top <= centre && r.bottom >= centre) {
          best = i;
          bestDist = -1;
          return;
        }
        const d = Math.min(Math.abs(r.top - centre), Math.abs(r.bottom - centre));
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      setActive(best);
    };
    const io = new IntersectionObserver(setActiveFromRects, {
      threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1],
    });
    slides.forEach((s) => io.observe(s));
    setActiveFromRects();
    window.addEventListener('resize', setActiveFromRects);
    return () => {
      io.disconnect();
      window.removeEventListener('resize', setActiveFromRects);
    };
  }, []);

  // Keys. Reading mode: only Alt+P is ours — PgUp/PgDn/Space/arrows keep
  // their browser defaults and scroll the page natively. Present mode:
  // the keys above step between slides instead.
  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === 'KeyP') {
        e.preventDefault();
        if (presentRef.current) exitPresent();
        else enterPresent();
        return;
      }
      if (!presentRef.current) return;
      switch (e.key) {
        case 'PageDown':
        case ' ':
        case 'ArrowDown':
        case 'ArrowRight':
          e.preventDefault();
          advance(1);
          break;
        case 'PageUp':
        case 'ArrowUp':
        case 'ArrowLeft':
          e.preventDefault();
          advance(-1);
          break;
        case 'Home':
          e.preventDefault();
          targetRef.current = 0;
          scrollToSlide(0);
          break;
        case 'End':
          e.preventDefault();
          targetRef.current = SLIDES.length - 1;
          scrollToSlide(SLIDES.length - 1);
          break;
        case 'Escape':
          e.preventDefault();
          exitPresent();
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Present mode, touch: a horizontal swipe steps slides; vertical touch
  // scrolling stays natural (nothing is prevented, listeners are passive).
  useEffect(() => {
    if (!present) return undefined;
    let sx = 0;
    let sy = 0;
    let live = false;
    const onStart = (e) => {
      const t = e.changedTouches[0];
      sx = t.clientX;
      sy = t.clientY;
      live = true;
    };
    const onEnd = (e) => {
      if (!live) return;
      live = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - sx;
      const dy = t.clientY - sy;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        advance(dx < 0 ? 1 : -1);
      }
    };
    window.addEventListener('touchstart', onStart, {passive: true});
    window.addEventListener('touchend', onEnd, {passive: true});
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchend', onEnd);
    };
  }, [present]);

  // The browser chrome itself ended fullscreen (Esc on the overlay, a
  // mobile gesture): leave present mode cleanly and put the reader back.
  useEffect(() => {
    const onFsChange = () => {
      if (!fsElement() && presentRef.current) {
        presentRef.current = false;
        setPresent(false);
        restoreReading();
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  // drop any pending hint timer with the component
  useEffect(
    () => () => {
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    },
    [],
  );

  return (
    <div
      className={`${styles.deckRoot} mem-core-deck ${present ? styles.deckPresent : ''}`}
      data-present={present ? 'true' : undefined}
      ref={rootRef}>
      <nav className={styles.rail} aria-label="Deck progress">
        {SLIDES.map((s, i) => (
          <a
            key={s.id}
            className={`${styles.dot} ${i === active ? styles.dotActive : ''} ${
              i < active ? styles.dotSeen : ''
            }`}
            href={`#slide-${i + 1}-${s.id}`}
            aria-label={`Slide ${i + 1}: ${s.label}`}
            aria-current={i === active ? 'true' : undefined}>
            <span className={styles.dotLabel}>{s.label}</span>
            <span className={styles.dotMark} />
          </a>
        ))}
      </nav>

      <button
        type="button"
        className={styles.presentBtn}
        aria-pressed={present ? 'true' : 'false'}
        onClick={(e) => {
          // blur so Space (next slide in present mode) never re-triggers
          // the button on keyup
          e.currentTarget.blur();
          if (presentRef.current) exitPresent();
          else enterPresent();
        }}>
        {present ? 'Exit present' : 'Present'}
      </button>
      {present && (
        <div
          className={`${styles.presentHint} ${hintVisible ? '' : styles.presentHintHidden}`}
          role="status"
          aria-live="polite">
          {fsFailed ? 'Fullscreen unavailable — Esc to exit' : 'Esc to exit present mode'}
        </div>
      )}

      <Slide id="hook" index={0} kicker="The problem" className={styles.slideHook}>
        <h1 className={styles.headlineXl}>
          Your AI
          <br />
          forgets everything.
        </h1>
        <p className={styles.lede}>
          Every session starts from zero. The context dies with the window. The
          useful knowledge never accumulates.
        </p>
      </Slide>

      <Slide id="problem" index={1} kicker="The problem, sharpened">
        <h2 className={styles.headline}>Three pains, every single day.</h2>
        <div className={styles.cards}>
          <div className={styles.card}>
            <span className={styles.cardIndex}>01</span>
            <h3 className={styles.cardTitle}>Re-explaining</h3>
            <p className={styles.cardText}>
              The same context, retyped into every new chat.
            </p>
          </div>
          <div className={styles.card}>
            <span className={styles.cardIndex}>02</span>
            <h3 className={styles.cardTitle}>Stale facts</h3>
            <p className={styles.cardText}>
              Flat stores give no sense of time and no way to tell a current
              fact from a stale one.
            </p>
          </div>
          <div className={styles.card}>
            <span className={styles.cardIndex}>03</span>
            <h3 className={styles.cardTitle}>Islands</h3>
            <p className={styles.cardText}>
              Knowledge stuck in one tool. Memory that cannot leave its MCP
              server helps no one else.
            </p>
          </div>
        </div>
      </Slide>

      <Slide
        id="solution"
        index={2}
        kicker="The solution"
        className={styles.slideHero}
        background={<MemoryClusters />}>
        <p className={styles.heroWord}>mem-core</p>
        <h2 className={styles.headline}>A local-first, durable memory store for AI assistants.</h2>
        <ul className={styles.pills}>
          <li>Verbatim text</li>
          <li>Typed links</li>
          <li>Measured recall</li>
        </ul>
      </Slide>

      <Slide id="how" index={3} kicker="How it works" className={styles.slideDiagram}>
        <h2 className={styles.headline}>Two legs, one honest answer.</h2>
        <p className={styles.body}>
          An exact vector leg and a BM25 lexical leg, fused by deterministic
          RRF with k = 61. Ranks, not scores, so the legs never need
          calibration.
        </p>
        <MermaidDiagram
          wide={RETRIEVAL_LR}
          narrow={RETRIEVAL_TB}
          label="Query is embedded and searched by a vector leg and a lexical leg; both ranked lists are fused by RRF with k = 61 into top-k hits, with an explanation record"
        />
      </Slide>

      <Slide id="storage" index={4} kicker="Built to last" className={styles.slideDiagram}>
        <h2 className={styles.headline}>Text is the truth. Vectors are a cache.</h2>
        <p className={styles.body}>
          SQLite holds the canonical verbatim text — and, on the default
          all-SQLite store, the vectors too. Opt into a Lance table and it
          becomes the store of record instead.
        </p>
        <MermaidDiagram
          wide={STORAGE_LR}
          narrow={STORAGE_TB}
          label="SQLite holds the canonical verbatim memories, topics, strands and the FTS5 index; the store of record for vectors is the vec0 memories_vec table under the default sqlite store, or the Lance table under the opt-in lance store, where vec0 derives a mirror and Lance FTS indexes the content column"
        />
        <p className={styles.engineStrip}>
          store of record: <strong>all-SQLite vec0 by default</strong>, Lance
          opt-in · engines: sqlite-vec + FTS5, LanceDB
        </p>
      </Slide>

      <Slide id="features" index={5} kicker="Smart features">
        <h2 className={styles.headline}>Clever where it counts. Silent where it matters.</h2>
        <ul className={styles.bigList}>
          <li>
            <strong>Dedup judge, opt in.</strong> An LLM links duplicates only
            when you turn it on. Default: off. Writing a memory stays LLM-free.
          </li>
          <li>
            <strong>Supersedes and tombstones.</strong> Fresh facts win over
            stale ones; a delete travels as a tombstone.
          </li>
          <li>
            <strong>Occurrences.</strong> A record of what you actually saw.
          </li>
          <li>
            <strong>Explanation records.</strong> Every recall says why each
            memory surfaced.
          </li>
        </ul>
      </Slide>

      <Slide id="sharing" index={6} kicker="Sharing" className={`${styles.slideDiagram} ${styles.slideSharing}`}>
        <h2 className={styles.headline}>Share a memory space. With anyone.</h2>
        <p className={styles.body}>
          Friends, teammates, whole companies: clusters — groups of related
          memories — sync over git. Deletion is final: a deleted file is the
          delete order, no tombstones. Secrets stay home.
        </p>
        <SharingDiagram />
        <SharingCycle />
        <Source href={`${DESIGN_URL}#13-clusters--sharing-memories-over-git-stages-o--j`}>
          design.md &sect;13: clusters, the git-native sync
        </Source>
        <Source href="/projects/mem-core/architecture/protocols#sharing--the-exchange-port">
          protocols.md: Sharing &mdash; the Exchange port
        </Source>
        <ul className={`${styles.pills} ${styles.pillsCompact}`}>
          <li>Changes propagate</li>
          <li>Deletes are final</li>
          <li>Secrets stay home</li>
        </ul>
      </Slide>

      <Slide id="trust" index={7} kicker="Why trust it">
        <h2 className={styles.headline}>Features land only when measured.</h2>
        <div className={styles.metrics}>
          <div className={styles.metric}>
            <span className={styles.metricLabel}>recall@3</span>
            <span className={styles.metricValue}>
              0.5137 <span className={styles.metricArrow}>&rarr;</span> 0.5902
            </span>
            <span className={styles.metricNote}>vector-only &rarr; hybrid</span>
          </div>
          <div className={styles.metric}>
            <span className={styles.metricLabel}>MRR</span>
            <span className={styles.metricValue}>
              0.5328 <span className={styles.metricArrow}>&rarr;</span> 0.6284
            </span>
            <span className={styles.metricNote}> {MRR_CI} </span>
          </div>
          <div className={styles.metric}>
            <span className={styles.metricLabel}>engines</span>
            <span className={styles.metricValue}>bit-identical</span>
            <span className={styles.metricNote}> sqlite-vec vs LanceDB: same top-3 on 68/68 questions </span>
          </div>
        </div>
        <p className={styles.body}>
          Measured on 78 real sessions, a 229-chunk corpus, 68 QA pairs, paired
          bootstraps. And the limits are written down: n = 61 scorable pairs,
          so effects below ~10 points stay invisible.
        </p>
        <Source href={RESULTS_URL}>eval/RESULTS.md &middot; design.md &sect;8 honest limits</Source>
      </Slide>

      <Slide id="quickstart" index={8} kicker="Quick start">
        <h2 className={styles.headline}>Three commands.</h2>
        <ol className={styles.commands}>
          <li>
            <span className={styles.cmdLabel}>install</span>
            <code>uv sync --extra lancedb</code>
          </li>
          <li>
            <span className={styles.cmdLabel}>ingest</span>
            <code>uv run --extra lancedb mem-core ingest session.jsonl --project orion</code>
          </li>
          <li>
            <span className={styles.cmdLabel}>recall</span>
            <code>uv run --extra lancedb mem-core recall "why did we change session auth?" -p orion --explain</code>
          </li>
        </ol>
        <Source href="/projects/mem-core/quick-start">mem-core quick start</Source>
      </Slide>

      <Slide id="close" index={9} kicker="The close" className={styles.slideHero}>
        <h2 className={styles.headlineXl}>
          Memory that
          <br />
          outlives the session.
        </h2>
        <p className={styles.lede}>
          An MCP connector is the first intended implementation. Plug it into
          your AI client and it remembers.
        </p>
        <div className={styles.links}>
          <Link className={styles.linkPrimary} to="/projects/mem-core">
            Read the deep dive
          </Link>
          <Link className={styles.link} to={REPO_URL}>
            GitHub: mem-core
          </Link>
          <Link className={styles.link} to="/projects/loci">
            loci, the MCP connector
          </Link>
        </div>
      </Slide>

    </div>
  );
}
