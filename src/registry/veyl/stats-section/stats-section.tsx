"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import {
  defaultStats,
  defaultTestimonials,
  type StatItem,
  type Testimonial,
} from "./stats-section-data"
import "./stats-section.css"

export type { StatItem, Testimonial }

export interface StatsSectionProps {
  badge?: string
  badgeIcon?: React.ReactNode
  title?: string
  /** Muted first line under the title. */
  lead?: string
  /** Darker second line under the title. */
  leadEmphasis?: string
  /** Pass `null` to hide the link. */
  cta?: { label: string; href: string } | null
  stats?: StatItem[]
  testimonials?: Testimonial[]
  defaultIndex?: number
  /** Milliseconds per testimonial, or `false` to turn autoplay off. */
  autoplay?: number | false
  /** Show the skeleton. The entrance plays when this turns false. */
  loading?: boolean
  /** Force a theme. Leave empty to follow the `.dark` class. */
  theme?: "light" | "dark"
  className?: string
}

type Dir = 1 | -1
const css = (vars: Record<string, string | number>) => vars as React.CSSProperties
const prefersReduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

/* One text block: real content and skeleton bars share a grid cell. */
function Slot({
  as: Tag = "span",
  className,
  bars,
  delay,
  children,
}: {
  as?: "span" | "p" | "div"
  className?: string
  bars: string[]
  delay?: number
  children: React.ReactNode
}) {
  return (
    <Tag className={cn("st-h", className)}>
      <span className={cn("st-tx", delay !== undefined && "st-rv")} style={css({ "--d": delay ?? 0 })}>
        {children}
      </span>
      <span className="st-sk" aria-hidden="true">
        {bars.map((w, i) => (
          <i key={i} style={{ width: w }} />
        ))}
      </span>
    </Tag>
  )
}

/* Rolling digits. Whole numbers only. */
function Odometer({ value, suffix = "", play = true }: { value: number; suffix?: string; play?: boolean }) {
  const chars = String(Math.max(0, Math.floor(value))).split("")
  return (
    <span className="st-odo" role="img" aria-label={`${value}${suffix}`}>
      {chars.map((c, i) => (
        <span key={i} className="st-dg" aria-hidden="true">
          <span className="st-rl" style={css({ "--d": play ? Number(c) : 0, transitionDelay: `${i * 70}ms` })}>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <b key={n}>{n}</b>
            ))}
          </span>
        </span>
      ))}
      {suffix && (
        <span className="st-ch" aria-hidden="true">
          {suffix}
        </span>
      )}
    </span>
  )
}

const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)

export function StatsSection({
  badge = "Built for financial precision",
  badgeIcon,
  title = "Financial clarity tools are a shared mission today, not just for finance leads",
  lead = "Predict growth, control spend, and close the books faster",
  leadEmphasis = "across every wallet — all in real time.",
  cta = { label: "See it in action now", href: "#" },
  stats = defaultStats,
  testimonials = defaultTestimonials,
  defaultIndex = 0,
  autoplay = 7000,
  loading = false,
  theme,
  className,
}: StatsSectionProps) {
  const rootRef = React.useRef<HTMLElement>(null)
  const cardRef = React.useRef<HTMLElement>(null)
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const timer = React.useRef<number>(0)
  const busy = React.useRef(false)

  /* ---------- entrance: plays once the section is visible and not loading ---------- */
  const [seen, setSeen] = React.useState(false)
  const [intro, setIntro] = React.useState(false)
  const ready = seen && !loading

  React.useEffect(() => {
    const el = rootRef.current
    if (!el) return
    if (typeof IntersectionObserver === "undefined") {
      setSeen(true)
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true)
          io.disconnect()
        }
      },
      { threshold: 0.15 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  React.useEffect(() => {
    if (!ready) {
      setIntro(false)
      return
    }
    const t = window.setTimeout(() => setIntro(true), prefersReduced() ? 0 : 1900)
    return () => window.clearTimeout(t)
  }, [ready])

  /* ---------- testimonials ---------- */
  const count = testimonials.length
  const [index, setIndex] = React.useState(() => Math.min(Math.max(defaultIndex, 0), Math.max(count - 1, 0)))
  const [leaving, setLeaving] = React.useState<Dir | 0>(0)
  const [entering, setEntering] = React.useState<Dir | 0>(0)
  const [swap, setSwap] = React.useState(false)
  const current = testimonials[index] ?? testimonials[0]

  const go = React.useCallback(
    (dir: Dir) => {
      if (busy.current || count < 2) return
      busy.current = true
      setLeaving(dir)
      setSwap(true)
      timer.current = window.setTimeout(
        () => {
          setIndex((i) => (i + dir + count) % count)
          setLeaving(0)
          setEntering(dir)
          setSwap(false)
          timer.current = window.setTimeout(() => {
            busy.current = false
          }, 420)
        },
        prefersReduced() ? 0 : 300
      )
    },
    [count]
  )

  React.useEffect(() => () => window.clearTimeout(timer.current), [])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault()
      go(1)
    } else if (e.key === "ArrowLeft") {
      e.preventDefault()
      go(-1)
    }
  }

  /* swipe or drag the card */
  const drag = React.useRef({ on: false, x: 0, dx: 0 })
  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button || (e.target as HTMLElement).closest("button,a")) return
    drag.current = { on: true, x: e.clientX, dx: 0 }
    e.currentTarget.setPointerCapture(e.pointerId)
    e.currentTarget.classList.add("st-drag")
    if (bodyRef.current) bodyRef.current.style.transition = "none"
  }
  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const card = e.currentTarget
    const r = card.getBoundingClientRect()
    card.style.setProperty("--mx", `${e.clientX - r.left}px`)
    card.style.setProperty("--my", `${e.clientY - r.top}px`)
    const d = drag.current
    if (!d.on || !bodyRef.current) return
    d.dx = e.clientX - d.x
    bodyRef.current.style.transform = `translateX(${d.dx * 0.4}px)`
    bodyRef.current.style.opacity = String(1 - Math.min(Math.abs(d.dx) / 420, 0.4))
  }
  const endDrag = (e: React.PointerEvent<HTMLElement>) => {
    const d = drag.current
    if (!d.on) return
    d.on = false
    e.currentTarget.classList.remove("st-drag")
    const body = bodyRef.current
    if (body) {
      body.style.transition = "transform .5s cubic-bezier(.16,1,.3,1), opacity .4s"
      body.style.transform = ""
      body.style.opacity = ""
      window.setTimeout(() => {
        if (body) body.style.transition = ""
      }, 520)
    }
    if (Math.abs(d.dx) > 60) go(d.dx < 0 ? 1 : -1)
  }

  const dx = leaving ? (leaving > 0 ? -16 : 16) : entering ? (entering > 0 ? 16 : -16) : 0
  const autoplayOn = autoplay !== false && count > 1 && intro

  const words = title.split(" ")

  return (
    <section
      ref={rootRef}
      data-theme={theme}
      aria-busy={loading}
      aria-labelledby="st-title"
      className={cn("st-root", loading && "st-loading", ready && "st-in", className)}
    >
      <div className="st-wrap">
        <div className="st-left">
          <Slot as="span" className="st-badge" bars={["100%"]} delay={0}>
            {badgeIcon ?? (
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M11 2.05V13h10.95A10 10 0 1 1 11 2.05z" />
                <path d="M13 2.05A10 10 0 0 1 21.95 11H13z" opacity=".55" />
              </svg>
            )}
            {badge}
          </Slot>

          <div className="st-head">
            <span className="st-bar" aria-hidden="true" />
            <h2 id="st-title" aria-label={title} className="st-h st-title">
              <span className="st-tx">
                {words.map((w, i) => (
                  <React.Fragment key={i}>
                    <span className="st-w" aria-hidden="true">
                      <span style={css({ "--i": i })}>{w}</span>
                    </span>{" "}
                  </React.Fragment>
                ))}
              </span>
              <span className="st-sk" aria-hidden="true">
                <i style={{ width: "97%" }} />
                <i style={{ width: "94%" }} />
                <i style={{ width: "76%" }} />
              </span>
            </h2>
          </div>

          <Slot as="p" className="st-lead" bars={["92%", "70%"]} delay={5}>
            {lead} <b>{leadEmphasis}</b>
          </Slot>

          {cta && (
            <a href={cta.href} className="st-h st-cta">
              <span className="st-tx st-rv" style={css({ "--d": 6 })}>
                <span className="st-lbl">{cta.label}</span>
                <span className="st-arw" aria-hidden="true">
                  {[0, 1].map((k) => (
                    <svg key={k} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M7 17L17 7M8 7h9v9" />
                    </svg>
                  ))}
                </span>
              </span>
              <span className="st-sk" aria-hidden="true">
                <i />
              </span>
            </a>
          )}

          {current && (
            <>
              <figure
                ref={cardRef}
                className="st-quote"
                tabIndex={0}
                role="group"
                aria-roledescription="carousel"
                aria-label="Customer testimonials"
                onKeyDown={onKeyDown}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
              >
                <div
                  key={index}
                  ref={bodyRef}
                  className={cn("st-qb", leaving !== 0 && "st-out", entering !== 0 && leaving === 0 && "st-enter")}
                  style={css({ "--st-dx": `${dx}px` })}
                  aria-live="polite"
                >
                  <p className="st-text st-rv" style={css({ "--d": 7 })}>
                    {current.quote}
                  </p>
                  <div className="st-who st-rv" style={css({ "--d": 8 })}>
                    <div>
                      <span
                        className="st-av"
                        style={{
                          background: `linear-gradient(135deg, ${current.color ?? "#5f70ee"}, color-mix(in srgb, ${current.color ?? "#5f70ee"} 55%, #000))`,
                        }}
                      >
                        {current.avatar ? <img src={current.avatar} alt="" /> : initials(current.name)}
                      </span>
                      <span>{current.name}</span>
                    </div>
                    <span className="st-brand">
                      {current.logo}
                      {current.company}
                    </span>
                  </div>
                </div>

                <div className="st-qsk" aria-hidden="true">
                  <i className="st-line" style={{ width: "96%" }} />
                  <i className="st-line" style={{ width: "92%" }} />
                  <i className="st-line" style={{ width: "48%" }} />
                  <div className="st-row">
                    <div>
                      <i style={{ width: 24, height: 24, borderRadius: "50%" }} />
                      <i style={{ width: 112, height: 13 }} />
                    </div>
                    <i style={{ width: 72, height: 13 }} />
                  </div>
                </div>

                {autoplay !== false && count > 1 && (
                  <div className="st-prog" aria-hidden="true">
                    <i
                      key={index}
                      className={cn(autoplayOn && "st-run")}
                      style={css({ "--st-ap": `${autoplay}ms` })}
                      onAnimationEnd={() => go(1)}
                    />
                  </div>
                )}
              </figure>

              <Slot as="div" className="st-meta" bars={["", ""]} delay={9}>
                <div className="st-pills">
                  <button type="button" aria-label="Previous testimonial" onClick={() => go(-1)}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 12H5M11 6l-6 6 6 6" />
                    </svg>
                  </button>
                  <button type="button" aria-label="Next testimonial" onClick={() => go(1)}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>
                </div>
                <span>
                  <span className="st-count">
                    <Odometer value={index + 1} />
                    <span className="st-ch">/</span>
                    <Odometer value={count} />
                  </span>
                  <span className="st-sep">—</span>
                  <span className={cn("st-source", swap && "st-swap")}>{current.source ?? current.company}</span>
                </span>
              </Slot>
            </>
          )}
        </div>

        <div className="st-right">
          {stats.map((s, i) => {
            const d = i * 3 + 2
            return (
              <div key={s.label} className="st-stat" style={css({ "--d": d })}>
                <div className="st-si">
                  <Slot as="p" className="st-num" bars={["96px"]} delay={d + 1}>
                    <Odometer value={s.value} suffix={s.suffix} play={ready} />
                  </Slot>
                  <Slot as="p" className="st-name" bars={["116px"]} delay={d + 2}>
                    {s.label}
                    {s.icon && <span className="st-ic">{s.icon}</span>}
                  </Slot>
                  <Slot as="p" className="st-desc" bars={["", ""]} delay={d + 3}>
                    {s.description} <b>{s.emphasis}</b>
                  </Slot>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}