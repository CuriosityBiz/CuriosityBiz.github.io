import React, {useEffect, useRef, useState} from 'react';
import Link from '@docusaurus/Link';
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

/* Slide 4 — hybrid retrieval: query → two legs → RRF → hits. */
function RetrievalDiagram() {
  return (
    <svg
      className={styles.diagram}
      viewBox="0 0 900 420"
      role="img"
      aria-label="Query splits into a vector leg and a lexical leg; both ranked lists are fused by RRF into top-k hits with an explanation record">
      <ArrowMarkers />
      {/* query */}
      <rect className={styles.dgBox} x="20" y="165" width="160" height="90" rx="18" />
      <text className={styles.dgText} x="100" y="205" textAnchor="middle">
        <tspan x="100" dy="0">your</tspan>
        <tspan x="100" dy="30">question</tspan>
      </text>
      {/* vector leg */}
      <rect className={styles.dgBoxPrimary} x="250" y="50" width="220" height="90" rx="18" />
      <text className={styles.dgText} x="360" y="88" textAnchor="middle">
        <tspan x="360" dy="0">vector leg</tspan>
        <tspan x="360" dy="30" className={styles.dgSmall}>exact kNN</tspan>
      </text>
      {/* lexical leg */}
      <rect className={styles.dgBoxAccent} x="250" y="280" width="220" height="90" rx="18" />
      <text className={styles.dgText} x="360" y="318" textAnchor="middle">
        <tspan x="360" dy="0">lexical leg</tspan>
        <tspan x="360" dy="30" className={styles.dgSmall}>BM25 full text</tspan>
      </text>
      {/* RRF */}
      <rect className={styles.dgBoxPrimaryFill} x="540" y="165" width="170" height="90" rx="18" />
      <text className={styles.dgTextBold} x="625" y="203" textAnchor="middle">
        <tspan x="625" dy="0">RRF fuse</tspan>
        <tspan x="625" dy="30">k = 61</tspan>
      </text>
      {/* hits */}
      <rect className={styles.dgBox} x="760" y="165" width="130" height="90" rx="18" />
      <text className={styles.dgText} x="825" y="203" textAnchor="middle">
        <tspan x="825" dy="0">top-k</tspan>
        <tspan x="825" dy="30">hits</tspan>
      </text>
      {/* edges */}
      <line className={styles.dgEdgePrimary} x1="180" y1="195" x2="250" y2="110" markerEnd="url(#deck-arrow)" />
      <line className={styles.dgEdgeAccent} x1="180" y1="225" x2="250" y2="310" markerEnd="url(#deck-arrow-accent)" />
      <line className={styles.dgEdgePrimary} x1="470" y1="110" x2="540" y2="190" markerEnd="url(#deck-arrow)" />
      <line className={styles.dgEdgeAccent} x1="470" y1="310" x2="540" y2="230" markerEnd="url(#deck-arrow-accent)" />
      <line className={styles.dgEdge} x1="710" y1="210" x2="760" y2="210" markerEnd="url(#deck-arrow)" />
      {/* explanation record */}
      <rect className={styles.dgTag} x="540" y="300" width="350" height="52" rx="26" />
      <text className={styles.dgSmall} x="715" y="333" textAnchor="middle">
        every recall carries an explanation record
      </text>
      <path className={styles.dgEdge} d="M760 255 C 760 290, 740 300, 720 300" fill="none" />
    </svg>
  );
}

/* Slide 5 — the storage split: SQLite canonical text, Lance single-copy vectors. */
function StorageDiagram() {
  return (
    <svg
      className={styles.diagram}
      viewBox="0 0 900 480"
      role="img"
      aria-label="SQLite holds the canonical verbatim text, topics, strands and provenance; one derived Lance table holds the single copy of the vectors and is the vector store of record; the shipped sqlite-vec plus FTS5 engines read from it, LanceDB is the opt-in search backend; re-embed rebuilds the vectors from the text">
      <ArrowMarkers />
      {/* SQLite */}
      <rect className={styles.dgBoxPrimary} x="30" y="30" width="380" height="180" rx="20" />
      <text className={styles.dgTextBold} x="220" y="72" textAnchor="middle">
        SQLite — canonical
      </text>
      <text className={styles.dgSmall} x="220" y="112" textAnchor="middle">
        <tspan x="220" dy="0">verbatim text</tspan>
        <tspan x="220" dy="30">topics · strands · provenance</tspan>
        <tspan x="220" dy="30">no vector blob inside</tspan>
      </text>
      {/* Lance */}
      <rect className={styles.dgBoxPrimaryFill} x="490" y="30" width="380" height="180" rx="20" />
      <text className={styles.dgTextBold} x="680" y="72" textAnchor="middle">
        Lance table — derived
      </text>
      <text className={styles.dgSmall} x="680" y="112" textAnchor="middle">
        <tspan x="680" dy="0">the only copy of every vector</tspan>
        <tspan x="680" dy="30">vector store of record</tspan>
        <tspan x="680" dy="30">reconciled from SQLite at startup</tspan>
      </text>
      {/* rebuild arc */}
      <path
        className={styles.dgEdgeAccent}
        d="M220 210 L220 330 Q220 360 250 360 L650 360 Q680 360 680 330 L680 210"
        fill="none"
        markerEnd="url(#deck-arrow-accent)"
      />
      <rect className={styles.dgTagAccent} x="300" y="332" width="300" height="56" rx="28" />
      <text className={styles.dgSmallBold} x="450" y="368" textAnchor="middle">
        lost? mem-core re-embed
      </text>
      <rect className={styles.dgBox} x="30" y="410" width="840" height="60" rx="30" />
      <text className={styles.dgSmallBold} x="450" y="447" textAnchor="middle">
        engines read from it: sqlite-vec + FTS5 by default, LanceDB opt-in
      </text>
    </svg>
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
        <RetrievalDiagram />
      </Slide>

      <Slide id="storage" index={4} kicker="Built to last" className={styles.slideDiagram}>
        <h2 className={styles.headline}>Text is the truth. Vectors are a cache.</h2>
        <p className={styles.body}>
          SQLite holds the canonical verbatim text. One derived Lance table
          holds the only copy of your vectors; the shipped engines read from
          it. Swap the retrieval engine in config whenever you like.
        </p>
        <StorageDiagram />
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
