'use client';

import {useEffect, useRef, useState} from 'react';
import {cn} from '@/lib/utils';
import {DEFAULT_OFFICES, LAND, MAP_COLS, MAP_LAT_TOP, MAP_ROWS, MAP_STEP, type MapOffice} from './world-map-data';
import './world-map.css';

export type {MapOffice} from './world-map-data';

export type WorldMapProps = {
  /** The pins. Each one needs a name, a lat and a lon. Add `address` lines for the hover card. */
  offices?: MapOffice[];
  /** Draws glowing curved lines that travel between random pins. Default true. */
  connections?: boolean;
  className?: string;
};

type Point = {x: number; y: number};
type Arc = {a: number; b: number; A: Point; B: Point; c1: Point; c2: Point; t0: number; dur: number; arrived: boolean};
type Ring = {x: number; y: number; t0: number};
type Api = {show: (i: number) => void; hide: (i: number) => void; current: () => number};

const MIN_MAP_WIDTH = 980;
const TAU = Math.PI * 2;
/** Pairs used for the still picture when the visitor prefers reduced motion. */
const STILL_PAIRS: [number, number][] = [[0, 9], [7, 17], [17, 26], [3, 7], [5, 16]];

function parseColor(value: string, fallback: number[]): number[] {
  const c = value.trim();
  if (c[0] === '#') {
    // #rgb, #rgba, #rrggbb and #rrggbbaa. Build tools often turn rgba() into the last one.
    let h = c.slice(1);
    if (h.length === 3 || h.length === 4) h = h.split('').map((x) => x + x).join('');
    if (h.length !== 6 && h.length !== 8) return fallback;
    const n = parseInt(h.slice(0, 6), 16);
    const a = h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1;
    return Number.isNaN(n) || Number.isNaN(a) ? fallback : [n >> 16, (n >> 8) & 255, n & 255, a];
  }
  // rgb(1, 2, 3), rgba(1, 2, 3, .5) and rgb(1 2 3 / 50%)
  const m = c.match(/[\d.]+%?/g);
  if (!m || m.length < 3) return fallback;
  const v = m.map((x) => (x.endsWith('%') ? parseFloat(x) / 100 : parseFloat(x)));
  return [v[0], v[1], v[2], v[3] ?? 1];
}

/**
 * The world drawn as dots, with a pin for each office. Hover a pin to see its address.
 * It fills its parent, so put it inside a box with `position: relative`.
 */
export default function WorldMap({offices = DEFAULT_OFFICES, connections = true, className}: WorldMapProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const dotsRef = useRef<HTMLCanvasElement>(null);
  const arcsRef = useRef<HTMLCanvasElement>(null);
  const pinRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const apiRef = useRef<Api | null>(null);
  /** Kept outside the effect so a resize does not play the reveal again. */
  const revealRef = useRef(0);

  const [width, setWidth] = useState(0);
  const [activePin, setActivePin] = useState<number | null>(null);
  const [tip, setTip] = useState({i: 0, x: 0, y: 0, on: false});

  // Follow the width of the parent.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const mapW = width ? Math.max(width, MIN_MAP_WIDTH) : 0;
  const cellSize = mapW / MAP_COLS;
  const mapH = cellSize * MAP_ROWS;

  useEffect(() => {
    const wrap = wrapRef.current;
    const dots = dotsRef.current;
    const arcCanvas = arcsRef.current;
    if (!wrap || !dots || !arcCanvas || !mapW) return;
    const ctx = dots.getContext('2d');
    const actx = arcCanvas.getContext('2d');
    if (!ctx || !actx) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cell = mapW / MAP_COLS;
    const H = cell * MAP_ROWS;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [dots, arcCanvas]) {
      c.width = Math.round(mapW * dpr);
      c.height = Math.round(H * dpr);
    }
    if (reduce) revealRef.current = 1.2;

    const count = offices.length;
    const glow = new Array<number>(count).fill(0);
    const aim = new Array<number>(count).fill(0);
    const pos: Point[] = offices.map((o) => ({x: ((o.lon + 180) / 360) * mapW, y: ((MAP_LAT_TOP - o.lat) / MAP_STEP) * cell}));
    const grid: Point[] = offices.map((o) => ({x: ((o.lon + 180) / 360) * MAP_COLS, y: (MAP_LAT_TOP - o.lat) / MAP_STEP}));

    let dotColor = [0, 0, 0, 0.14];
    let pinColor = [53, 99, 233, 1];
    const readColors = () => {
      const cs = getComputedStyle(wrap);
      dotColor = parseColor(cs.getPropertyValue('--wm-dot'), dotColor);
      pinColor = parseColor(cs.getPropertyValue('--wm-pin'), pinColor);
    };

    let active = -1;
    let raf = 0;
    let arcRaf = 0;
    let running = false;
    let visible = true;
    let arcs: Arc[] = [];
    let rings: Ring[] = [];
    let nextAt = 0;
    const timers = new Set<number>();

    /* ---------- the dots ---------- */
    const paint = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, mapW, H);
      const r = cell * 0.3;
      const reach = 7;
      const reveal = revealRef.current;
      for (let y = 0; y < MAP_ROWS; y++) {
        for (let x = 0; x < MAP_COLS; x++) {
          if (!LAND[y * MAP_COLS + x]) continue;
          const k = reveal * 1.25 - (x / MAP_COLS) * 0.9 - (y / MAP_ROWS) * 0.1;
          if (k <= 0) continue;
          const a = Math.min(1, k * 3);
          let g = 0;
          for (let i = 0; i < count; i++) {
            if (glow[i] < 0.01) continue;
            const d = Math.hypot(x + 0.5 - grid[i].x, y + 0.5 - grid[i].y);
            if (d < reach) g = Math.max(g, glow[i] * (1 - d / reach) ** 0.6);
          }
          const cr = dotColor[0] + (pinColor[0] - dotColor[0]) * g;
          const cg = dotColor[1] + (pinColor[1] - dotColor[1]) * g;
          const cb = dotColor[2] + (pinColor[2] - dotColor[2]) * g;
          const ca = (dotColor[3] + (1 - dotColor[3]) * g * 0.85) * a;
          ctx.fillStyle = `rgba(${cr | 0},${cg | 0},${cb | 0},${ca})`;
          ctx.beginPath();
          ctx.arc((x + 0.5) * cell, (y + 0.5) * cell, r * (1 + g * 0.25), 0, TAU);
          ctx.fill();
        }
      }
    };
    const tick = () => {
      let more = false;
      if (revealRef.current < 1.2) {
        revealRef.current = Math.min(1.2, revealRef.current + 0.012);
        more = true;
      }
      for (let i = 0; i < count; i++) {
        const d = aim[i] - glow[i];
        if (Math.abs(d) > 0.005) {
          glow[i] += d * 0.16;
          more = true;
        } else glow[i] = aim[i];
      }
      paint();
      raf = more ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const flare = (i: number) => {
      aim[i] = 1;
      kick();
      const t = window.setTimeout(() => {
        timers.delete(t);
        if (active !== i) aim[i] = 0;
        kick();
      }, 650);
      timers.add(t);
    };

    /* ---------- curved lines between random pins ---------- */
    const makeArc = (a: number, b: number, now: number): Arc => {
      const A = pos[a];
      const B = pos[b];
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const up = ny < 0 ? 1 : -1;
      const s = up * (Math.random() < 0.18 ? -1 : 1);
      const k1 = (0.16 + Math.random() * 0.26) * len * s;
      const k2 = (Math.random() < 0.45 ? -0.55 : 1) * (0.08 + Math.random() * 0.26) * len * s;
      return {
        a, b, A, B,
        c1: {x: A.x + dx * 0.28 + nx * k1, y: A.y + dy * 0.28 + ny * k1},
        c2: {x: A.x + dx * 0.72 + nx * k2, y: A.y + dy * 0.72 + ny * k2},
        t0: now,
        dur: 1300 + len * 1.2,
        arrived: false,
      };
    };
    const spawn = (now: number) => {
      const a = (Math.random() * count) | 0;
      let b = a;
      let tries = 0;
      do {
        b = (Math.random() * count) | 0;
      } while ((b === a || arcs.some((r) => r.a === a && r.b === b)) && ++tries < 20);
      if (b === a) return;
      arcs.push(makeArc(a, b, now));
      rings.push({x: pos[a].x, y: pos[a].y, t0: now});
      flare(a);
    };
    const bez = (r: Arc, t: number): Point => {
      const m = 1 - t;
      return {
        x: m * m * m * r.A.x + 3 * m * m * t * r.c1.x + 3 * m * t * t * r.c2.x + t * t * t * r.B.x,
        y: m * m * m * r.A.y + 3 * m * m * t * r.c1.y + 3 * m * t * t * r.c2.y + t * t * t * r.B.y,
      };
    };
    const trace = (r: Arc, t0: number, t1: number, n: number) => {
      actx.beginPath();
      for (let i = 0; i <= n; i++) {
        const p = bez(r, t0 + ((t1 - t0) * i) / n);
        if (i) actx.lineTo(p.x, p.y);
        else actx.moveTo(p.x, p.y);
      }
    };
    const frame = (now: number) => {
      actx.setTransform(dpr, 0, 0, dpr, 0, 0);
      actx.clearRect(0, 0, mapW, H);
      const col = `rgb(${pinColor[0] | 0},${pinColor[1] | 0},${pinColor[2] | 0})`;
      actx.lineCap = 'round';
      actx.lineJoin = 'round';
      if (reduce) {
        // A still picture: a few full curves and no motion.
        if (!arcs.length) {
          let pairs = STILL_PAIRS.filter(([a, b]) => a < count && b < count);
          if (!pairs.length && count > 1) pairs = [[0, count - 1]];
          arcs = pairs.map(([a, b]) => makeArc(a, b, 0));
        }
        for (const r of arcs) {
          actx.globalAlpha = 0.4;
          actx.strokeStyle = col;
          actx.lineWidth = 1.2;
          trace(r, 0, 1, 60);
          actx.stroke();
        }
        actx.globalAlpha = 1;
        return;
      }
      if (arcs.length < 5 && now > nextAt && count > 1) {
        spawn(now);
        nextAt = now + 380 + Math.random() * 900;
      }
      for (const r of arcs) {
        const u = (now - r.t0) / r.dur;
        const head = Math.min(1, u);
        const tail = Math.max(0, u - 0.55);
        const fade = u > 1.15 ? Math.max(0, 1 - (u - 1.15) / 0.35) : 1;
        if (u >= 1 && !r.arrived) {
          r.arrived = true;
          rings.push({x: r.B.x, y: r.B.y, t0: now});
          flare(r.b);
        }
        // the faint path behind the comet
        actx.strokeStyle = col;
        actx.lineWidth = 1;
        actx.globalAlpha = 0.3 * fade;
        trace(r, 0, head, 48);
        actx.stroke();
        // a soft wide glow
        actx.lineWidth = 7;
        actx.globalAlpha = 0.1 * fade;
        if (head > tail) {
          trace(r, tail, head, 24);
          actx.stroke();
        }
        // the comet tail, brighter towards the head
        const n = 34;
        actx.lineWidth = 2.2;
        for (let i = 0; i < n; i++) {
          const t0 = tail + ((head - tail) * i) / n;
          const t1 = tail + ((head - tail) * (i + 1)) / n;
          if (t1 <= t0) continue;
          actx.globalAlpha = (((i + 1) / n) ** 1.7) * 0.95 * fade;
          trace(r, t0, t1, 3);
          actx.stroke();
        }
        // the head
        if (u < 1.1) {
          const p = bez(r, head);
          actx.globalAlpha = fade;
          actx.shadowColor = col;
          actx.shadowBlur = 14;
          actx.fillStyle = '#fff';
          actx.beginPath();
          actx.arc(p.x, p.y, 2.4, 0, TAU);
          actx.fill();
          actx.shadowBlur = 0;
        }
      }
      arcs = arcs.filter((r) => (now - r.t0) / r.dur < 1.5);
      for (const g of rings) {
        const k = (now - g.t0) / 1000;
        if (k > 1) continue;
        actx.globalAlpha = (1 - k) * 0.7;
        actx.strokeStyle = col;
        actx.lineWidth = 1.5;
        actx.beginPath();
        actx.arc(g.x, g.y, 5 + k * 26, 0, TAU);
        actx.stroke();
      }
      rings = rings.filter((g) => now - g.t0 < 1000);
      actx.globalAlpha = 1;
    };
    const arcLoop = (now: number) => {
      frame(now);
      arcRaf = requestAnimationFrame(arcLoop);
    };
    // Only animate while the map is on screen and the tab is visible.
    const sync = () => {
      const should = connections && !reduce && visible && !document.hidden;
      if (should && !running) {
        running = true;
        arcs = [];
        rings = [];
        nextAt = 0;
        arcRaf = requestAnimationFrame(arcLoop);
      } else if (!should && running) {
        running = false;
        cancelAnimationFrame(arcRaf);
        actx.clearRect(0, 0, mapW, H);
      }
    };

    /* ---------- hover card ---------- */
    apiRef.current = {
      current: () => active,
      show: (i) => {
        if (active > -1 && active !== i) aim[active] = 0;
        active = i;
        aim[i] = 1;
        kick();
        const pin = pinRefs.current[i];
        if (!pin) return;
        const wr = wrap.getBoundingClientRect();
        const pr = pin.getBoundingClientRect();
        const half = 100;
        const x = Math.max(half + 8, Math.min(wrap.clientWidth - half - 8, pr.left - wr.left + pr.width / 2));
        setTip({i, x, y: pr.top - wr.top + pr.height / 2, on: true});
        setActivePin(i);
      },
      hide: (i) => {
        if (active !== i) return;
        aim[i] = 0;
        active = -1;
        kick();
        setTip((t) => ({...t, on: false}));
        setActivePin(null);
      },
    };
    const onOutside = (e: PointerEvent) => {
      if (active > -1 && !(e.target as Element | null)?.closest?.('.wm-pin')) apiRef.current?.hide(active);
    };
    document.addEventListener('pointerdown', onOutside);

    /* ---------- follow the theme, and pause when hidden ---------- */
    const repaint = () => {
      readColors();
      paint();
      if (reduce && connections) frame(0);
    };
    const mo = new MutationObserver(repaint);
    mo.observe(document.documentElement, {attributes: true, attributeFilter: ['class', 'data-theme']});
    const scope = wrap.closest('[data-theme]');
    if (scope && scope !== document.documentElement) mo.observe(scope, {attributes: true, attributeFilter: ['data-theme']});
    const io = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1]?.isIntersecting ?? true;
      sync();
    });
    io.observe(wrap);
    document.addEventListener('visibilitychange', sync);

    readColors();
    kick();
    if (reduce && connections) frame(0);
    sync();

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(arcRaf);
      timers.forEach((t) => window.clearTimeout(t));
      document.removeEventListener('pointerdown', onOutside);
      document.removeEventListener('visibilitychange', sync);
      mo.disconnect();
      io.disconnect();
      apiRef.current = null;
    };
  }, [mapW, offices, connections]);

  // The pins can change while a card is open, so close it.
  useEffect(() => {
    setActivePin(null);
    setTip((t) => ({...t, on: false}));
  }, [offices]);

  const office = offices[tip.i];

  return (
    <div ref={wrapRef} className={cn('wm', className)}>
      {mapW > 0 && (
        <div className="wm-box" style={{width: mapW, height: mapH, left: (width - mapW) / 2}}>
          <canvas ref={dotsRef} style={{width: mapW, height: mapH}} aria-hidden="true" />
          <canvas ref={arcsRef} className="wm-arcs" style={{width: mapW, height: mapH}} aria-hidden="true" />
          {offices.map((o, i) => (
            <button
              key={`${o.name}-${i}`}
              ref={(el) => {
                pinRefs.current[i] = el;
              }}
              type="button"
              className="wm-pin"
              data-on={activePin === i}
              style={{left: ((o.lon + 180) / 360) * mapW, top: ((MAP_LAT_TOP - o.lat) / MAP_STEP) * cellSize}}
              aria-label={o.address?.length ? `${o.name}, ${o.address.join(', ')}` : o.name}
              onPointerEnter={(e) => e.pointerType !== 'touch' && apiRef.current?.show(i)}
              onPointerLeave={(e) => e.pointerType !== 'touch' && apiRef.current?.hide(i)}
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && apiRef.current?.show(i)}
              onBlur={() => apiRef.current?.hide(i)}
              onClick={() => {
                const api = apiRef.current;
                if (!api) return;
                if (api.current() === i && window.matchMedia('(hover:none)').matches) api.hide(i);
                else api.show(i);
              }}
            >
              <i />
            </button>
          ))}
        </div>
      )}
      <div className="wm-tip" role="tooltip" data-on={tip.on} style={{left: tip.x, top: tip.y}} aria-hidden={!tip.on}>
        <b>{office?.name}</b>
        {office?.address?.map((line) => <span key={line}>{line}</span>)}
      </div>
    </div>
  );
}