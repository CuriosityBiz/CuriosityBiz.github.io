import React, {useEffect, useRef, useState} from 'react';
import Link from '@docusaurus/Link';
import Mermaid from '@theme/Mermaid';
import styles from './styles.module.css';

/**
 * mem-core pitch deck — Guy Kawasaki's 10-20-30 rule as a scroll-driven
 * vertical deck. Exactly 10 slides, each a full viewport; a slide reveals
 * itself (fade + translate-up, staggered children) when ~35% of it enters
 * the viewport. A progress rail on the right edge tracks the active slide.
 * No click controls: pure scroll, keyboard scrolling stays native.
 *
 * Every claim here is sourced from the mem-core repo (README.md,
 * docs/design.md, eval/RESULTS.md at commit c427bc5) and the loci repo.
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
  'https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/docs/design.md';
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
  V --> R["RRF fuse, k = 61<br/>ranks, not scores"]
  L --> R
  R --> H["top-k hits"]
  R -.-> X["explanation record<br/>both leg lists<br/>fused order"]
  classDef blue fill:#eaf0ff,stroke:#2160fd,stroke-width:2px,color:#1b1f23
  classDef orange fill:#fdeae5,stroke:#f13e1b,stroke-width:2px,color:#1b1f23
  classDef neutral fill:#f4f5f7,stroke:#c9ced6,stroke-width:1.5px,color:#595959
  class V,E blue
  class L orange
  class X neutral`;
const RETRIEVAL_TB = `flowchart TB
  Q["your question"] --> E["embed query"]
  E --> V["vector leg<br/>exact kNN<br/>2× top-k"]
  Q --> L["lexical leg<br/>BM25 full text<br/>2× top-k"]
  V --> R["RRF fuse, k = 61<br/>ranks, not scores"]
  L --> R
  R --> H["top-k hits"]
  R -.-> X["explanation record<br/>both leg lists<br/>fused order"]
  classDef blue fill:#eaf0ff,stroke:#2160fd,stroke-width:2px,color:#1b1f23
  classDef orange fill:#fdeae5,stroke:#f13e1b,stroke-width:2px,color:#1b1f23
  classDef neutral fill:#f4f5f7,stroke:#c9ced6,stroke-width:1.5px,color:#595959
  class V,E blue
  class L orange
  class X neutral`;

/* Slide 5 — the storage split (mermaid): SQLite canonical, Lance derived and
   the vector store of record; default engines sqlite-vec + FTS5, LanceDB opt-in. */
const STORAGE_LR = `flowchart LR
  subgraph SQL["SQLite — canonical"]
    direction TB
    M["memories<br/>verbatim text, no vector blob"]
    T["topics"]
    S["strands"]
    F["FTS5 lexical index<br/>default engine"]
  end
  subgraph LANCE["Lance table — derived, vector store of record"]
    direction TB
    V["vector column<br/>the only copy of every vector"]
    C["content column"]
  end
  M -->|"republish text + metadata"| V
  M --> C
  V -->|"derive mirror"| VEC["vec0 index<br/>default vector engine"]
  C -->|"indexed by"| LF["Lance FTS<br/>opt-in engine"]
  F -.-> M
  classDef blue fill:#eaf0ff,stroke:#2160fd,stroke-width:2px,color:#1b1f23
  classDef neutral fill:#f4f5f7,stroke:#c9ced6,stroke-width:1.5px,color:#595959
  classDef orange fill:#fdeae5,stroke:#f13e1b,stroke-width:1.5px,color:#1b1f23
  class V,C blue
  class VEC neutral
  class LF orange`;
const STORAGE_TB = `flowchart TB
  TS["SQLite — canonical<br/>memories (verbatim text)<br/>topics · strands · FTS5 (default)"]
  TS -->|"republish"| V["Lance table — derived<br/>vector store of record<br/>vector column: the only<br/>copy of every vector"]
  TS --> C["Lance content column"]
  V -->|"mirror"| VEC["vec0 index<br/>default vector engine"]
  C -->|"indexed by"| LF["Lance FTS<br/>opt-in engine"]
  classDef blue fill:#eaf0ff,stroke:#2160fd,stroke-width:2px,color:#1b1f23
  classDef neutral fill:#f4f5f7,stroke:#c9ced6,stroke-width:1.5px,color:#595959
  classDef orange fill:#fdeae5,stroke:#f13e1b,stroke-width:1.5px,color:#1b1f23
  class V,C blue
  class VEC neutral
  class LF orange`;


function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 700px)');
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return narrow;
}

function MermaidDiagram({wide, narrow, label}) {
  const isNarrow = useNarrow();
  const text = isNarrow ? narrow : wide;
  return (
    <div className={styles.mermaid} role="img" aria-label={label} data-mermaid={isNarrow ? 'tb' : 'lr'}>
      <Mermaid value={text} />
    </div>
  );
}

/* Slide 2 — memory clusters (decorative): two topic clusters stay lit, the
   third dissolves. ~20 dots, fixed viewBox positions, no false precision. */
const CLUSTERS = [
  {cls: 'blue', cx: 150, cy: 120, r: 58, n: 8},
  {cls: 'mauve', cx: 400, cy: 110, r: 62, n: 8},
  {cls: 'orange fading', cx: 650, cy: 125, r: 36, n: 5},
];
const DOTS = CLUSTERS.flatMap((c) =>
  Array.from({length: c.n}, (_, i) => {
    // deterministic "scattered" offsets inside the cluster radius (no RNG)
    const a = (i * 2.39996 + c.cx) % (Math.PI * 2);
    const d = c.r * (0.25 + ((i * 37) % 7) / 9);
    return {
      key: `${c.cx}-${i}`,
      cls: c.cls,
      x: Math.round(c.cx + Math.cos(a) * d),
      y: Math.round(c.cy + Math.sin(a) * d * 0.8),
      r: 3.5 + ((i * 7) % 3),
    };
  }),
);

function MemoryClusters() {
  return (
    <div className={styles.clusterPanel} aria-hidden="true">
      <svg className={styles.clusterSvg} viewBox="0 0 800 250" focusable="false">
        {DOTS.map((d, i) => (
          <circle
            key={d.key}
            className={`${styles.clusterDot} ${styles[`dot_${d.cls.split(' ')[0]}`]} ${
              d.cls.includes('fading') ? styles.dotFading : ''
            }`}
            cx={d.x}
            cy={d.y}
            r={d.r}
            style={{'--d': `${(i % 5) * 0.35}s`}}
          />
        ))}
      </svg>
    </div>
  );
}

/* Slide 7 — sharing: members ↔ shared memory space over any git remote. */
function SharingDiagram() {
  return (
    <svg
      className={styles.diagram}
      viewBox="0 30 900 340"
      role="img"
      aria-label="You, a teammate, a friend and a whole company each keep a full local store and sync it both ways with a shared memory space over any git remote">
      <ArrowMarkers />
      {/* center */}
      <rect className={styles.dgBoxPrimaryFill} x="260" y="140" width="380" height="120" rx="20" />
      <text className={styles.dgTextBold} x="450" y="190" textAnchor="middle">
        <tspan x="450" dy="0">shared memory space</tspan>
        <tspan x="450" dy="34" className={styles.dgSmallBold}>any git remote</tspan>
      </text>
      {/* members */}
      <rect className={styles.dgBox} x="30" y="40" width="200" height="80" rx="18" />
      <text className={styles.dgText} x="130" y="88" textAnchor="middle">you</text>
      <rect className={styles.dgBox} x="30" y="280" width="200" height="80" rx="18" />
      <text className={styles.dgText} x="130" y="328" textAnchor="middle">teammate</text>
      <rect className={styles.dgBox} x="670" y="40" width="200" height="80" rx="18" />
      <text className={styles.dgText} x="770" y="88" textAnchor="middle">a friend</text>
      <rect className={styles.dgBox} x="650" y="280" width="230" height="80" rx="18" />
      <text className={styles.dgText} x="765" y="328" textAnchor="middle">whole company</text>
      {/* two-way edges */}
      <line className={styles.dgEdgePrimary} x1="230" y1="90" x2="260" y2="170" markerStart="url(#deck-arrow)" markerEnd="url(#deck-arrow)" />
      <line className={styles.dgEdgePrimary} x1="230" y1="310" x2="260" y2="230" markerStart="url(#deck-arrow)" markerEnd="url(#deck-arrow)" />
      <line className={styles.dgEdgePrimary} x1="670" y1="90" x2="640" y2="170" markerStart="url(#deck-arrow)" markerEnd="url(#deck-arrow)" />
      <line className={styles.dgEdgePrimary} x1="650" y1="310" x2="640" y2="230" markerStart="url(#deck-arrow)" markerEnd="url(#deck-arrow)" />
    </svg>
  );
}

function Slide({id, index, kicker, children, className}) {
  return (
    <section
      id={`slide-${index + 1}-${id}`}
      data-slide={index + 1}
      className={`${styles.slide} ${className ?? ''}`}
      aria-label={`Slide ${index + 1}: ${SLIDES[index].label}`}>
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

  // Reveal: IntersectionObserver at ~0.35 toggles `is-visible` per slide.
  // The `deck-anim` class is added only once JS runs, so a no-JS visitor
  // (and the static HTML) sees every slide fully visible.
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
        {threshold: 0.35},
      );
      slides.forEach((s) => io.observe(s));
      // eslint-disable-next-line consistent-return
      return () => io.disconnect();
    }
    return undefined;
  }, []);

  // Rail: the active dot follows whichever slide covers the viewport centre.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const centre = window.innerHeight / 2;
      let best = 0;
      let bestDist = Infinity;
      slideRefs.current.forEach((s, i) => {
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
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, {passive: true});
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className={`${styles.deckRoot} mem-core-deck`} ref={rootRef}>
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
        <MemoryClusters />
      </Slide>

      <Slide id="solution" index={2} kicker="The solution" className={styles.slideHero}>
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
          SQLite holds the canonical verbatim text. One derived Lance table
          holds the only copy of your vectors.
        </p>
        <MermaidDiagram
          wide={STORAGE_LR}
          narrow={STORAGE_TB}
          label="SQLite holds the canonical verbatim memories, topics, strands and the FTS5 index; a derived Lance table holds the vector column with the only copy of every vector and a content column; a vec0 mirror derives from it and Lance FTS indexes the content"
        />
        <p className={styles.engineStrip}>
          engines read from it: <strong>sqlite-vec + FTS5 by default</strong>, LanceDB opt-in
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

      <Slide id="sharing" index={6} kicker="Sharing" className={styles.slideDiagram}>
        <h2 className={styles.headline}>Share a memory space. With anyone.</h2>
        <p className={styles.body}>
          Friends, teammates, whole companies: one shared memory space over any
          git remote.
        </p>
        <SharingDiagram />
        <Source href={`${DESIGN_URL}#13-palaces--sharing-memories-over-git-stages-o--j`}>
          design.md &sect;13: palaces, the git-native sync (landing in stages)
        </Source>
        <ul className={`${styles.pills} ${styles.pillsCompact}`}>
          <li>Changes propagate</li>
          <li>Deletes propagate</li>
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
        <Source href="/docs/mem-core/quick-start">mem-core quick start</Source>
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
          <Link className={styles.linkPrimary} to="/docs/mem-core">
            Read the deep dive
          </Link>
          <Link className={styles.link} to={REPO_URL}>
            GitHub: mem-core
          </Link>
          <Link className={styles.link} to="/docs/loci">
            loci, the MCP connector
          </Link>
        </div>
      </Slide>

    </div>
  );
}
