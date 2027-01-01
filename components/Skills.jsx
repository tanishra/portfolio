'use client';

import ScrambleText from './ScrambleText';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { skills, aiTools } from '../lib/data';

/* ── Tool metadata (self-hosted logos with letter fallback) ── */
const ICON_BASE = '/skills';

const TOOLS = {
  Python:            { icon: `${ICON_BASE}/python.svg`,      color: '#3776AB' },
  Java:              { icon: `${ICON_BASE}/java.svg`,        color: '#ED8B00' },
  FastAPI:           { icon: `${ICON_BASE}/fastapi.svg`,     color: '#009688' },
  Flask:             { icon: `${ICON_BASE}/flask.svg`,       color: '#111111' },
  LangGraph:         { icon: `${ICON_BASE}/langgraph.svg`,   color: '#161F34' },
  LangChain:         { icon: `${ICON_BASE}/langchain.svg`,   color: '#161F34' },
  PipeCat:           { icon: `${ICON_BASE}/pipecat.png`,     color: '#4F46E5' },
  DeepAgents:        { icon: `${ICON_BASE}/deepagents.svg`,  color: '#161F34', mono: 'DA' },
  Docker:            { icon: `${ICON_BASE}/docker.svg`,      color: '#2496ED' },
  Redis:             { icon: `${ICON_BASE}/redis.svg`,       color: '#DC382D' },
  PostgreSQL:        { icon: `${ICON_BASE}/postgresql.svg`,  color: '#336791' },
  Supabase:          { icon: `${ICON_BASE}/supabase.svg`,    color: '#3ECF8E' },
  Vercel:            { icon: `${ICON_BASE}/vercel.svg`,      color: '#111111' },
  Neon:              { icon: `${ICON_BASE}/neon.svg`,        color: '#00E599' },
  MongoDB:           { icon: `${ICON_BASE}/mongodb.svg`,     color: '#47A248' },
  AWS:               { icon: `${ICON_BASE}/aws.svg`,         color: '#FF9900' },
  Git:               { icon: `${ICON_BASE}/git.svg`,         color: '#F05032' },
  GitHub:            { icon: `${ICON_BASE}/github.svg`,      color: '#111111' },
  'VS Code':         { icon: `${ICON_BASE}/vscode.svg`,      color: '#007ACC' },
  Postman:           { icon: `${ICON_BASE}/postman.svg`,     color: '#FF6C37' },
  Cursor:            { icon: `${ICON_BASE}/cursor.svg`,      color: '#111111' },
  Claude:            { icon: `${ICON_BASE}/claude.svg`,      color: '#D97757' },
  ChatGPT:           { icon: `${ICON_BASE}/chatgpt.svg`,     color: '#10A37F' },
  Gemini:            { icon: `${ICON_BASE}/gemini.svg`,      color: '#4285F4' },
  ElevenLabs:        { icon: `${ICON_BASE}/elevenlabs.svg`,  color: '#111111' },
  Deepgram:          { icon: `${ICON_BASE}/deepgram.svg`,    color: '#13EF95' },
  LiveKit:           { icon: `${ICON_BASE}/livekit.svg`,     color: '#002CF2' },
  Pinecone:          { icon: `${ICON_BASE}/pinecone.svg`,    color: '#00B388' },
  Weaviate:          { icon: `${ICON_BASE}/weaviate.svg`,    color: '#00D09F' },
  LangSmith:         { icon: `${ICON_BASE}/langsmith.png`,   color: '#1C3C3C' },
  Langfuse:          { icon: `${ICON_BASE}/langfuse.png`,    color: '#111111' },
  DeepEval:          { icon: `${ICON_BASE}/deepeval.png`,    color: '#C4614A' },
  Mem0:              { icon: `${ICON_BASE}/mem0.png`,        color: '#4F46E5' },
  Tavily:            { icon: `${ICON_BASE}/tavily.png`,      color: '#8B5CF6' },
  n8n:               { icon: `${ICON_BASE}/n8n.svg`,         color: '#FF6D5A' },
  Zapier:            { icon: `${ICON_BASE}/zapier.svg`,      color: '#FF4F00' },
  'Claude Code':     { icon: `${ICON_BASE}/claude.svg`,      color: '#D97757' },
  Devin:             { icon: `${ICON_BASE}/devin.png`,       color: '#1E40AF' },
  'Google Antigravity': { icon: `${ICON_BASE}/antigravity.png`, color: '#4285F4' },
  'Sarvam AI':       { icon: `${ICON_BASE}/sarvam.png`,      color: '#7C3AED' },
};

const GROUPS = [
  {
    id: 'frameworks',
    title: 'Frameworks & agents',
    glow: '#1C3C3C',
    tools: ['FastAPI', 'Flask', 'LangGraph', 'LangChain', 'PipeCat', 'DeepAgents'],
  },
  {
    id: 'voice',
    title: 'Voice & realtime',
    glow: '#13EF95',
    tools: aiTools
      .filter((tool) => tool.category === 'Voice' && tool.name !== 'PipeCat')
      .map((tool) => tool.name),
  },
  {
    id: 'models',
    title: 'Models & reasoning',
    glow: '#D97757',
    tools: ['Claude', 'ChatGPT', 'Gemini', 'Tavily'],
  },
  {
    id: 'data',
    title: 'Cloud & data',
    glow: '#336791',
    tools: [
      ...skills.infrastructure.filter((name) => name !== 'Vercel'),
      'Pinecone',
      'Weaviate',
      'Mem0',
    ],
  },
  {
    id: 'quality',
    title: 'Quality & observability',
    glow: '#C4614A',
    tools: ['LangSmith', 'Langfuse', 'DeepEval'],
  },
  {
    id: 'ship',
    title: 'Build & automate',
    glow: '#FF6D5A',
    tools: [...skills.languages, ...skills.tools, 'Vercel', 'n8n', 'Zapier'],
  },
];

// Inner → outer ring assignment (few tools inside, many outside)
// Group indices: 0 frameworks, 1 voice, 2 models, 3 data, 4 quality, 5 ship
const RING_OF_GROUP = [3, 2, 1, 4, 0, 5];
const GROUP_OF_RING = [4, 2, 1, 0, 3, 5];
const RADII_DESKTOP = [0.44, 0.54, 0.64, 0.75, 0.87, 1.0];
const RADII_MOBILE = [0.52, 0.61, 0.7, 0.79, 0.89, 1.0];

const BUBBLES = GROUPS.flatMap((group, gi) =>
  group.tools.map((toolName, ti) => ({
    key: `${gi}-${toolName}`,
    gi,
    ti,
    toolName,
    ringIdx: RING_OF_GROUP[gi],
    base: ti / group.tools.length + RING_OF_GROUP[gi] * 0.13,
    speed: 0.024 + (5 - RING_OF_GROUP[gi]) * 0.006,
  }))
);

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function ellipseArcTable(rx, ry, samples = 360) {
  const lengths = [0];
  let prevX = rx;
  let prevY = 0;
  let total = 0;
  for (let i = 1; i <= samples; i += 1) {
    const angle = (i / samples) * Math.PI * 2;
    const x = Math.cos(angle) * rx;
    const y = Math.sin(angle) * ry;
    total += Math.hypot(x - prevX, y - prevY);
    lengths.push(total);
    prevX = x;
    prevY = y;
  }
  return { rx, ry, samples, lengths, total };
}

function pointAtFraction(table, u) {
  const wrapped = ((u % 1) + 1) % 1;
  const target = wrapped * table.total;
  let lo = 0;
  let hi = table.samples;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (table.lengths[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  const idx = Math.max(1, lo);
  const len0 = table.lengths[idx - 1];
  const len1 = table.lengths[idx];
  const frac = len1 > len0 ? (target - len0) / (len1 - len0) : 0;
  const angle = ((idx - 1 + frac) / table.samples) * Math.PI * 2;
  return { x: Math.cos(angle) * table.rx, y: Math.sin(angle) * table.ry, angle };
}

function formatTitle(title) {
  const parts = title.split(' & ');
  if (parts.length !== 2) return title;
  return (
    <>
      {parts[0]} <em>&amp;</em> {parts[1]}
    </>
  );
}

function ToolIcon({ name }) {
  const meta = TOOLS[name];
  const [failed, setFailed] = useState(false);
  if (!meta) return null;
  const fallback = meta.mono || name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase();
  if (!meta.icon || failed) {
    return (
      <span className="core-tool-mono" style={{ color: meta.color }}>
        {fallback}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- self-hosted local logos
    <img src={meta.icon} alt="" loading="eager" decoding="async" onError={() => setFailed(true)} />
  );
}

export default function Skills() {
  const [layout, setLayout] = useState(null);
  const [active, setActive] = useState(0);
  const [hover, setHover] = useState(null);

  const trackRef = useRef(null);
  const stickyRef = useRef(null);
  const stageRef = useRef(null);
  const dialRef = useRef(null);
  const tipRef = useRef(null);
  const bubbleElsRef = useRef([]);
  const geometryRef = useRef({ tables: null, rings: [], cx: 0, cy: 0, w: 0, h: 0, ui: 0.6 });
  const progressRef = useRef(0);
  const hoverRef = useRef(null);
  const visGroupRef = useRef(0);

  const visGroup = hover !== null ? hover : active;

  useEffect(() => {
    visGroupRef.current = visGroup;
  }, [visGroup]);

  // Measure stage + orbiting rings on mount / resize
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    const measure = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!w || !h) return;
      const mobile = w < 640;
      const baseRy = mobile ? 0.44 : 0.35;
      const ryFactors = [baseRy - 0.012, baseRy - 0.006, baseRy, baseRy + 0.006, baseRy + 0.012, baseRy + 0.018];
      const maxRy = ryFactors[ryFactors.length - 1];
      const maxRx = Math.max(96, Math.min(w * 0.44, (h / 2 - 48) / maxRy));
      const ui = clamp(w / 1150, 0.6, 1);
      const fractions = mobile ? RADII_MOBILE : RADII_DESKTOP;
      const radii = fractions.map((fraction) => maxRx * fraction);
      const rings = radii.map((rx, r) => ({ rx, ry: rx * ryFactors[r] }));
      const tables = rings.map((ring) => ellipseArcTable(ring.rx, ring.ry));
      const geo = { w, h, cx: w / 2, cy: h / 2, ui, rings, tables };
      geometryRef.current = geo;
      stage.style.setProperty('--ui', ui.toFixed(3));
      stage.style.setProperty('--bubble', `${(46 * ui).toFixed(1)}px`);
      bubbleElsRef.current = Array.from(stage.querySelectorAll('.core-tool'));
      setLayout(geo);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  // Scroll-driven active group (pinned track)
  useEffect(() => {
    let raf = 0;

    const update = () => {
      raf = 0;
      const track = trackRef.current;
      const sticky = stickyRef.current;
      if (!track || !sticky) return;
      const stickyTop = parseFloat(window.getComputedStyle(sticky).top) || 0;
      const rect = track.getBoundingClientRect();
      const distance = track.offsetHeight - sticky.offsetHeight;
      const p = distance > 0 ? clamp((stickyTop - rect.top) / distance, 0, 1) : 0;
      progressRef.current = p;
      const index = Math.min(GROUPS.length - 1, Math.max(0, Math.floor(p * GROUPS.length)));
      setActive((prev) => (prev === index ? prev : index));
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Orbital motion: trade-time + scroll + dial rotation
  useEffect(() => {
    let raf = 0;
    let last = 0;
    let time = 0;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (!last) last = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (!reduce) {
        time += dt * (hoverRef.current !== null ? 0.06 : 1);
      }
      const geo = geometryRef.current;
      if (!geo.tables || !geo.tables.length) return;
      const p = progressRef.current;
      const nodes = bubbleElsRef.current;
      for (let i = 0; i < BUBBLES.length; i += 1) {
        const el = nodes[i];
        if (!el) continue;
        const b = BUBBLES[i];
        const table = geo.tables[b.ringIdx];
        const u = b.base + (reduce ? 0 : time * b.speed) + p * 0.8;
        const point = pointAtFraction(table, u);
        const depth = (Math.sin(point.angle) + 1) / 2;
        const boost = b.gi === visGroupRef.current ? 1.07 : 1;
        const scale = (0.84 + depth * 0.18) * boost;
        el.style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        el.style.zIndex = String(Math.round(8 + depth * 34));
      }
      if (dialRef.current) {
        const deg = p * 150 + (reduce ? 0 : time * 2.2);
        dialRef.current.style.transform = `translate(-50%, -50%) rotate(${deg.toFixed(1)}deg)`;
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const jumpTo = (groupIndex) => {
    const track = trackRef.current;
    const sticky = stickyRef.current;
    if (!track || !sticky) return;
    const stickyTop = parseFloat(window.getComputedStyle(sticky).top) || 0;
    const trackTop = window.scrollY + track.getBoundingClientRect().top;
    const distance = track.offsetHeight - sticky.offsetHeight;
    const targetP = (groupIndex + 0.5) / GROUPS.length;
    const targetY = trackTop - stickyTop + targetP * distance;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const lenis = window.__lenis;
    if (!prefersReduced && lenis?.scrollTo) {
      lenis.scrollTo(targetY, { duration: 0.85 });
    } else {
      window.scrollTo({ top: targetY, behavior: prefersReduced ? 'auto' : 'smooth' });
    }
  };

  const positionTip = (event) => {
    const tip = tipRef.current;
    const stage = stageRef.current;
    if (!tip || !stage) return;
    const rect = stage.getBoundingClientRect();
    const x = clamp(event.clientX - rect.left, 4, rect.width - 4);
    const y = clamp(event.clientY - rect.top, 26, rect.height - 26);
    tip.classList.add('is-visible');
    const flipLeft = x + 16 + tip.offsetWidth > rect.width - 4;
    tip.classList.toggle('is-left', flipLeft);
    tip.style.left = `${x.toFixed(1)}px`;
    tip.style.top = `${y.toFixed(1)}px`;
  };

  const showTip = (text, event) => {
    const tip = tipRef.current;
    if (!tip) return;
    tip.textContent = text;
    positionTip(event);
  };

  const hideTip = () => {
    tipRef.current?.classList.remove('is-visible');
  };

  const handleRingEnter = (groupIndex, event) => {
    showTip(GROUPS[groupIndex].title, event);
    hoverRef.current = groupIndex;
    setHover(groupIndex);
  };

  const handleRingLeave = (groupIndex) => {
    hideTip();
    if (hoverRef.current === groupIndex) {
      hoverRef.current = null;
      setHover(null);
    }
  };

  const handleToolEnter = (bubble, event) => {
    showTip(bubble.toolName, event);
    hoverRef.current = bubble.gi;
    setHover(bubble.gi);
  };

  const handleToolLeave = (groupIndex) => {
    hideTip();
    if (hoverRef.current === groupIndex) {
      hoverRef.current = null;
      setHover(null);
    }
  };

  const activeRing = RING_OF_GROUP[visGroup];
  const stageStyle = { '--g': GROUPS[visGroup].glow };

  return (
    <section id="skills" className="skills-type-section">
      <div className="skills-type-track" ref={trackRef}>
        <div className="skills-type-sticky" ref={stickyRef}>
          <div className="skills-type-inner">
            <header className="skills-type-head">
              <ScrambleText className="section-label" text="03 — Skills" />
              <div className="section-divider" style={{ marginTop: 12 }} />
              <h2 className="skills-type-heading">
                Engineering <span className="gradient-text skills-type-heading-accent">Intelligence.</span>
              </h2>
            </header>

            <div
              className="core-stage"
              ref={stageRef}
              data-ready={layout ? 'true' : 'false'}
              style={stageStyle}
              role="group"
              aria-label="Skill groups orbiting the active group title"
            >
              <div className="core-aura" aria-hidden="true" />

              <svg
                className="core-rings"
                viewBox={layout ? `0 0 ${layout.w} ${layout.h}` : undefined}
                preserveAspectRatio="none"
              >
                {layout &&
                  [0, 1, 2, 3, 4, 5].map((r) => {
                    const ring = layout.rings[r];
                    const groupIndex = GROUP_OF_RING[r];
                    const isActive = r === activeRing;
                    return (
                      <g key={r}>
                        <ellipse
                          className={`core-ring-visual${isActive ? ' is-active' : ''}`}
                          cx={layout.cx}
                          cy={layout.cy}
                          rx={ring.rx}
                          ry={ring.ry}
                          fill="none"
                          stroke={isActive ? 'rgba(196, 97, 74, 0.55)' : 'rgba(17, 17, 17, 0.11)'}
                          strokeWidth={isActive ? 1.7 : 1}
                          strokeDasharray={isActive ? 'none' : '2 7'}
                          pointerEvents="none"
                        />
                        <ellipse
                          className={`core-ring-hit${isActive ? ' is-active' : ''}`}
                          cx={layout.cx}
                          cy={layout.cy}
                          rx={ring.rx}
                          ry={ring.ry}
                          fill="none"
                          stroke="transparent"
                          strokeWidth={26}
                          role="button"
                          tabIndex={0}
                          aria-label={`Jump to ${GROUPS[groupIndex].title}`}
                          onPointerEnter={(event) => handleRingEnter(groupIndex, event)}
                          onPointerMove={positionTip}
                          onPointerLeave={() => handleRingLeave(groupIndex)}
                          onClick={() => jumpTo(groupIndex)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              jumpTo(groupIndex);
                            }
                          }}
                        />
                      </g>
                    );
                  })}
              </svg>

              <div className="core-type">
                <div className="core-type-dial" ref={dialRef} aria-hidden="true">
                  <svg viewBox="0 0 200 200">
                    <circle cx="100" cy="100" r="93" fill="none" stroke="rgba(17,17,17,0.13)" strokeWidth="0.6" strokeDasharray="0.7 4.6" />
                    <circle cx="100" cy="100" r="86" fill="none" stroke="rgba(196,97,74,0.34)" strokeWidth="0.7" strokeDasharray="1.5 9" />
                    <circle cx="100" cy="100" r="78" fill="none" stroke="rgba(17,17,17,0.06)" strokeWidth="0.6" />
                  </svg>
                </div>
                <div className="core-type-title">
                  <AnimatePresence initial={false}>
                    <motion.h3
                      key={visGroup}
                      className="core-type-heading"
                      initial={{ opacity: 0, y: 22, filter: 'blur(4px)' }}
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      exit={{ opacity: 0, y: -20, filter: 'blur(4px)' }}
                      transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                    >
                      {formatTitle(GROUPS[visGroup].title)}
                    </motion.h3>
                  </AnimatePresence>
                </div>
              </div>

              <div className="core-tools">
                {BUBBLES.map((bubble) => (
                  <button
                    key={bubble.key}
                    type="button"
                    className={`core-tool${bubble.gi === visGroup ? ' is-active' : ''}`}
                    data-name={bubble.toolName}
                    data-group={bubble.gi}
                    aria-label={`${bubble.toolName} — jump to ${GROUPS[bubble.gi].title}`}
                    tabIndex={-1}
                    style={{ '--c': TOOLS[bubble.toolName].color }}
                    onPointerEnter={(event) => handleToolEnter(bubble, event)}
                    onPointerMove={positionTip}
                    onPointerLeave={() => handleToolLeave(bubble.gi)}
                    onClick={() => jumpTo(bubble.gi)}
                  >
                    <ToolIcon name={bubble.toolName} />
                  </button>
                ))}
              </div>

              <div className="core-hover-tip" ref={tipRef} aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
