'use client';

import React, {useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent} from 'react';
import {cn} from '@/lib/utils';
import type {SignUpAccent, SignUpField, SignUpRadius, SignUpTheme, SignUpValues} from './sign-up-page';
import './code-panel.css';

/** The settings the panel can change. They are the same props you pass to `SignUpPage`. */
export type SignUpConfig = {
  theme: SignUpTheme;
  accent: SignUpAccent;
  radius: SignUpRadius;
  /** True shows the Google and GitHub buttons. */
  providers: boolean;
  sound: boolean;
};

/** One line in the EVENTS tab. */
export type SignUpLogEvent = {
  id: number;
  /** Milliseconds since the page opened. */
  at: number;
  label: string;
  value?: string;
};

export type CodePanelProps = {
  config: SignUpConfig;
  onConfigChange: (next: SignUpConfig) => void;
  /** The live values of the form. They are shown in the VALUES tab. */
  values: SignUpValues;
  /** The field the visitor is in. Its line is highlighted in the VALUES tab. */
  focused: SignUpField | null;
  /** The newest event first. */
  events: SignUpLogEvent[];
  /** The brand name written in the code sample. */
  brand?: string;
  /** The project name in the title bar. */
  projectName?: string;
  /** The command shown (and copied) in the terminal. */
  installCommand?: string;
  className?: string;
};

type TokenKey = keyof SignUpConfig;
type Seg = string | {c?: string; t?: string; tok?: TokenKey; sw?: string};
type FileDef = {path: string; ic: 'ts' | 'cs' | 'js'; tag: string; lines: Seg[][]};
type TermLine = {id: number; kind: 'cmd' | 'out'; text: string; cls?: string};
type SideView = 'exp' | 'search' | 'git' | 'run' | 'ext';
type PaneView = 'term' | 'vals' | 'log';
type Tree = string | {id: string; n: string; root?: boolean; ch: Tree[]};

const ACCENTS: SignUpAccent[] = ['ink', 'indigo', 'forest', 'ember'];
const RADII: SignUpRadius[] = ['sharp', 'soft', 'round'];
const HEX: Record<SignUpAccent, [string, string]> = {ink: ['#141412', '#f1f1ed'], indigo: ['#4f46e5', '#8b93ff'], forest: ['#2f7d5b', '#4fae86'], ember: ['#d9531e', '#f27d4a']};
const RAD: Record<SignUpRadius, string> = {sharp: '3px', soft: '10px', round: '16px'};
const LINE_OF: Record<TokenKey, number> = {theme: 7, accent: 8, radius: 9, providers: 10, sound: 11};
const DEFAULT_INSTALL = 'npx shadcn@latest add https://veyl.dev/r/sign-up-page.json';
const CREATED = ['components/veyl/sign-up-page.tsx', 'components/veyl/sign-up-page.css', 'components/veyl/index.ts'];

const TREE: Tree[] = [
  {
    id: 'root',
    n: 'MY-APP',
    root: true,
    ch: [
      {id: 'app', n: 'app', ch: ['page.tsx']},
      {id: 'comp', n: 'components/veyl', ch: ['sign-up-page.tsx', 'sign-up-page.css', 'index.ts']},
      {id: 'lib', n: 'lib', ch: ['utils.ts']},
      'package.json',
    ],
  },
];

const EXTENSIONS = [
  {name: 'Veyl Snippets', by: 'Veyl', color: '#4f46e5', mark: 'V'},
  {name: 'Tailwind CSS IntelliSense', by: 'Tailwind Labs', color: '#0ea5e9', mark: 'TW'},
  {name: 'Prettier', by: 'Prettier', color: '#d9531e', mark: 'P'},
];

/* ---------- code, written as coloured pieces ---------- */
const w = (c: string, t: string): Seg => ({c, t});
const tok = (k: TokenKey, t: string, kind: 's' | 'b' = 's'): Seg => ({c: kind, t, tok: k});
const sw = (hex: string): Seg => ({sw: hex});
const text = (l: Seg[]) => l.map((s) => (typeof s === 'string' ? s : s.sw ? '' : (s.t ?? ''))).join('');

function buildFiles(c: SignUpConfig, brand: string): Record<string, FileDef> {
  const dark = c.theme === 'dark';
  const acc = HEX[c.accent][dark ? 1 : 0];
  const bg = dark ? '#0e0e0d' : '#ffffff';
  const fg = dark ? '#f1f1ed' : '#141412';
  return {
    'page.tsx': {
      path: 'app/page.tsx',
      ic: 'ts',
      tag: 'TSX',
      lines: [
        [w('k', 'import'), ' ', w('g', '{'), ' ', w('p', 'SignUpPage'), ' ', w('g', '}'), ' ', w('k', 'from'), ' ', w('sx', '"@/components/veyl/sign-up-page"')],
        [],
        [w('cm', '// click any underlined value')],
        [w('k', 'export'), ' ', w('k', 'default'), ' ', w('k2', 'function'), ' ', w('f', 'Page'), '() {'],
        ['  ', w('k', 'return'), ' ('],
        ['    ', w('g', '<'), w('c', 'SignUpPage')],
        ['      ', w('p', 'brand'), '=', w('sx', `"${brand}"`)],
        ['      ', w('p', 'theme'), '=', tok('theme', `"${c.theme}"`)],
        ['      ', w('p', 'accent'), '=', tok('accent', `"${c.accent}"`)],
        ['      ', w('p', 'radius'), '=', tok('radius', `"${c.radius}"`)],
        ['      ', w('p', 'providers'), '={', tok('providers', c.providers ? '["google", "github"]' : '[]'), '}'],
        ['      ', w('p', 'sound'), '={', tok('sound', String(c.sound), 'b'), '}'],
        ['      ', w('p', 'onSubmit'), '={', w('k2', 'async'), ' (', w('p', 'values'), ') ', w('k2', '=>'), ' {'],
        ['        ', w('k', 'await'), ' ', w('f', 'createAccount'), '(', w('p', 'values'), ')'],
        ['        ', w('k', 'return'), ' ', w('k2', 'true')],
        ['      }}'],
        ['    ', w('g', '/>')],
        ['  )'],
        ['}'],
      ],
    },
    'sign-up-page.tsx': {
      path: 'components/veyl/sign-up-page.tsx',
      ic: 'ts',
      tag: 'TSX',
      lines: [
        [w('cm', '// The props you can pass to <SignUpPage />')],
        [w('k', 'export'), ' ', w('k2', 'type'), ' ', w('c', 'SignUpValues'), ' = {'],
        ...['name', 'email', 'password', 'role', 'size', 'plan'].map((k): Seg[] => ['  ', w('p', k), ': ', w('c', 'string')]),
        ['}'],
        [],
        [w('k', 'export'), ' ', w('k2', 'type'), ' ', w('c', 'SignUpPageProps'), ' = {'],
        ['  ', w('p', 'brand'), '?: ', w('c', 'string')],
        ['  ', w('p', 'theme'), '?: ', w('sx', '"light"'), ' | ', w('sx', '"dark"')],
        ['  ', w('p', 'accent'), '?: ', w('sx', '"ink"'), ' | ', w('sx', '"indigo"'), ' | ', w('sx', '"forest"'), ' | ', w('sx', '"ember"')],
        ['  ', w('p', 'radius'), '?: ', w('sx', '"sharp"'), ' | ', w('sx', '"soft"'), ' | ', w('sx', '"round"')],
        ['  ', w('p', 'providers'), '?: (', w('sx', '"google"'), ' | ', w('sx', '"github"'), ')[]'],
        ['  ', w('p', 'sound'), '?: ', w('c', 'boolean')],
        ['  ', w('p', 'onSubmit'), '?: (', w('p', 'values'), ': ', w('c', 'SignUpValues'), ') ', w('k2', '=>'), ' ', w('c', 'Promise'), '<', w('c', 'boolean'), ' | ', w('c', 'void'), '>'],
        ['}'],
        [],
        [w('k', 'export'), ' ', w('k2', 'function'), ' ', w('f', 'SignUpPage'), '(', w('p', 'props'), ': ', w('c', 'SignUpPageProps'), ') {'],
        ['  ', w('cm', '// \u2026')],
        ['}'],
      ],
    },
    'sign-up-page.css': {
      path: 'components/veyl/sign-up-page.css',
      ic: 'cs',
      tag: 'CSS',
      lines: [
        [w('cm', '/* generated from your props */')],
        [w('f', '.su-root'), ' {'],
        ['  ', w('p', '--su-accent'), ': ', sw(acc), w('sx', acc), ';'],
        ['  ', w('p', '--su-radius'), ': ', w('c', RAD[c.radius]), ';'],
        ['  ', w('p', '--su-bg'), ': ', sw(bg), w('sx', bg), ';'],
        ['  ', w('p', '--su-fg'), ': ', sw(fg), w('sx', fg), ';'],
        ['}'],
        [],
        [w('f', '.su-input'), ':', w('k2', 'focus'), ' {'],
        ['  ', w('p', 'border-color'), ': ', w('c', 'var(--su-accent)'), ';'],
        ['  ', w('p', 'box-shadow'), ': 0 0 0 3px ', w('c', 'color-mix(in srgb, var(--su-accent) 16%, transparent)'), ';'],
        ['}'],
      ],
    },
    'index.ts': {
      path: 'components/veyl/index.ts',
      ic: 'ts',
      tag: 'TS',
      lines: [
        [w('k', 'export'), ' ', w('g', '{'), ' ', w('p', 'SignUpPage'), ' ', w('g', '}'), ' ', w('k', 'from'), ' ', w('sx', '"./sign-up-page"')],
        [w('k', 'export type'), ' ', w('g', '{'), ' ', w('p', 'SignUpPageProps'), ', ', w('p', 'SignUpValues'), ' ', w('g', '}'), ' ', w('k', 'from'), ' ', w('sx', '"./sign-up-page"')],
      ],
    },
    'utils.ts': {
      path: 'lib/utils.ts',
      ic: 'ts',
      tag: 'TS',
      lines: [
        [w('k', 'import'), ' ', w('g', '{'), ' ', w('p', 'clsx'), ', ', w('k2', 'type'), ' ', w('c', 'ClassValue'), ' ', w('g', '}'), ' ', w('k', 'from'), ' ', w('sx', '"clsx"')],
        [w('k', 'import'), ' ', w('g', '{'), ' ', w('p', 'twMerge'), ' ', w('g', '}'), ' ', w('k', 'from'), ' ', w('sx', '"tailwind-merge"')],
        [],
        [w('k', 'export'), ' ', w('k2', 'function'), ' ', w('f', 'cn'), '(...', w('p', 'inputs'), ': ', w('c', 'ClassValue'), '[]) {'],
        ['  ', w('k', 'return'), ' ', w('f', 'twMerge'), '(', w('f', 'clsx'), '(', w('p', 'inputs'), '))'],
        ['}'],
      ],
    },
    'package.json': {
      path: 'package.json',
      ic: 'js',
      tag: '{}',
      lines: [
        ['{'],
        ['  ', w('p', '"name"'), ': ', w('sx', '"my-app"'), ','],
        ['  ', w('p', '"dependencies"'), ': {'],
        ['    ', w('p', '"next"'), ': ', w('sx', '"^16.4.3"'), ','],
        ['    ', w('p', '"react"'), ': ', w('sx', '"^19.0.0"'), ','],
        ['    ', w('p', '"clsx"'), ': ', w('sx', '"^2.1.1"'), ','],
        ['    ', w('p', '"tailwind-merge"'), ': ', w('sx', '"^3.0.0"')],
        ['  }'],
        ['}'],
      ],
    },
  };
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

function Segs({line, flash, onToken}: {line: Seg[]; flash: string | null; onToken: (k: TokenKey) => void}) {
  return (
    <>
      {line.map((s, i) => {
        if (typeof s === 'string') return <React.Fragment key={i}>{s}</React.Fragment>;
        if (s.sw) return <i key={i} className="cp-sw" style={{background: s.sw}} />;
        if (s.tok) {
          const k = s.tok;
          return (
            <button key={i} type="button" className={cn('cp-tok', 'cp-' + s.c, flash === k && 'cp-fl')} onClick={() => onToken(k)}>
              {s.t}
            </button>
          );
        }
        return (
          <span key={i} className={'cp-' + s.c}>
            {s.t}
          </span>
        );
      })}
    </>
  );
}

export default function CodePanel({config, onConfigChange, values, focused, events, brand = 'AI Labs', projectName = 'my-app', installCommand = DEFAULT_INSTALL, className}: CodePanelProps) {
  const files = useMemo(() => buildFiles(config, brand), [config, brand]);

  const [open, setOpen] = useState<string[]>(['page.tsx', 'sign-up-page.tsx']);
  const [active, setActive] = useState<string | null>('page.tsx');
  const [pos, setPos] = useState<Record<string, {l: number; c: number}>>({'page.tsx': {l: 7, c: 999}});
  const [mod, setMod] = useState(false);
  const [changed, setChanged] = useState<string[]>([]);
  const [side, setSide] = useState<SideView>('exp');
  const [sideOpen, setSideOpen] = useState(true);
  const [paneOpen, setPaneOpen] = useState(true);
  const [pane, setPane] = useState<PaneView>('term');
  const [shut, setShut] = useState<Record<string, boolean>>({lib: true});
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('feat: customize sign-up page');
  const [installed, setInstalled] = useState([true, false, false]);
  const [installing, setInstalling] = useState<number | null>(null);
  const [toast, setToast] = useState<{text: string; info: boolean; on: boolean; n: number}>({text: '', info: false, on: false, n: 0});
  const [flash, setFlash] = useState<{key: string; n: number} | null>(null);
  const [flashVal, setFlashVal] = useState<{key: string; n: number} | null>(null);
  const [palette, setPalette] = useState({open: false, value: '', sel: 0});
  const [lines, setLines] = useState<TermLine[]>([]);
  const [copied, setCopied] = useState(false);
  const [newTab, setNewTab] = useState<string | null>(null);
  const [closing, setClosing] = useState<string | null>(null);
  const [savedFlash, setSavedFlash] = useState(0);
  const [cw, setCw] = useState(7.5);
  const [modKey, setModKey] = useState('Ctrl');

  const rootRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const termBody = useRef<HTMLDivElement>(null);
  const termInput = useRef<HTMLInputElement>(null);
  const paletteInput = useRef<HTMLInputElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const hot = useRef(false);
  const alive = useRef(false);
  const booted = useRef(false);
  const busy = useRef(false);
  const lineId = useRef(0);
  const history = useRef<{list: string[]; i: number}>({list: [], i: 0});
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };

  /* ---------- things that follow the props (set while rendering, so there is no extra flicker) ---------- */
  const [prevConfig, setPrevConfig] = useState(config);
  if (prevConfig !== config) {
    setPrevConfig(config);
    const key = (Object.keys(config) as TokenKey[]).find((k) => config[k] !== prevConfig[k]);
    if (key) {
      setMod(true);
      setChanged((c) => (c.includes('page.tsx') ? c : [...c, 'page.tsx']));
      setPos((p) => ({...p, 'page.tsx': {l: LINE_OF[key], c: 999}}));
      setFlash({key, n: (flash?.n ?? 0) + 1});
    }
  }
  const [prevValues, setPrevValues] = useState(values);
  const [auto, setAuto] = useState(false);
  if (prevValues !== values) {
    setPrevValues(values);
    const key = (Object.keys(values) as (keyof SignUpValues)[]).find((k) => values[k] !== prevValues[k]);
    if (key) setFlashVal({key, n: (flashVal?.n ?? 0) + 1});
    if (!auto && Object.values(values).some(Boolean)) {
      setAuto(true);
      setPane('vals');
    }
  }
  const [seenEvent, setSeenEvent] = useState(0);
  if (events[0] && events[0].id !== seenEvent) {
    setSeenEvent(events[0].id);
    if (events[0].label === 'onSubmit(values)' && events[0].value === 'true') setPane('log');
    if (events[0].label === 'reset') {
      setPane('term');
      setAuto(false);
    }
  }

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 700);
    return () => clearTimeout(t);
  }, [flash]);
  useEffect(() => {
    if (!flashVal) return;
    const t = setTimeout(() => setFlashVal(null), 700);
    return () => clearTimeout(t);
  }, [flashVal]);
  useEffect(() => {
    if (!toast.on) return;
    const t = setTimeout(() => setToast((x) => ({...x, on: false})), 1800);
    return () => clearTimeout(t);
  }, [toast.n, toast.on]);
  useEffect(() => {
    if (!newTab) return;
    const t = setTimeout(() => setNewTab(null), 400);
    return () => clearTimeout(t);
  }, [newTab]);
  useEffect(() => {
    if (!savedFlash) return;
    const t = setTimeout(() => setSavedFlash(0), 800);
    return () => clearTimeout(t);
  }, [savedFlash]);

  const showToast = (text: string, info = false) => setToast((x) => ({text, info, on: true, n: x.n + 1}));

  /* ---------- the open file ---------- */
  const file = active ? files[active] : null;
  const plain = useMemo(() => (file ? file.lines.map(text) : []), [file]);
  const cur = active ? (pos[active] ?? {l: 0, c: 0}) : {l: 0, c: 0};
  const curL = clamp(cur.l, 0, Math.max(0, plain.length - 1));
  const curC = clamp(cur.c, 0, plain[curL]?.length ?? 0);
  const setCaret = (l: number, c: number) => active && setPos((p) => ({...p, [active]: {l, c}}));

  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setModKey('\u2318');
  }, []);

  useLayoutEffect(() => {
    const measure = () => {
      const root = rootRef.current;
      if (!root) return;
      const m = document.createElement('span');
      m.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font:400 12.5px var(--su-mono)';
      m.textContent = 'M'.repeat(40);
      root.appendChild(m);
      const width = m.getBoundingClientRect().width / 40;
      m.remove();
      if (width) setCw(width);
    };
    measure();
    if (document.fonts?.ready) void document.fonts.ready.then(measure);
  }, []);

  useEffect(() => {
    const ed = editorRef.current;
    if (!ed || !active) return;
    const top = curL * 20 + 4;
    if (top < ed.scrollTop) ed.scrollTop = Math.max(0, top - 4);
    else if (top + 20 > ed.scrollTop + ed.clientHeight) ed.scrollTop = top + 20 - ed.clientHeight + 10;
    const left = 52 + curC * cw;
    if (left < ed.scrollLeft + 52) ed.scrollLeft = Math.max(0, left - 60);
    else if (left > ed.scrollLeft + ed.clientWidth - 24) ed.scrollLeft = left - ed.clientWidth + 60;
  }, [curL, curC, active, cw]);

  /* ---------- config ---------- */
  const cycle = (k: TokenKey) => {
    const next = {...config};
    if (k === 'theme') next.theme = config.theme === 'light' ? 'dark' : 'light';
    else if (k === 'accent') next.accent = ACCENTS[(ACCENTS.indexOf(config.accent) + 1) % ACCENTS.length];
    else if (k === 'radius') next.radius = RADII[(RADII.indexOf(config.radius) + 1) % RADII.length];
    else if (k === 'providers') next.providers = !config.providers;
    else next.sound = !config.sound;
    onConfigChange(next);
    editorRef.current?.focus({preventScroll: true});
  };

  /* ---------- files and tabs ---------- */
  const openFile = (f: string, l?: number, c?: number) => {
    if (!open.includes(f)) {
      const i = active ? open.indexOf(active) : -1;
      setOpen([...open.slice(0, i + 1), f, ...open.slice(i + 1)]);
      setNewTab(f);
    }
    setActive(f);
    if (l !== undefined) setPos((p) => ({...p, [f]: {l, c: c ?? 0}}));
    editorRef.current?.focus({preventScroll: true});
  };
  const closeFile = (f: string) => {
    setClosing(f);
    later(() => {
      setClosing(null);
      const i = open.indexOf(f);
      if (i < 0) return;
      const rest = open.filter((x) => x !== f);
      setOpen(rest);
      if (active === f) setActive(rest[i] ?? rest[i - 1] ?? null);
    }, 170);
  };
  const save = () => {
    if (!mod) {
      showToast('No unsaved changes', true);
      return;
    }
    setMod(false);
    setSavedFlash((n) => n + 1);
    showToast('Saved app/page.tsx');
  };
  const commit = () => {
    if (!changed.length) {
      showToast('Nothing to commit', true);
      return;
    }
    const m = message.trim() || 'update';
    setChanged([]);
    setMod(false);
    showToast('Committed \u00b7 ' + m);
  };

  /* ---------- side bar ---------- */
  const pickSide = (v: SideView) => {
    if (v === side && sideOpen) setSideOpen(false);
    else {
      setSide(v);
      setSideOpen(true);
      if (v === 'search') setTimeout(() => searchInput.current?.focus(), 80);
    }
  };
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return Object.entries(files)
      .map(([f, def]) => ({
        f,
        def,
        hits: def.lines.map(text).flatMap((t, l) => {
          const j = t.toLowerCase().indexOf(q);
          return j >= 0 ? [{l, j, t}] : [];
        }),
      }))
      .filter((r) => r.hits.length);
  }, [files, query]);

  /* ---------- bottom panel ---------- */
  const showPane = (p: PaneView) => {
    setPane(p);
    setPaneOpen(true);
  };
  const copyInstall = async () => {
    try {
      await navigator.clipboard.writeText(installCommand);
    } catch {
      /* the button still shows that it was pressed */
    }
    setCopied(true);
    later(() => setCopied(false), 1400);
  };

  /* ---------- terminal ---------- */
  const add = (t: string, cls?: string, kind: 'cmd' | 'out' = 'out') => {
    const id = ++lineId.current;
    setLines((l) => [...l, {id, kind, text: t, cls}]);
    return id;
  };
  const out = async (list: [string, string?][], gap: number) => {
    for (const [t, cls] of list) {
      await sleep(gap);
      if (!alive.current) return;
      add(t, cls);
    }
  };
  const installOutput: [string, string?][] = [['\u2714 Checking registry.', 'cp-ok'], ['\u2714 Installing dependencies.', 'cp-ok'], ['\u2714 Created 3 files:', 'cp-ok'], ...CREATED.map((p): [string, string] => ['  - ' + p, 'cp-dim'])];
  const run = async (raw: string) => {
    const c = raw.trim();
    if (!c) return;
    history.current.list.push(c);
    history.current.i = history.current.list.length;
    if (c === 'clear' || c === 'cls') setLines([]);
    else if (c === 'help') await out([['Available commands:'], ['  help \u00b7 ls \u00b7 clear \u00b7 git status', 'cp-dim'], ['  npm run dev', 'cp-dim'], ['  npx shadcn@latest add <url>', 'cp-dim']], 60);
    else if (c === 'ls') add('app  components  lib  package.json', 'cp-dim');
    else if (c === 'git status')
      await out(changed.length ? [['On branch main'], ['Changes not staged for commit:'], ...changed.map((f): [string, string] => ['  modified:   ' + files[f].path, 'cp-er'])] : [['On branch main'], ['nothing to commit, working tree clean', 'cp-ok']], 60);
    else if (/^(npm run dev|pnpm dev|npm dev|yarn dev)$/.test(c)) await out([['> my-app@0.1.0 dev'], ['> next dev', 'cp-dim'], ['  \u25b2 Next.js 16.4.3'], ['  - Local:   http://localhost:3000', 'cp-dim'], ['\u2714 Ready in 412ms', 'cp-ok']], 260);
    else if (/^npx shadcn/.test(c)) await out(installOutput, 200);
    else add('zsh: command not found: ' + c.split(/\s+/)[0], 'cp-er');
  };
  const runTyped = async (c: string) => {
    busy.current = true;
    add(c, undefined, 'cmd');
    await run(c);
    busy.current = false;
  };

  useEffect(() => {
    alive.current = true;
    if (!booted.current) {
      booted.current = true;
      busy.current = true;
      void (async () => {
        await sleep(700);
        const id = add('', undefined, 'cmd');
        for (let i = 1; i <= installCommand.length && alive.current; i++) {
          setLines((l) => l.map((x) => (x.id === id ? {...x, text: installCommand.slice(0, i)} : x)));
          await sleep(13);
        }
        await out(installOutput, 220);
        busy.current = false;
      })();
    }
    const list = timers.current;
    return () => {
      alive.current = false;
      list.forEach(clearTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (termBody.current) termBody.current.scrollTop = 1e6;
  }, [lines, pane, paneOpen]);

  /* ---------- command palette ---------- */
  const isCommand = palette.value.startsWith('>');
  const needle = (isCommand ? palette.value.slice(1) : palette.value).trim().toLowerCase();
  const commands: {n: string; run: () => void}[] = [
    {n: 'Toggle Dark Mode', run: () => cycle('theme')},
    {n: 'Cycle Accent Colour', run: () => cycle('accent')},
    {n: 'Cycle Corner Radius', run: () => cycle('radius')},
    {n: 'Toggle Sound', run: () => cycle('sound')},
    {n: 'Toggle Terminal', run: () => setPaneOpen((o) => !o)},
    {n: 'Toggle Sidebar', run: () => setSideOpen((o) => !o)},
    {n: 'Save File', run: save},
    {n: 'Close Active Tab', run: () => active && closeFile(active)},
  ];
  const items = isCommand
    ? commands.filter((c) => c.n.toLowerCase().includes(needle)).map((c) => ({n: c.n, h: '', run: c.run}))
    : Object.keys(files)
        .filter((f) => f.toLowerCase().includes(needle))
        .map((f) => ({n: f, h: files[f].path, run: () => openFile(f)}));
  const openPalette = (value = '') => {
    setPalette({open: true, value, sel: 0});
    setTimeout(() => paletteInput.current?.focus(), 30);
  };
  const runItem = (i: number) => {
    const it = items[i];
    setPalette((p) => ({...p, open: false}));
    if (it) setTimeout(it.run, 60);
  };

  /* ---------- keyboard shortcuts, only while the pointer or focus is in the panel ---------- */
  const latest = useRef({save, openPalette, close: () => {}, side: () => {}, pane: () => {}});
  useEffect(() => {
    latest.current = {
      save,
      openPalette,
      close: () => active && closeFile(active),
      side: () => setSideOpen((o) => !o),
      pane: () => setPaneOpen((o) => !o),
    };
  });
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setPalette((p) => (p.open ? {...p, open: false} : p));
      const inside = hot.current || rootRef.current?.contains(document.activeElement);
      if (!inside || !(e.metaKey || e.ctrlKey)) return;
      const k = e.key.toLowerCase();
      const a = latest.current;
      if (k === 'p') {
        e.preventDefault();
        a.openPalette(e.shiftKey ? '>' : '');
      } else if (k === 's') {
        e.preventDefault();
        a.save();
      } else if (k === 'b') {
        e.preventDefault();
        a.side();
      } else if (k === '`') {
        e.preventDefault();
        a.pane();
      } else if (k === 'w') {
        e.preventDefault();
        a.close();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.('.cp-qp, .cp-cc')) setPalette((p) => (p.open ? {...p, open: false} : p));
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, []);

  /* ---------- editor events ---------- */
  const onEditorClick = (e: React.MouseEvent) => {
    const ln = (e.target as HTMLElement).closest<HTMLElement>('.cp-ln');
    if (!ln || !active || (e.target as HTMLElement).closest('.cp-tok')) return;
    const r = ln.querySelector('span')!.getBoundingClientRect();
    setCaret(+ln.dataset.i!, Math.round((e.clientX - r.left) / cw));
  };
  const onEditorKey = (e: KeyboardEvent) => {
    if (!active) return;
    let l = curL;
    let c = curC;
    const len = (i: number) => plain[i]?.length ?? 0;
    if (e.key === 'ArrowUp') l--;
    else if (e.key === 'ArrowDown') l++;
    else if (e.key === 'PageUp') l -= 10;
    else if (e.key === 'PageDown') l += 10;
    else if (e.key === 'Home') c = 0;
    else if (e.key === 'End') c = len(l);
    else if (e.key === 'ArrowLeft') {
      if (c > 0) c--;
      else if (l > 0) {
        l--;
        c = len(l);
      }
    } else if (e.key === 'ArrowRight') {
      if (c < len(l)) c++;
      else if (l < plain.length - 1) {
        l++;
        c = 0;
      }
    } else return;
    e.preventDefault();
    setCaret(clamp(l, 0, plain.length - 1), c);
  };

  /* ---------- pieces ---------- */
  const fileRow = (f: string, depth: number) => (
    <div key={f} className={cn('cp-tr', active === f && 'cp-on')} role="button" tabIndex={0} style={{paddingLeft: depth * 12 + 26}} onClick={() => openFile(f)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), openFile(f))}>
      <span className={'cp-fi cp-' + files[f].ic}>{files[f].tag}</span>
      {f}
    </div>
  );
  const tree = (nodes: Tree[], depth: number): React.ReactNode =>
    nodes.map((n) =>
      typeof n === 'string' ? (
        fileRow(n, depth)
      ) : (
        <div key={n.id} className={cn('cp-grp', shut[n.id] && 'cp-shut')}>
          <div className={cn('cp-tr cp-d', n.root && 'cp-root')} role="button" tabIndex={0} style={{paddingLeft: depth * 12 + 10}} onClick={() => setShut((s) => ({...s, [n.id]: !s[n.id]}))} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setShut((s) => ({...s, [n.id]: !s[n.id]})))}>
            <span className="cp-ch">{'\u25be'}</span>
            {n.n}
          </div>
          <div className="cp-kids">
            <div>{tree(n.ch, depth + 1)}</div>
          </div>
        </div>
      ),
    );

  const icon = (d: React.ReactNode) => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {d}
    </svg>
  );
  const activity: [SideView, string, React.ReactNode][] = [
    ['exp', 'Explorer', icon(<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /></>)],
    ['search', 'Search', icon(<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>)],
    ['git', 'Source Control', icon(<><circle cx="6" cy="5.5" r="2" /><circle cx="6" cy="18.5" r="2" /><circle cx="18" cy="9" r="2" /><path d="M6 7.5v9M18 11c0 4-6 3-12 6" /></>)],
    ['run', 'Run and Debug', icon(<path d="M7 4.5v15l12-7.5z" />)],
    ['ext', 'Extensions', icon(<><rect x="3.5" y="3.5" width="7" height="7" rx="1" /><rect x="13.5" y="3.5" width="7" height="7" rx="1" /><rect x="3.5" y="13.5" width="7" height="7" rx="1" /><rect x="13.5" y="13.5" width="7" height="7" rx="1" /></>)],
  ];

  const valueRows: [keyof SignUpValues, string][] = [
    ['name', values.name],
    ['email', values.email],
    ['password', '\u2022'.repeat(values.password.length)],
    ['role', values.role],
    ['size', values.size],
    ['plan', values.plan],
  ];

  return (
    <div ref={rootRef} className={cn('cp-ide', className)} aria-label="Component code" onPointerEnter={() => (hot.current = true)} onPointerLeave={() => (hot.current = false)}>
      <div className="cp-ide-title">
        <span className="cp-dots">
          <i />
          <i />
          <i />
        </span>
        <button type="button" className="cp-cc" aria-label="Open command palette" onClick={() => openPalette('')}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m20 20-4.2-4.2" />
          </svg>
          {projectName}
          <kbd>{modKey} P</kbd>
        </button>
        <span className="cp-live">
          <i />
          live
        </span>
      </div>

      <div className="cp-ide-body">
        <nav className="cp-act" aria-label="Activity bar">
          {activity.map(([v, label, svg]) => (
            <button key={v} type="button" className={cn('cp-ab', sideOpen && side === v && 'cp-on')} title={label} aria-label={label} onClick={() => pickSide(v)}>
              {svg}
              {v === 'git' ? <span className={cn('cp-bdg', changed.length > 0 && 'cp-on')}>{changed.length}</span> : null}
            </button>
          ))}
        </nav>

        <div className={cn('cp-exp', !sideOpen && 'cp-hide')}>
          <div className={cn('cp-sv', side === 'exp' && 'cp-on')}>
            <div className="cp-sv-h">Explorer</div>
            <div>{tree(TREE, 0)}</div>
          </div>
          <div className={cn('cp-sv', side === 'search' && 'cp-on')}>
            <div className="cp-sv-h">Search</div>
            <input ref={searchInput} className="cp-sin" placeholder="Search" spellCheck={false} autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />
            <div className="cp-sres">
              {!query.trim() ? <div className="cp-snone">Type to search across your project files.</div> : null}
              {query.trim() && !results.length ? <div className="cp-snone">No results for &ldquo;{query}&rdquo;.</div> : null}
              {results.map((r) => (
                <React.Fragment key={r.f}>
                  <div className="cp-sf">
                    <span className={'cp-fi cp-' + r.def.ic}>{r.def.tag}</span>
                    {r.f}
                    <em>{r.hits.length}</em>
                  </div>
                  {r.hits.map((h) => {
                    const s = Math.max(0, h.j - 8);
                    const seg = h.t.slice(s);
                    const jj = h.j - s;
                    const q = query.trim().length;
                    return (
                      <button key={h.l} type="button" className="cp-sm" onClick={() => openFile(r.f, h.l, h.j + q)}>
                        {s ? '\u2026' : ''}
                        {seg.slice(0, jj)}
                        <mark>{seg.slice(jj, jj + q)}</mark>
                        {seg.slice(jj + q)}
                      </button>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
          <div className={cn('cp-sv', side === 'git' && 'cp-on')}>
            <div className="cp-sv-h">Source Control</div>
            <input className="cp-sin" value={message} spellCheck={false} autoComplete="off" onChange={(e) => setMessage(e.target.value)} />
            <button type="button" className="cp-cbtn" onClick={commit}>
              {'\u2713'} Commit
            </button>
            {changed.length ? <div className="cp-gh">Changes &middot; {changed.length}</div> : <div className="cp-snone">No changes. Edit a value in page.tsx and it shows up here.</div>}
            {changed.map((f) => (
              <div key={f} className="cp-gi" onClick={() => openFile(f)}>
                <span className={'cp-fi cp-' + files[f].ic}>{files[f].tag}</span>
                {f}
                <b>M</b>
              </div>
            ))}
          </div>
          <div className={cn('cp-sv', side === 'run' && 'cp-on')}>
            <div className="cp-sv-h">Run and Debug</div>
            <div className="cp-runp">
              Start the dev server and see your sign-up page running.
              <button
                type="button"
                className="cp-cbtn"
                onClick={() => {
                  showPane('term');
                  if (!busy.current) void runTyped('npm run dev');
                }}>
                {'\u25b6'} npm run dev
              </button>
            </div>
          </div>
          <div className={cn('cp-sv', side === 'ext' && 'cp-on')}>
            <div className="cp-sv-h">Extensions</div>
            {EXTENSIONS.map((x, i) => (
              <div key={x.name} className="cp-extr">
                <i style={{background: x.color}}>{x.mark}</i>
                <div>
                  <b>{x.name}</b>
                  <span>{x.by}</span>
                </div>
                <button
                  type="button"
                  className={cn('cp-extb', installed[i] && installing !== i && 'cp-on')}
                  onClick={() => {
                    setInstalling(i);
                    later(() => {
                      setInstalled((s) => s.map((v, j) => (j === i ? !v : v)));
                      setInstalling(null);
                      showToast((installed[i] ? 'Uninstalled ' : 'Installed ') + x.name);
                    }, 600);
                  }}>
                  {installing === i ? 'Installing\u2026' : installed[i] ? 'Installed' : 'Install'}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="cp-main">
          <div className="cp-tabs" role="tablist">
            {open.map((f) => (
              <div
                key={f}
                role="tab"
                aria-selected={f === active}
                className={cn('cp-tab', f === active && 'cp-on', newTab === f && 'cp-tin', closing === f && 'cp-out', f === 'page.tsx' && savedFlash > 0 && 'cp-saved')}
                title={files[f].path}
                onClick={() => (f === active ? editorRef.current?.focus({preventScroll: true}) : openFile(f))}
                onAuxClick={(e) => {
                  if (e.button === 1) {
                    e.preventDefault();
                    closeFile(f);
                  }
                }}>
                <span className={'cp-fi cp-' + files[f].ic}>{files[f].tag}</span>
                <span>{f}</span>
                <button
                  type="button"
                  className={cn('cp-x', f === 'page.tsx' && mod && 'cp-dirty')}
                  aria-label={`Close ${f}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    closeFile(f);
                  }}>
                  <span className="cp-dt">{'\u25cf'}</span>
                  <span className="cp-cx">{'\u00d7'}</span>
                </button>
              </div>
            ))}
          </div>
          <div className="cp-crumbs">{file && active ? files[active].path.split('/').join(' \u203a ') + (active === 'page.tsx' ? ' \u203a Page' : '') : ''}</div>

          <div className="cp-ewrap">
            <div ref={editorRef} className="cp-editor cp-swap" tabIndex={0} aria-label="Code editor" onClick={onEditorClick} onKeyDown={onEditorKey}>
              {file && active ? (
                <div className="cp-doc" key={active}>
                  {file.lines.map((l, i) => (
                    <div key={i} className={cn('cp-ln', i === curL && 'cp-cur')} data-i={i}>
                      <i>{i + 1}</i>
                      <span>
                        <Segs line={l} flash={flash?.key ?? null} onToken={cycle} />
                      </span>
                    </div>
                  ))}
                  <b className="cp-caret" style={{transform: `translate(${52 + curC * cw}px,${curL * 20 + 2}px)`}} />
                </div>
              ) : (
                <div className="cp-empty">
                  <svg width="84" height="84" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
                    <rect x="2.5" y="2.5" width="27" height="27" rx="6" />
                    <path d="M10 11v4M22 11v4M16 9l-1.6 8.6 2.6.4M10 23q6 4.6 12 0" />
                  </svg>
                  {[['Open file', 'P'], ['Toggle terminal', '`'], ['Save file', 'S']].map(([label, key]) => (
                    <div key={label} className="cp-kb">
                      <span>{label}</span>
                      <kbd>{modKey}</kbd>
                      <kbd>{key}</kbd>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className={cn('cp-toast', toast.on && 'cp-on')} role="status">
              {toast.info ? null : <b>{'\u2713'}</b>}
              {toast.text}
            </div>
          </div>

          <div className={cn('cp-pane', !paneOpen && 'cp-min')}>
            <div className="cp-pts" role="tablist">
              {([['term', 'TERMINAL'], ['vals', 'VALUES'], ['log', 'EVENTS']] as [PaneView, string][]).map(([p, label]) => (
                <button key={p} type="button" className={cn('cp-pt', pane === p && 'cp-on')} onClick={() => showPane(p)}>
                  {label}
                </button>
              ))}
              <span className="cp-sp" />
              {pane === 'term' ? (
                <button type="button" className={cn('cp-copy', copied && 'cp-okc')} onClick={copyInstall}>
                  {copied ? 'Copied \u2713' : 'Copy install'}
                </button>
              ) : null}
              <button type="button" className="cp-pc" aria-label="Toggle panel" onClick={() => setPaneOpen((o) => !o)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
            </div>
            <div className="cp-pb" ref={termBody}>
              <div className={cn('cp-pn', pane === 'term' && 'cp-on')} onClick={(e) => !(e.target as HTMLElement).closest('button') && !getSelection()?.toString() && termInput.current?.focus()}>
                <div>
                  {lines.map((l) => (
                    <div key={l.id} className={cn('cp-to', l.cls)}>
                      {l.kind === 'cmd' ? (
                        <>
                          <span className="cp-dim">~/{projectName}</span> <span className="cp-bl">$</span> <span className="cp-tt">{l.text}</span>
                        </>
                      ) : (
                        l.text
                      )}
                    </div>
                  ))}
                </div>
                <div className="cp-tline">
                  <span className="cp-dim">~/{projectName}</span>
                  <span className="cp-bl">$</span>
                  <input
                    ref={termInput}
                    spellCheck={false}
                    autoComplete="off"
                    aria-label="Terminal input"
                    onKeyDown={(e) => {
                      const h = history.current;
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (busy.current) return;
                        const v = e.currentTarget.value;
                        e.currentTarget.value = '';
                        void runTyped(v);
                      } else if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        if (h.i > 0) e.currentTarget.value = h.list[--h.i];
                      } else if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        if (h.i < h.list.length) {
                          h.i++;
                          e.currentTarget.value = h.list[h.i] ?? '';
                        }
                      } else if (e.key === 'l' && e.ctrlKey) {
                        e.preventDefault();
                        setLines([]);
                      }
                    }}
                  />
                </div>
              </div>
              <div className={cn('cp-pn cp-vals', pane === 'vals' && 'cp-on')}>
                <div className="cp-ln">
                  <span className="cp-g">{'{'}</span>
                </div>
                {valueRows.map(([k, v]) => (
                  <div key={k} className={cn('cp-ln', focused === k && 'cp-on', flashVal?.key === k && 'cp-fl')}>
                    <span>
                      {'  '}
                      <span className="cp-p">{k}</span>:{' '.repeat(10 - k.length)}
                      {v ? <span className="cp-sx">{`"${v}"`}</span> : <span className="cp-g">&quot;&quot;</span>},
                    </span>
                  </div>
                ))}
                <div className="cp-ln">
                  <span className="cp-g">{'}'}</span>
                </div>
              </div>
              <div className={cn('cp-pn cp-log', pane === 'log' && 'cp-on')}>
                {events.slice(0, 9).map((e) => (
                  <div key={e.id}>
                    <b>{(e.at / 1000).toFixed(1)}s</b>
                    <span>
                      {e.label}
                      {e.value !== undefined ? (
                        <>
                          {' \u2192 '}
                          <span className="cp-sx">{e.value}</span>
                        </>
                      ) : null}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={cn('cp-qp', palette.open && 'cp-on')}>
            <input
              ref={paletteInput}
              placeholder="Search files by name (type > for commands)"
              spellCheck={false}
              autoComplete="off"
              value={palette.value}
              onChange={(e) => setPalette({open: true, value: e.target.value, sel: 0})}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setPalette((p) => ({...p, sel: Math.min(items.length - 1, p.sel + 1)}));
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setPalette((p) => ({...p, sel: Math.max(0, p.sel - 1)}));
                } else if (e.key === 'Enter') {
                  e.preventDefault();
                  runItem(palette.sel);
                } else if (e.key === 'Escape') {
                  setPalette((p) => ({...p, open: false}));
                  editorRef.current?.focus({preventScroll: true});
                }
              }}
            />
            <div className="cp-ql">
              {items.map((it, i) => (
                <div key={it.n} className={cn('cp-qit', i === palette.sel && 'cp-sel')} onClick={() => runItem(i)} onPointerMove={() => i !== palette.sel && setPalette((p) => ({...p, sel: i}))}>
                  {it.n}
                  <small>{it.h}</small>
                </div>
              ))}
              {!items.length ? <div className="cp-qe">No matching results</div> : null}
            </div>
          </div>
        </div>
      </div>

      <div className="cp-status">
        <span>
          <b title="Branch">
            {'\u2387'} main{changed.length ? '*' : ''}
          </b>
          <b title="Problems">{'\u2297'} 0 &nbsp;{'\u26a0'} 0</b>
        </span>
        <span>
          <b title="Cursor position">{file ? `Ln ${curL + 1}, Col ${curC + 1}` : ''}</b>
          <b>Spaces: 2</b>
          <b>UTF-8</b>
          <b>TypeScript React</b>
          <b>Prettier {'\u2713'}</b>
        </span>
      </div>
    </div>
  );
}