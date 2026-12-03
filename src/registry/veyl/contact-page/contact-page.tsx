'use client';

import {useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref} from 'react';
import {cn} from '@/lib/utils';
import WorldMap from './world-map';
import type {MapOffice} from './world-map-data';
import './contact-page.css';

export type ContactCountry = {
  /** The dialing code, for example "+44". It is saved in `values.countryCode`. */
  code: string;
  /** The country, shown in the list. */
  label: string;
};

export type ContactValues = {
  name: string;
  email: string;
  company: string;
  /** The number as typed, without the country code. */
  phone: string;
  /** For example "+1". */
  countryCode: string;
  inquiry: string;
  message: string;
};

export type ContactPageProps = {
  /** The big heading. */
  title?: string;
  /** The text on the left, next to the form. */
  description?: ReactNode;
  /** The heading inside the card. */
  formTitle?: string;
  /** The line under the card heading. */
  formDescription?: string;
  /** Your company name. Used in the default consent text. */
  brand?: string;
  /** Replaces the whole consent sentence. */
  consent?: ReactNode;
  termsHref?: string;
  privacyHref?: string;
  /** The choices in the "Inquiry Type" list. */
  inquiryTypes?: string[];
  /** The choices in the country code list. */
  countries?: ContactCountry[];
  /** The code selected at first, for example "+1". */
  defaultCountry?: string;
  /** The pins on the map. Keep this array stable (a constant or useMemo). */
  offices?: MapOffice[];
  /** Shows the dotted world map behind the page. Default true. */
  map?: boolean;
  /** Draws glowing curved lines that travel between pins. Default true. */
  connections?: boolean;
  /** Forces a theme. Leave it out to follow a parent with the `dark` class. */
  theme?: 'light' | 'dark';
  /**
   * Called with the form values after they pass validation.
   * Return false (or throw) to show `errorMessage` and keep the form open.
   */
  onSubmit?: (values: ContactValues) => boolean | void | Promise<boolean | void>;
  submitLabel?: string;
  successTitle?: string;
  /** Replaces the "Thanks, <name>." line on the sent screen. */
  successMessage?: ReactNode;
  /** Shown above the button when `onSubmit` fails. */
  errorMessage?: string;
  className?: string;
};

export const DEFAULT_INQUIRY_TYPES = ['Career opportunities', 'Investor inquiries', 'Supplier partnerships', 'General question', 'Something else'];

export const DEFAULT_COUNTRIES: ContactCountry[] = [
  {code: '+1', label: 'United States / Canada'},
  {code: '+44', label: 'United Kingdom'},
  {code: '+91', label: 'India'},
  {code: '+61', label: 'Australia'},
  {code: '+49', label: 'Germany'},
  {code: '+33', label: 'France'},
  {code: '+39', label: 'Italy'},
  {code: '+81', label: 'Japan'},
  {code: '+971', label: 'United Arab Emirates'},
  {code: '+65', label: 'Singapore'},
  {code: '+852', label: 'Hong Kong'},
  {code: '+64', label: 'New Zealand'},
];

const DEFAULT_DESCRIPTION =
  'Please complete the form to reach our team regarding career opportunities, investor inquiries, or supplier partnerships. We will review your message and respond as soon as possible.';

type CheckedField = 'name' | 'email' | 'phone' | 'inquiry' | 'agree';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ---------- a select you can use with the keyboard ---------- */

type SelectOption = {value: string; label: string; hint?: string};

function ContactSelect({
  id, labelId, ariaLabel, options, value, placeholder, display, invalid, describedBy, buttonRef, onChange,
}: {
  id: string;
  labelId?: string;
  ariaLabel?: string;
  options: SelectOption[];
  value: string;
  placeholder?: string;
  display?: (o: SelectOption) => string;
  invalid?: boolean;
  describedBy?: string;
  buttonRef?: Ref<HTMLButtonElement>;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const selected = options.find((o) => o.value === value);
  const listId = `${id}-list`;
  const valId = `${id}-val`;

  const openList = () => {
    setHi(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const pick = (i: number, btn?: HTMLButtonElement | null) => {
    onChange(options[i].value);
    setOpen(false);
    btn?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  useEffect(() => {
    if (open) listRef.current?.children[hi]?.scrollIntoView({block: 'nearest'});
  }, [open, hi]);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) openList();
      else setHi((h) => Math.max(0, Math.min(options.length - 1, h + (e.key === 'ArrowDown' ? 1 : -1))));
    } else if ((e.key === 'Enter' || e.key === ' ') && open) {
      e.preventDefault();
      pick(hi, e.currentTarget);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === 'Tab') {
      setOpen(false);
    } else if (e.key.length === 1 && /\S/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const j = options.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()));
      if (j > -1) {
        if (open) setHi(j);
        else onChange(options[j].value);
      }
    }
  };

  return (
    <div className="ct-sel" ref={rootRef} data-open={open}>
      <button
        ref={buttonRef}
        type="button"
        className="ct-sel-btn"
        data-empty={!selected}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${id}-opt-${hi}` : undefined}
        aria-labelledby={labelId ? `${labelId} ${valId}` : undefined}
        aria-label={labelId ? undefined : ariaLabel}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
      >
        <span className="ct-sel-val" id={valId}>{selected ? (display ? display(selected) : selected.label) : placeholder}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <ul ref={listRef} id={listId} className="ct-sel-list" role="listbox" tabIndex={-1} aria-label={ariaLabel}>
        {options.map((o, i) => (
          <li
            key={o.value}
            id={`${id}-opt-${i}`}
            role="option"
            aria-selected={o.value === value}
            data-hi={open && i === hi}
            onPointerMove={() => setHi(i)}
            onClick={(e) => pick(i, e.currentTarget.parentElement?.parentElement?.querySelector('button'))}
          >
            {o.label}
            {o.hint && <small>{o.hint}</small>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- the page ---------- */

/**
 * A contact page with a dotted world map behind it and a form with checks,
 * a keyboard friendly select, and a "message sent" screen.
 */
export default function ContactPage({
  title = 'Contact Us',
  description = DEFAULT_DESCRIPTION,
  formTitle = 'Send Us an Email',
  formDescription = 'Please fill in the information below. Fields marked with * are required.',
  brand = 'AI Labs',
  consent,
  termsHref = '#',
  privacyHref = '#',
  inquiryTypes = DEFAULT_INQUIRY_TYPES,
  countries = DEFAULT_COUNTRIES,
  defaultCountry = '+1',
  offices,
  map = true,
  connections = true,
  theme,
  onSubmit,
  submitLabel = 'Submit',
  successTitle = 'Message sent',
  successMessage,
  errorMessage = 'Something went wrong. Please try again.',
  className,
}: ContactPageProps) {
  const uid = useId();
  const id = (n: string) => `${uid}-${n}`;

  const [values, setValues] = useState({name: '', email: '', company: '', phone: '', countryCode: defaultCountry, inquiry: '', message: ''});
  const [agree, setAgree] = useState(false);
  const [bad, setBad] = useState<Partial<Record<CheckedField, boolean>>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'leaving' | 'done'>('idle');
  const [failed, setFailed] = useState(false);
  const [who, setWho] = useState('');
  const [ripples, setRipples] = useState<{id: number; x: number; y: number}[]>([]);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const inquiryRef = useRef<HTMLButtonElement>(null);
  const agreeRef = useRef<HTMLInputElement>(null);
  const alive = useRef(false);
  const rippleId = useRef(0);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) => setValues((v) => ({...v, [key]: value}));
  const clear = (f: CheckedField) => setBad((b) => (b[f] ? {...b, [f]: false} : b));

  const focusFirst: Record<CheckedField, () => void> = {
    name: () => nameRef.current?.focus(),
    email: () => emailRef.current?.focus(),
    phone: () => phoneRef.current?.focus(),
    inquiry: () => inquiryRef.current?.focus(),
    agree: () => agreeRef.current?.focus(),
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (status !== 'idle') return;
    const next: Record<CheckedField, boolean> = {
      name: values.name.trim().length < 2,
      email: !/^\S+@\S+\.\S+$/.test(values.email.trim()),
      phone: values.phone.replace(/\D/g, '').length < 6,
      inquiry: !values.inquiry,
      agree: !agree,
    };
    setBad(next);
    const first = (Object.keys(next) as CheckedField[]).find((k) => next[k]);
    if (first) {
      focusFirst[first]();
      return;
    }

    setFailed(false);
    setStatus('sending');
    const started = Date.now();
    let ok = true;
    try {
      const result = await onSubmit?.({
        name: values.name.trim(),
        email: values.email.trim(),
        company: values.company.trim(),
        phone: values.phone.trim(),
        countryCode: values.countryCode,
        inquiry: values.inquiry,
        message: values.message.trim(),
      });
      ok = result !== false;
    } catch {
      ok = false;
    }
    // Keep the spinner up long enough to be seen.
    await sleep(Math.max(0, 700 - (Date.now() - started)));
    if (!alive.current) return;
    if (!ok) {
      setFailed(true);
      setStatus('idle');
      return;
    }
    setWho(values.name.trim().split(/\s+/)[0]);
    setStatus('leaving');
    await sleep(260);
    if (alive.current) setStatus('done');
  }

  function reset() {
    setValues({name: '', email: '', company: '', phone: '', countryCode: defaultCountry, inquiry: '', message: ''});
    setAgree(false);
    setBad({});
    setFailed(false);
    setStatus('idle');
    requestAnimationFrame(() => nameRef.current?.focus());
  }

  const addRipple = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const rp = {id: ++rippleId.current, x: e.clientX - r.left, y: e.clientY - r.top};
    setRipples((l) => [...l, rp]);
    setTimeout(() => alive.current && setRipples((l) => l.filter((x) => x.id !== rp.id)), 650);
  };

  const sending = status === 'sending';
  const field = (f: CheckedField) => bad[f] === true;
  const countryOptions = countries.map((c) => ({value: c.code, label: c.label, hint: c.code}));
  const inquiryOptions = inquiryTypes.map((t) => ({value: t, label: t}));

  return (
    <div className={cn('ct-root', className)} data-theme={theme}>
      {map && <WorldMap offices={offices} connections={connections} />}

      <div className="ct-content">
        <h1 className="ct-title">{title}</h1>
        <div className="ct-grid">
          <p className="ct-lead">{description}</p>

          <section className="ct-card" aria-labelledby={id('title')}>
            {status !== 'done' ? (
              <div className="ct-form" data-out={status === 'leaving'}>
                <h2 className="ct-h" id={id('title')}>{formTitle}</h2>
                <p className="ct-sub">{formDescription}</p>
                <form noValidate onSubmit={handleSubmit}>
                  <div className="ct-f" data-bad={field('name')}>
                    <label htmlFor={id('name')}>Name <i>*</i></label>
                    <input
                      ref={nameRef} id={id('name')} className="ct-in" autoComplete="name" placeholder="Enter your name"
                      value={values.name} aria-invalid={field('name') || undefined} aria-describedby={field('name') ? id('name-err') : undefined}
                      onChange={(e) => { set('name', e.target.value); clear('name'); }}
                    />
                    <p className="ct-err" id={id('name-err')}>Please enter your name</p>
                  </div>

                  <div className="ct-f" data-bad={field('email')}>
                    <label htmlFor={id('email')}>Email <i>*</i></label>
                    <input
                      ref={emailRef} id={id('email')} className="ct-in" type="email" autoComplete="email" placeholder="Enter your email"
                      value={values.email} aria-invalid={field('email') || undefined} aria-describedby={field('email') ? id('email-err') : undefined}
                      onChange={(e) => { set('email', e.target.value); clear('email'); }}
                    />
                    <p className="ct-err" id={id('email-err')}>Please enter a valid email</p>
                  </div>

                  <div className="ct-f">
                    <label htmlFor={id('company')}>Company</label>
                    <input
                      id={id('company')} className="ct-in" autoComplete="organization" placeholder="Enter your company"
                      value={values.company} onChange={(e) => set('company', e.target.value)}
                    />
                  </div>

                  <div className="ct-f" data-bad={field('phone')}>
                    <span className="ct-lab" id={id('phone-lab')}>Phone <i>*</i></span>
                    <div className="ct-phone">
                      <ContactSelect
                        id={id('code')} ariaLabel="Country code" options={countryOptions} value={values.countryCode}
                        display={(o) => o.value} onChange={(v) => set('countryCode', v)}
                      />
                      <input
                        ref={phoneRef} id={id('phone')} className="ct-in" type="tel" autoComplete="tel-national" placeholder="Enter your number"
                        aria-labelledby={id('phone-lab')} value={values.phone}
                        aria-invalid={field('phone') || undefined} aria-describedby={field('phone') ? id('phone-err') : undefined}
                        onChange={(e) => { set('phone', e.target.value); clear('phone'); }}
                      />
                    </div>
                    <p className="ct-err" id={id('phone-err')}>Please enter a valid phone number</p>
                  </div>

                  <div className="ct-f" data-bad={field('inquiry')}>
                    <span className="ct-lab" id={id('inq-lab')}>Inquiry Type <i>*</i></span>
                    <ContactSelect
                      id={id('inq')} labelId={id('inq-lab')} ariaLabel="Inquiry type" buttonRef={inquiryRef}
                      options={inquiryOptions} value={values.inquiry} placeholder="Select your inquiry type"
                      invalid={field('inquiry')} describedBy={field('inquiry') ? id('inq-err') : undefined}
                      onChange={(v) => { set('inquiry', v); clear('inquiry'); }}
                    />
                    <p className="ct-err" id={id('inq-err')}>Please choose an inquiry type</p>
                  </div>

                  <div className="ct-f">
                    <label htmlFor={id('msg')}>Your Message</label>
                    <textarea
                      id={id('msg')} className="ct-ta" value={values.message} onChange={(e) => set('message', e.target.value)}
                      placeholder="Add your message here. For those interested in joining our team: please tell us briefly about your qualifications and the type of position you are seeking (engineering, finance, or administrative support)."
                    />
                  </div>

                  <div className="ct-f ct-f-agree" data-bad={field('agree')}>
                    <label className="ct-agree">
                      <input
                        ref={agreeRef} type="checkbox" checked={agree}
                        aria-invalid={field('agree') || undefined} aria-describedby={field('agree') ? id('agree-err') : undefined}
                        onChange={(e) => { setAgree(e.target.checked); clear('agree'); }}
                      />
                      <i className="ct-box"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></i>
                      <span>
                        {consent ?? (
                          <>
                            I agree to {brand}’s <a href={termsHref}>Terms and Conditions</a> and <a href={privacyHref}>Privacy Policy</a>.* {brand} is committed to protecting and respecting your privacy, and we’ll only use your personal information to contact you regarding your inquiry.
                          </>
                        )}
                      </span>
                    </label>
                    <p className="ct-err" id={id('agree-err')}>Please accept to continue</p>
                  </div>

                  {failed && <p className="ct-form-err" role="alert">{errorMessage}</p>}
                  <button type="submit" className="ct-submit" data-load={sending} disabled={sending} aria-busy={sending} onPointerDown={addRipple}>
                    <span className="ct-sp" aria-hidden="true" />
                    <span>{sending ? 'Sending' : submitLabel}</span>
                    {ripples.map((r) => <span key={r.id} className="ct-rp" style={{left: r.x, top: r.y}} />)}
                  </button>
                </form>
              </div>
            ) : (
              <div className="ct-done" aria-live="polite">
                <div className="ct-tick"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></div>
                <h3>{successTitle}</h3>
                <p>{successMessage ?? <>Thanks, <b>{who}</b>. We will review your message and reply as soon as possible.</>}</p>
                <button type="button" className="ct-again" onClick={reset}>Send another message</button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}