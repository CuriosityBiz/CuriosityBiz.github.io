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
 *
 * Storyboard v2: the deck now tells one person's story — Aisha, a
 * fictional backend engineer — across one timeline (a bad Monday, the
 * turn that afternoon, six weeks later, next Monday). Headlines, bodies
 * and the bridge lines are verbatim from the approved storyboard; time
 * words like "found in seconds" and "six weeks later" are approved
 * scene texture, not measured claims, so they stay out of Source lines.
 * No product names as hero text, no engine jargon on slides, sync stays
 * hand-run ("on sync"), and numbers read as human phrases (~6 in 10,
 * 1st or 2nd, 68 / 68, 78 sessions).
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

const RESULTS_URL =
  'https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/eval/RESULTS.md';
const DESIGN_URL =
  'https://github.com/CuriosityBiz/mem-core/blob/dc070660ffd9908c0ff9d7877aea4ed6ab7695ac/docs/design.md';
const REPO_URL = 'https://github.com/CuriosityBiz/mem-core';

/* Slide 3 — the turn: one memory store under the agent (mermaid), the
   deck's smallest diagram. She saves what she said, as she said it, into
   plain text; nothing here watches anything — the save is hers. */
const STORE_LR = `flowchart LR
  A["Aisha's agent"] -->|"save · as she said it"| S["memory store — plain text"]
  class A blue
  class S orange
`;
const STORE_TB = `flowchart TB
  A["Aisha's agent"] -->|"save · as she said it"| S["memory store — plain text"]
  class A blue
  class S orange
`;

/* Slide 4 — hybrid recall (mermaid), plain English only: her question is
   searched by meaning and by the exact term, and both ranked lists join
   into one ranked answer. LR on wide screens; TB on narrow ones so the
   labels stay legible at phone width. No engine names on the slide. */
const RECALL_LR = `flowchart LR
  Q["her question"] --> M["search by meaning"]
  Q --> T["search by the exact term"]
  M --> R["one ranked answer"]
  T --> R
  class Q blue
  class M,T orange
  class R blue
`;
const RECALL_TB = `flowchart TB
  Q["her question"] --> M["search by meaning"]
  Q --> T["search by the exact term"]
  M --> R["one ranked answer"]
  T --> R
  class Q blue
  class M,T orange
  class R blue
`;

/* Slide 5 — the survival story (mermaid), high level only: her memories
   are plain text on her own disk, kept; every search index rebuilds from
   that text, so search stays fast and recall works after any tool
   change. No store or engine names on the slide. */
const TRUTH_LR = `flowchart LR
  M["her memories"] --> K["plain text, kept"]
  K --> S["search that stays fast"]
  S --> R["recall"]
  class M blue
  class K neutral
  class S orange
  class R blue
`;

const TRUTH_TB = `flowchart TB
  M["her memories"] --> K["plain text, kept"]
  K --> S["search that stays fast"]
  S --> R["recall"]
  class M blue
  class K neutral
  class S orange
  class R blue
`;

/* Slide 7 — the sharing story (mermaid), high level only: two stores and
   one shared cluster between them. A save is local and lands at once;
   sync is a separate, hand-run push/pull cycle, so the edge labels say
   "on sync", never "automatically". The fun beat: the teammate's agent
   grabbed the same memory from the shared cluster. No git, no "local
   store" wording in the labels; no secrets or deletion talk. The
   guard/outbox/judge internals stay in protocols.md; the slide keeps its
   two Source links. */
const SHARE_LR = `flowchart LR
  AS["Aisha's store"] -->|"push · on sync"| CL["shared cluster"]
  CL -->|"pull · on sync"| TS["teammate's store"]
  CL -->|"pull · on sync"| AS
  CL -.->|"on sync"| TA["teammate's agent"]
  TA -->|"pulls the same memory<br/>grabbed from the shared cluster"| TS
  class AS,CL blue
  class TS,TA neutral
`;

const SHARE_TB = `flowchart TB
  AS["Aisha's store"] -->|"push · on sync"| CL["shared cluster"]
  CL -->|"pull · on sync"| TS["teammate's store"]
  CL -->|"pull · on sync"| AS
  CL -.->|"on sync"| TA["teammate's agent"]
  TA -->|"pulls the same memory<br/>grabbed from the shared cluster"| TS
  class AS,CL blue
  class TS,TA neutral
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
  // LR graphs only stay legible from ~1000px up (the wide LR retrieval
  // graph is ~1340 units wide); between phone and that, the single-column
  // variant reads better than a scaled-down LR one.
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

      <Slide id="hook" index={0} kicker="Monday, 9:40 a.m." className={styles.slideHook}>
        <h1 className={styles.headlineXl}>
          Her agent
          <br />
          forgot the migration.
        </h1>
        <p className={styles.lede}>
          Aisha spent last week moving a payment service with her coding
          agent. On Monday it asked her to start from the beginning.
        </p>
        <p className={styles.bridge}>
          It was not a one-off. It was the fourth time.
        </p>
      </Slide>

      <Slide id="problem" index={1} kicker="The same Monday">
        <h2 className={styles.headline}>Three things went wrong before lunch.</h2>
        <div className={styles.cards}>
          <div className={styles.card}>
            <span className={styles.cardIndex}>01</span>
            <h3 className={styles.cardTitle}>Retyping</h3>
            <p className={styles.cardText}>She retyped the same context.</p>
          </div>
          <div className={styles.card}>
            <span className={styles.cardIndex}>02</span>
            <h3 className={styles.cardTitle}>Stale facts</h3>
            <p className={styles.cardText}>
              Old notes came back as confident answers.
            </p>
          </div>
          <div className={styles.card}>
            <span className={styles.cardIndex}>03</span>
            <h3 className={styles.cardTitle}>Scattered</h3>
            <p className={styles.cardText}>
              The team's knowledge sat in six chat threads and one teammate's
              head.
            </p>
          </div>
        </div>
        <p className={styles.bridge}>
          That afternoon she gave her agent one place to remember.
        </p>
      </Slide>

      <Slide
        id="solution"
        index={2}
        kicker="The solution"
        className={`${styles.slideHero} ${styles.slideTurn}`}
        background={<MemoryClusters />}>
        <h2 className={styles.headline}>One memory store under her agent.</h2>
        <p className={styles.body}>
          Aisha points it at her project sessions. Decisions, incident notes,
          and what was tried all go in as plain text.
        </p>
        <MermaidDiagram
          wide={STORE_LR}
          narrow={STORE_TB}
          label="Aisha's agent saves what she said, as she said it, into one memory store as plain text"
        />
        <p className={styles.bridge}>
          Six weeks later, she asks it the question from Monday.
        </p>
      </Slide>

      <Slide id="how" index={3} kicker="How it works" className={styles.slideDiagram}>
        <h2 className={styles.headline}>It found the decision in seconds.</h2>
        <p className={styles.body}>
          It searches by meaning and by the exact term, then ranks both lists
          together. Every answer says why each memory showed up.
        </p>
        <MermaidDiagram
          wide={RECALL_LR}
          narrow={RECALL_TB}
          label="Her question goes to two searches at once, by meaning and by the exact term, and both ranked lists join into one ranked answer"
        />
        <p className={styles.bridge}>
          Finding it is only half the job. It has to still be there after
          every change.
        </p>
      </Slide>

      <Slide id="storage" index={4} kicker="Built to last" className={styles.slideDiagram}>
        <h2 className={styles.headline}>Her notes outlived every tool change.</h2>
        <p className={styles.body}>
          Aisha switched editors and reinstalled her machine. Her memories are
          plain text on her own disk, and every search index rebuilds from
          them.
        </p>
        <MermaidDiagram
          wide={TRUTH_LR}
          narrow={TRUTH_TB}
          label="Her memories are kept as plain text; every search index rebuilds from that text, so search stays fast and recall still works"
        />
        <p className={styles.bridge}>
          A base that survives should also keep itself tidy.
        </p>
      </Slide>

      <Slide id="features" index={5} kicker="Smart features">
        <h2 className={styles.headline}>It keeps its own knowledge base tidy.</h2>
        <ul className={styles.bigList}>
          <li>
            Duplicate notes get linked, but only when she turns that on.
          </li>
          <li>Every recall can explain itself.</li>
        </ul>
        <p className={styles.bridge}>
          A tidy base is worth more when her teammate can use it too.
        </p>
      </Slide>

      <Slide id="sharing" index={6} kicker="Sharing" className={styles.slideDiagram}>
        <h2 className={styles.headline}>Her teammate got the same facts.</h2>
        <p className={styles.body}>
          Each of them keeps a full copy on their own machine. When she runs
          sync, the same memories arrive on both.
        </p>
        <MermaidDiagram
          wide={SHARE_LR}
          narrow={SHARE_TB}
          label="On sync, Aisha's store pushes to the shared cluster and pulls back; her teammate's store pulls from the same cluster, and the teammate's agent grabs the same memory into the teammate's store"
        />
        <Source href={`${DESIGN_URL}#13-clusters--sharing-memories-over-git-stages-o--j`}>
          design.md &sect;13: clusters, the git-native sync
        </Source>
        <Source href="/projects/mem-core/architecture/protocols#sharing--the-exchange-port">
          protocols.md: Sharing &mdash; the Exchange port
        </Source>
        <p className={styles.bridge}>
          Does it really find the right memory, or does it just sound sure?
        </p>
      </Slide>

      <Slide id="trust" index={7} kicker="Why trust it">
        <h2 className={styles.headline}>Measured on real work, not vibes.</h2>
        <div className={styles.metrics}>
          <div className={styles.metric}>
            <span className={styles.metricLabel}>Finds the right memory</span>
            <span className={styles.metricValue}>~6 in 10</span>
            <span className={styles.metricNote}>
              the right memory lands in the top three suggestions on real
              sessions
            </span>
          </div>
          <div className={styles.metric}>
            <span className={styles.metricLabel}>Ranked near the top</span>
            <span className={styles.metricValue}>1st or 2nd</span>
            <span className={styles.metricNote}>
              the best match is usually the first or second thing you see —
              measured, not guessed
            </span>
          </div>
          <div className={styles.metric}>
            <span className={styles.metricLabel}>Same answers, any storage</span>
            <span className={styles.metricValue}>68 / 68</span>
            <span className={styles.metricNote}>
              switching storage never changes what you get — the same answers
              on all 68 test questions
            </span>
          </div>
        </div>
        <p className={styles.body}>
          On 78 real sessions, the right memory came up about six times in
          ten. What we could not prove is written down too.
        </p>
        <Source href={RESULTS_URL}>eval/RESULTS.md &middot; design.md &sect;8 honest limits</Source>
        <p className={styles.bridge}>
          Aisha's agent got this in three commands. So can yours.
        </p>
      </Slide>

      <Slide id="quickstart" index={8} kicker="Quick start">
        <h2 className={styles.headline}>Three commands to give your agent a memory.</h2>
        <p className={styles.body}>
          Install it, feed it a session transcript, ask it a question. The
          answer comes with the reasons why.
        </p>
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
        <p className={styles.bridge}>So what changes next Monday?</p>
      </Slide>

      <Slide id="close" index={9} kicker="Next Monday, 9:00 a.m." className={styles.slideHero}>
        <h2 className={styles.headlineXl}>
          Next Monday,
          <br />
          her agent already knew.
        </h2>
        <p className={styles.lede}>
          It opened with the migration decision, the incident notes, and the
          rejections ready. It remembered, because she gave it a place to.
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
