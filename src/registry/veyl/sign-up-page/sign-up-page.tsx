'use client';

import React, {useCallback, useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode} from 'react';
import {cn} from '@/lib/utils';
import {SignUpSounds} from './sign-up-sounds';
import './sign-up-page.css';

export type SignUpTheme = 'light' | 'dark';
export type SignUpAccent = 'ink' | 'indigo' | 'forest' | 'ember';
export type SignUpRadius = 'sharp' | 'soft' | 'round';
export type SignUpProviderId = 'google' | 'github';
export type SignUpField = 'name' | 'email' | 'password' | 'role' | 'size' | 'plan';

export type SignUpPlan = {
  /** A short unique name, for example "pro". It is saved in `values.plan`. */
  id: string;
  /** Shown on the plan card, for example "Pro". */
  name: string;
  /** For example "$12". Use "Free" for a free plan. */
  price: string;
  /** Shown small after the price, for example "/mo". */
  period?: string;
  /** The line under the plan name. */
  description: string;
  /** Adds a "Popular" tag. */
  popular?: boolean;
};

export type SignUpValues = {
  name: string;
  email: string;
  password: string;
  role: string;
  size: string;
  /** The `id` of the chosen plan. */
  plan: string;
};

/** Something that happened in the form. Useful for logging, analytics, or a live inspector. */
export type SignUpEvent = {label: string; value?: string};

export type SignUpPageProps = {
  /** Your product name. It is shown above the steps. */
  brand?: string;
  /** The mark inside the square above the brand name. Pass null to hide the square. Defaults to a small face. */
  logo?: ReactNode | null;
  /** Forces light or dark. Leave it out to follow a `.dark` class on a parent element. */
  theme?: SignUpTheme;
  /** The colour of buttons, focus rings and selected items. */
  accent?: SignUpAccent;
  /** How round the corners are. */
  radius?: SignUpRadius;
  /** The choices for "What best describes you?". */
  roles?: string[];
  /** The choices for "How big is your team?". Four fit best. */
  sizes?: string[];
  /** The plans on the last step. Three fit best. */
  plans?: SignUpPlan[];
  /** The plan that is already chosen when the visitor reaches the last step. Pass an empty string to choose none. */
  defaultPlan?: string;
  /** The buttons under "or continue with". Pass an empty list to hide them. */
  providers?: SignUpProviderId[];
  /** Called when a provider button is pressed. Return a name and email to fill them in for the visitor. */
  onProvider?: (provider: SignUpProviderId) => Partial<Pick<SignUpValues, 'name' | 'email'>> | void;
  /**
   * Called when the last step is sent. Return false, or throw, when the account could not be made.
   * Return true (or nothing) when it was.
   */
  onSubmit?: (values: SignUpValues) => boolean | void | Promise<boolean | void>;
  /** Text of the main button on the last step. */
  submitLabel?: string;
  /** Shown when onSubmit says the account could not be made. */
  errorMessage?: string;
  /** Called by the "Go to dashboard" button on the final screen. */
  onFinish?: (values: SignUpValues) => void;
  /** Shows a light/dark button in the top right corner, and calls this when it is pressed. */
  onThemeToggle?: () => void;
  /** Called every time a value changes. */
  onValuesChange?: (values: SignUpValues) => void;
  /** Called with the field the visitor is in, and with null when they leave it. */
  onFocusField?: (field: SignUpField | null) => void;
  /** Called when something happens in the form: a field becomes valid, a step changes, a plan is picked and so on. */
  onEvent?: (event: SignUpEvent) => void;
  signInHref?: string;
  termsHref?: string;
  privacyHref?: string;
  /** Plays soft sounds while true. */
  sound?: boolean;
  /** Anything to show beside the form, such as the `CodePanel`. It is hidden on narrow screens. */
  aside?: ReactNode;
  className?: string;
};

export const DEFAULT_ROLES = ['Designer', 'Developer', 'Founder', 'Marketer', 'Other'];
export const DEFAULT_SIZES = ['Just me', '2–10', '11–50', '50+'];
export const DEFAULT_PLANS: SignUpPlan[] = [
  {id: 'starter', name: 'Starter', price: 'Free', description: '3 projects, community support'},
  {id: 'pro', name: 'Pro', price: '$12', period: '/mo', description: 'Unlimited projects, priority support', popular: true},
  {id: 'team', name: 'Team', price: '$29', period: '/mo', description: 'Shared workspace, roles and SSO'},
];

export const EMPTY_VALUES: SignUpValues = {name: '', email: '', password: '', role: '', size: '', plan: ''};

const EMAIL = /^\S+@\S+\.\S+$/;
const METER = ['', '#c2432f', '#d09a2e', '#7fa24a', '#2f7d5b'];
const METER_TEXT = [' ', 'Weak', 'Okay', 'Good', 'Strong'];
const STEPS = ['Account', 'About you', 'Plan'];
const PROVIDER_NAMES: Record<SignUpProviderId, string> = {google: 'Google', github: 'GitHub'};

const css = (vars: Record<string, string | number>) => vars as unknown as CSSProperties;
const title = (s: string) => s.replace(/\S+/g, (w) => w[0].toUpperCase() + w.slice(1));
const strength = (p: string) => {
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s++;
  return p ? Math.max(1, Math.min(4, s)) : 0;
};

const Tick = () => (
  <span className="su-tick">
    <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  </span>
);

const FaceMark = () => (
  <svg width="26" height="26" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <path d="M10 11v4M22 11v4M16 9l-1.6 8.6 2.6.4M10 23q6 4.6 12 0" />
  </svg>
);

const ProviderIcon = ({id}: {id: SignUpProviderId}) =>
  id === 'google' ? (
    <b style={{fontSize: 13}}>G</b>
  ) : (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.7 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3" />
    </svg>
  );

/** Moves to the next or previous item of a radio group with the arrow keys. */
function arrows(e: KeyboardEvent<HTMLElement>, i: number, count: number, pick: (j: number) => void) {
  const d = ({ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1} as Record<string, number>)[e.key];
  if (!d) return;
  e.preventDefault();
  const j = (i + d + count) % count;
  e.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[role=radio]')[j]?.focus();
  pick(j);
}

export default function SignUpPage({
  brand = 'AI Labs',
  logo,
  theme,
  accent = 'ink',
  radius = 'soft',
  roles = DEFAULT_ROLES,
  sizes = DEFAULT_SIZES,
  plans = DEFAULT_PLANS,
  defaultPlan,
  providers = ['google', 'github'],
  onProvider,
  onSubmit,
  submitLabel = 'Create account',
  errorMessage = 'Something went wrong. Please try again.',
  onFinish,
  onThemeToggle,
  onValuesChange,
  onFocusField,
  onEvent,
  signInHref = '#',
  termsHref = '#',
  privacyHref = '#',
  sound = false,
  aside,
  className,
}: SignUpPageProps) {
  const uid = useId();
  const id = (s: string) => `${uid}-${s}`;
  const initialPlan = defaultPlan ?? plans.find((p) => p.popular)?.id ?? plans[0]?.id ?? '';

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [shown, setShown] = useState<1 | 2 | 3>(1);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [dir, setDir] = useState(1);
  const [max, setMax] = useState(1);
  const [done, setDone] = useState(false);
  const [values, setValues] = useState<SignUpValues>(EMPTY_VALUES);
  const [bad, setBad] = useState<Record<string, boolean>>({});
  const [shake, setShake] = useState<Record<string, boolean>>({});
  const [showPw, setShowPw] = useState(false);
  const [caps, setCaps] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [height, setHeight] = useState<number>();
  const [sounds] = useState(() => new SignUpSounds());

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const panels = useRef<(HTMLDivElement | null)[]>([]);
  const stepRef = useRef(step);
  const valuesRef = useRef(values);
  const was = useRef({name: false, email: false, password: false});
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const pwRef = useRef<HTMLInputElement>(null);
  const callbacks = useRef({onEvent, onValuesChange, onFocusField});

  useEffect(() => {
    callbacks.current = {onEvent, onValuesChange, onFocusField};
  });
  useEffect(() => {
    valuesRef.current = values;
    callbacks.current.onValuesChange?.(values);
  }, [values]);

  const emit = (label: string, value?: string) => callbacks.current.onEvent?.({label, value});
  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };
  useEffect(() => {
    const list = timers.current;
    emit('ready');
    return () => list.forEach(clearTimeout);
  }, []);

  /* ---------- sound ---------- */
  useEffect(() => {
    if (sound) void sounds.enable();
    else sounds.disable();
  }, [sound, sounds]);
  useEffect(() => () => sounds.dispose(), [sounds]);

  /* ---------- what is valid ---------- */
  const nameOk = values.name.trim().length >= 2;
  const emailOk = EMAIL.test(values.email);
  const pwOk = values.password.length >= 8;
  const valid = step === 1 ? nameOk && emailOk && pwOk : step === 2 ? !!(values.role && values.size) : !!values.plan;
  const score = strength(values.password);
  const first = values.name.trim().split(/\s+/)[0] ?? '';

  /* ---------- the box under the heading grows and shrinks with the step ---------- */
  const fit = useCallback(() => {
    const p = panels.current[stepRef.current - 1];
    if (p) setHeight(p.offsetHeight + 12);
  }, []);
  useEffect(() => {
    stepRef.current = step;
    fit();
  }, [step, values.plan, bad, fit]);
  useEffect(() => {
    const ro = new ResizeObserver(fit);
    panels.current.forEach((p) => p && ro.observe(p));
    return () => ro.disconnect();
  }, [fit]);

  /* ---------- values ---------- */
  const change = (key: 'name' | 'email' | 'password', value: string) => {
    const next = {...valuesRef.current, [key]: value};
    setValues(next);
    const okNow = {name: next.name.trim().length >= 2, email: EMAIL.test(next.email), password: next.password.length >= 8}[key];
    if (okNow && !was.current[key]) {
      sounds.tick();
      emit('valid', key);
    }
    was.current[key] = okNow;
    if (okNow) setBad((b) => ({...b, [key]: false}));
  };

  /* ---------- moving between steps ---------- */
  const go = (n: 1 | 2 | 3) => {
    if (n === step || done) return;
    setDir(n > step ? 1 : -1);
    setLeaving(shown);
    setStep(n);
    setMax((m) => Math.max(m, n));
    sounds.page();
    emit('step', String(n));
    later(() => {
      setShown(n);
      setLeaving(null);
      if (n === 3 && initialPlan && !valuesRef.current.plan) {
        setValues((v) => ({...v, plan: initialPlan}));
        emit('plan', JSON.stringify(initialPlan));
      }
      if (n === 1) nameRef.current?.focus({preventScroll: true});
    }, 190);
  };

  const markBad = () => {
    const v = valuesRef.current;
    const list: [string, boolean][] =
      step === 1 ? [['name', v.name.trim().length >= 2], ['email', EMAIL.test(v.email)], ['password', v.password.length >= 8]] : step === 2 ? [['role', !!v.role], ['size', !!v.size]] : [];
    const wrong = list.filter(([, ok]) => !ok).map(([k]) => k);
    setBad(Object.fromEntries(wrong.map((k) => [k, true])));
    setShake(Object.fromEntries(wrong.map((k) => [k, true])));
    later(() => setShake({}), 480);
    if (wrong[0] === 'name') nameRef.current?.focus({preventScroll: true});
    if (wrong[0] === 'email') emailRef.current?.focus({preventScroll: true});
    if (wrong[0] === 'password') pwRef.current?.focus({preventScroll: true});
    sounds.nope();
    emit('invalid', wrong.join(', ') || 'plan');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (done || loading) return;
    if (!valid) {
      markBad();
      return;
    }
    if (step < 3) {
      go((step + 1) as 2 | 3);
      return;
    }
    setLoading(true);
    setFailed(false);
    const t0 = Date.now();
    let ok = true;
    try {
      ok = (await onSubmit?.(values)) !== false;
    } catch {
      ok = false;
    }
    const wait = 700 - (Date.now() - t0);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    setLoading(false);
    if (ok) {
      setDone(true);
      sounds.chime();
      emit('onSubmit(values)', 'true');
    } else {
      setFailed(true);
      sounds.nope();
      emit('onSubmit(values)', 'false');
    }
  };

  /** Back to an empty first step. */
  const reset = () => {
    setDone(false);
    setStep(1);
    setShown(1);
    setLeaving(null);
    setMax(1);
    setDir(1);
    setBad({});
    setShake({});
    setValues(EMPTY_VALUES);
    setShowPw(false);
    setCaps(false);
    setLoading(false);
    setFailed(false);
    was.current = {name: false, email: false, password: false};
    sounds.page();
    emit('reset', 'step 1');
    later(() => nameRef.current?.focus({preventScroll: true}), 60);
  };

  /* ---------- choices ---------- */
  const pick = (key: 'role' | 'size' | 'plan', value: string) => {
    setValues((v) => ({...v, [key]: value}));
    setBad((b) => ({...b, [key]: false}));
    sounds.tap();
    emit(key, JSON.stringify(value));
  };

  /* ---------- text ---------- */
  const heading =
    step === 1
      ? ['Create your account', 'It takes about a minute.']
      : step === 2
        ? [first ? `Nice to meet you, ${first}` : 'Tell us about you', 'Two quick questions and we are done.']
        : [first ? `Last step, ${first}` : 'Choose your plan', 'Pick a plan. You can change it any time.'];
  const chosenPlan = plans.find((p) => p.id === values.plan);
  const lead = logo === undefined ? <FaceMark /> : logo;
  const fieldOf = (t: EventTarget | null) => ((t as HTMLElement | null)?.closest?.('[data-field]')?.getAttribute('data-field') ?? null) as SignUpField | null;

  const ripple = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const b = e.currentTarget;
    const r = b.getBoundingClientRect();
    const d = document.createElement('span');
    d.className = 'su-rp';
    d.style.left = e.clientX - r.left + 'px';
    d.style.top = e.clientY - r.top + 'px';
    b.appendChild(d);
    setTimeout(() => d.remove(), 650);
  };

  const panelProps = (n: number) => ({
    ref: (el: HTMLDivElement | null) => {
      panels.current[n - 1] = el;
    },
    className: cn('su-panel', shown === n && 'su-on', leaving === n && 'su-out'),
    style: css({'--su-dx': dir * 24 + 'px'}),
    inert: shown !== n && leaving !== n,
  });

  return (
    <div className={cn('su-root', className)} data-theme={theme} data-accent={accent} data-radius={radius} onPointerDown={() => sounds.resume()} onKeyDown={() => sounds.resume()}>
      <div className={cn('su-app', aside && 'su-has-aside')}>
        <main className="su-side" onFocus={(e) => callbacks.current.onFocusField?.(fieldOf(e.target))} onBlur={() => callbacks.current.onFocusField?.(null)}>
          <div className="su-bar">
            {onThemeToggle ? (
              <button type="button" className="su-tgl" aria-label="Toggle dark mode" onClick={onThemeToggle}>
                {theme === 'dark' ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
                  </svg>
                )}
              </button>
            ) : null}
            <span>
              Have an account? <a href={signInHref}>Sign in</a>
            </span>
          </div>

          <div className={cn('su-wrap', done && 'su-fin')}>
            <div className="su-brand">
              {lead ? <i>{lead}</i> : null}
              <span>{brand}</span>
            </div>

            <div className="su-stepper">
              {STEPS.map((label, i) => {
                const n = (i + 1) as 1 | 2 | 3;
                const isDone = n < step || done;
                const can = !done && n !== step && (n < step || n <= max);
                return (
                  <button
                    key={label}
                    type="button"
                    className={cn('su-st', n === step && !done && 'su-cur', isDone && 'su-dn', can && 'su-can')}
                    aria-current={n === step && !done ? 'step' : undefined}
                    onClick={() => {
                      if (!can) return;
                      if (n > step && !valid) markBad();
                      else go(n);
                    }}>
                    <i />
                    <span>{`0${n} ${label}`}</span>
                  </button>
                );
              })}
            </div>

            <div className="su-head" aria-live="polite">
              <h1 key={heading[0]}>
                {heading[0].split(' ').map((w, i) => (
                  <React.Fragment key={i}>
                    {i ? ' ' : ''}
                    <b style={css({'--su-w': i + 2})}>{w}</b>
                  </React.Fragment>
                ))}
              </h1>
              <p>{heading[1]}</p>
            </div>

            <form noValidate onSubmit={submit}>
              <div className="su-steps" style={{height}}>
                {/* ---------- step 1 ---------- */}
                <div {...panelProps(1)}>
                  <div className={cn('su-field', nameOk && 'su-ok', bad.name && 'su-bad', shake.name && 'su-shake')} data-field="name" style={css({'--su-i': 0})}>
                    <div className="su-lab">
                      <label htmlFor={id('name')}>Full name</label>
                    </div>
                    <div className="su-inp">
                      <input
                        ref={nameRef}
                        id={id('name')}
                        type="text"
                        autoComplete="name"
                        placeholder="Ada Lovelace"
                        value={values.name}
                        onChange={(e) => change('name', e.target.value)}
                        onBlur={(e) => {
                          const t = title(e.target.value.trimStart());
                          if (t !== e.target.value) change('name', t);
                        }}
                      />
                      <Tick />
                    </div>
                    <p className="su-msg" role="alert">
                      Please enter your name
                    </p>
                  </div>

                  <div className={cn('su-field', emailOk && 'su-ok', bad.email && 'su-bad', shake.email && 'su-shake')} data-field="email" style={css({'--su-i': 1})}>
                    <div className="su-lab">
                      <label htmlFor={id('email')}>Work email</label>
                    </div>
                    <div className="su-inp">
                      <input ref={emailRef} id={id('email')} type="email" autoComplete="email" placeholder="ada@company.com" value={values.email} onChange={(e) => change('email', e.target.value)} />
                      <Tick />
                    </div>
                    <p className="su-msg" role="alert">
                      Please enter a valid email
                    </p>
                  </div>

                  <div className={cn('su-field su-pw', pwOk && 'su-ok', bad.password && 'su-bad', shake.password && 'su-shake')} data-field="password" style={css({'--su-i': 2, marginBottom: 0})}>
                    <div className="su-lab">
                      <label htmlFor={id('pw')}>Password</label>
                    </div>
                    <div className="su-inp">
                      <input
                        ref={pwRef}
                        id={id('pw')}
                        type={showPw ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="At least 8 characters"
                        value={values.password}
                        onChange={(e) => change('password', e.target.value)}
                        onKeyDown={(e) => setCaps(e.getModifierState('CapsLock'))}
                        onKeyUp={(e) => setCaps(e.getModifierState('CapsLock'))}
                        onBlur={() => setCaps(false)}
                      />
                      <Tick />
                      <button type="button" className="su-eye" aria-label={showPw ? 'Hide password' : 'Show password'} onClick={() => setShowPw(!showPw)}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          {showPw ? (
                            <g>
                              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                              <circle cx="12" cy="12" r="3" />
                            </g>
                          ) : (
                            <g>
                              <path d="M10.7 5.1A10.4 10.4 0 0 1 12 5c7 0 10 7 10 7a13 13 0 0 1-1.7 2.7M6.6 6.6A13.5 13.5 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
                              <path d="M14.1 14.1a3 3 0 1 1-4.2-4.2" />
                              <path d="m2 2 20 20" />
                            </g>
                          )}
                        </svg>
                      </button>
                    </div>
                    <div className="su-meter">
                      {[0, 1, 2, 3].map((i) => (
                        <s key={i} style={{background: i < score ? METER[score] : undefined}} />
                      ))}
                      <b className={cn('su-caps', caps && 'su-on')}>Caps Lock</b>
                      <em style={{color: score ? METER[score] : undefined}}>{METER_TEXT[score]}</em>
                    </div>
                    <p className="su-msg" role="alert">
                      Use at least 8 characters
                    </p>
                  </div>
                </div>

                {/* ---------- step 2 ---------- */}
                <div {...panelProps(2)}>
                  <div className={cn('su-field', bad.role && 'su-bad', shake.role && 'su-shake')} style={css({'--su-i': 0, marginBottom: 0})}>
                    <div className="su-lab">What best describes you?</div>
                    <div className="su-chips" role="radiogroup" aria-label="Role">
                      {roles.map((r, i) => (
                        <button key={r} type="button" role="radio" aria-checked={values.role === r} data-field="role" className="su-chip" onClick={() => pick('role', r)} onKeyDown={(e) => arrows(e, i, roles.length, (j) => pick('role', roles[j]))}>
                          {r}
                        </button>
                      ))}
                    </div>
                    <p className="su-msg" role="alert">
                      Pick the one closest to you
                    </p>
                  </div>
                  <div className="su-gap" />
                  <div className={cn('su-field', bad.size && 'su-bad', shake.size && 'su-shake')} style={css({'--su-i': 1, marginBottom: 0})}>
                    <div className="su-lab">How big is your team?</div>
                    <div className="su-seg" role="radiogroup" aria-label="Team size" style={{gridTemplateColumns: `repeat(${sizes.length},1fr)`}}>
                      <i style={{width: `calc((100% - 6px)/${sizes.length})`, opacity: values.size ? 1 : 0, transform: `translateX(${Math.max(0, sizes.indexOf(values.size)) * 100}%)`}} />
                      {sizes.map((s, i) => (
                        <button key={s} type="button" role="radio" aria-checked={values.size === s} data-field="size" onClick={() => pick('size', s)} onKeyDown={(e) => arrows(e, i, sizes.length, (j) => pick('size', sizes[j]))}>
                          {s}
                        </button>
                      ))}
                    </div>
                    <p className="su-msg" role="alert">
                      Choose a team size
                    </p>
                  </div>
                </div>

                {/* ---------- step 3 ---------- */}
                <div {...panelProps(3)}>
                  <div className="su-plans" role="radiogroup" aria-label="Plan" style={css({'--su-i': 0})}>
                    {plans.map((p, i) => (
                      <button key={p.id} type="button" role="radio" aria-checked={values.plan === p.id} data-field="plan" className="su-plan" onClick={() => pick('plan', p.id)} onKeyDown={(e) => arrows(e, i, plans.length, (j) => pick('plan', plans[j].id))}>
                        <span className="su-rd" />
                        <b>
                          {p.name}
                          {p.popular ? <span className="su-tag">Popular</span> : null}
                        </b>
                        <span className="su-ds">{p.description}</span>
                        <span className="su-pr">
                          {p.price}
                          {p.period ? <small> {p.period}</small> : null}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {failed ? (
                <p className="su-error" role="alert">
                  {errorMessage}
                </p>
              ) : null}

              <div className="su-foot">
                {step > 1 ? (
                  <button type="button" className="su-back" aria-label="Back" onClick={() => go((step - 1) as 1 | 2)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M19 12H5M11 6l-6 6 6 6" />
                    </svg>
                  </button>
                ) : null}
                <button type="submit" className={cn('su-go', loading && 'su-load')} aria-disabled={!valid} onPointerDown={ripple}>
                  <span className="su-sp" />
                  <span>{loading ? 'Creating' : step === 3 ? submitLabel : 'Continue'}</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>
              </div>
            </form>

            {providers.length ? (
              <div className={cn('su-alt', (step !== 1 || done) && 'su-off')} inert={step !== 1}>
                <div>
                  <div className="su-or" style={{marginTop: 22}}>
                    or continue with
                  </div>
                  <div className="su-oauth" style={{gridTemplateColumns: `repeat(${Math.min(providers.length, 3)},1fr)`}}>
                    {providers.map((p) => (
                      <button
                        key={p}
                        type="button"
                        className="su-ob"
                        onClick={() => {
                          const got = onProvider?.(p);
                          emit('provider', JSON.stringify(PROVIDER_NAMES[p]));
                          if (got) {
                            const next = {...valuesRef.current, name: got.name ?? valuesRef.current.name, email: got.email ?? valuesRef.current.email};
                            setValues(next);
                            was.current.name = next.name.trim().length >= 2;
                            was.current.email = EMAIL.test(next.email);
                            sounds.tick();
                            pwRef.current?.focus({preventScroll: true});
                          }
                        }}>
                        <ProviderIcon id={p} />
                        {PROVIDER_NAMES[p]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
            <div className={cn('su-alt', (step !== 3 || done) && 'su-off')} inert={step !== 3}>
              <div>
                <p className="su-legal" style={{marginTop: 2}}>
                  By creating an account you agree to our <a href={termsHref}>Terms</a> and <a href={privacyHref}>Privacy Policy</a>.
                </p>
              </div>
            </div>

            <div className={cn('su-donebox', done && 'su-show')} aria-hidden={!done}>
              <div className="su-big">
                <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </div>
              <h2>Welcome, {first || 'there'}.</h2>
              <p>Your account is ready.</p>
              <div className="su-sum">
                <div>
                  <span>Email</span>
                  <b>{values.email}</b>
                </div>
                <div>
                  <span>Role</span>
                  <b>
                    {values.role} &middot; {values.size}
                  </b>
                </div>
                <div>
                  <span>Plan</span>
                  <b>{chosenPlan ? (chosenPlan.price === 'Free' ? `${chosenPlan.name} (Free)` : `${chosenPlan.name} (${chosenPlan.price}${chosenPlan.period ?? ''})`) : ''}</b>
                </div>
              </div>
              <button type="button" className="su-go" style={{width: '100%'}} onClick={() => onFinish?.(values)} onPointerDown={ripple}>
                <span>Go to dashboard</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
              <button type="button" className="su-again" onClick={reset}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 12H5M11 6l-6 6 6 6" />
                </svg>
                Back to 01 Account
              </button>
            </div>
          </div>
        </main>

        {aside ? <div className="su-aside">{aside}</div> : null}
      </div>
    </div>
  );
}