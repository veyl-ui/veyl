"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { createSidebarSounds } from "./sidebar-sounds"
import {
  defaultGroups,
  HaloLogo,
  type SidebarChild,
  type SidebarGroup,
  type SidebarItem,
} from "./sidebar-data"
import "./collapsible-sidebar.css"

export type { SidebarChild, SidebarGroup, SidebarItem }

export interface SidebarBrand {
  name: string
  /** Any SVG or image. Defaults to the Halo mark. */
  logo?: React.ReactNode
  href?: string
}

export interface SidebarUser {
  name: string
  email?: string
  /** Image URL. Falls back to initials. */
  avatar?: string
  initials?: string
}

export interface SidebarMenuItem {
  label: string
  icon?: React.ReactNode
  onSelect?: () => void
}

export interface CollapsibleSidebarProps {
  groups?: SidebarGroup[]
  brand?: SidebarBrand
  /** The row at the bottom. Leave it out to hide the row. */
  user?: SidebarUser
  /** Entries in the menu that opens from the user row. */
  menu?: SidebarMenuItem[]
  search?: boolean
  searchPlaceholder?: string
  activeKey?: string
  defaultActiveKey?: string
  onNavigate?: (key: string) => void
  collapsed?: boolean
  defaultCollapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  /** Small screens only: whether the drawer is open. */
  mobileOpen?: boolean
  onMobileOpenChange?: (open: boolean) => void
  /** Soft sounds on hover and click. */
  sounds?: boolean
  /** ⌘B / Ctrl+B toggles, ⌘K / Ctrl+K focuses search. */
  shortcuts?: boolean
  /** localStorage key that remembers the collapsed state. Pass null to turn it off. */
  storageKey?: string | null
  /** Use your router's link, for example next/link. Defaults to a plain <a>. */
  linkComponent?: React.ElementType
  theme?: "light" | "dark"
  className?: string
}

/* ---------------------------------------------------------------- helpers */

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

function useControllable<T>(value: T | undefined, initial: T, onChange?: (v: T) => void) {
  const [inner, setInner] = React.useState(initial)
  const controlled = value !== undefined
  const set = React.useCallback(
    (v: T) => {
      if (!controlled) setInner(v)
      onChange?.(v)
    },
    [controlled, onChange]
  )
  return [controlled ? (value as T) : inner, set, setInner] as const
}

function ripple(el: HTMLElement, e: React.MouseEvent) {
  if (reducedMotion()) return
  const r = el.getBoundingClientRect()
  const dot = document.createElement("span")
  dot.className = "cs-rip"
  dot.style.left = `${e.clientX - r.left}px`
  dot.style.top = `${e.clientY - r.top}px`
  el.prepend(dot)
  window.setTimeout(() => dot.remove(), 650)
}

const Icon = ({ d, className }: { d: string; className?: string }) => (
  <svg className={cn("cs-i", className)} viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
)
const ICONS = {
  search: "M11 4.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM20 20l-4.2-4.2",
  left: "M14.5 6l-6 6 6 6",
  down: "M6 9l6 6 6-6",
  ud: "M8 9l4-4 4 4M8 15l4 4 4-4",
}

/* ------------------------------------------------------- the curved lines */

const R = 10
const EX = 11
const elbow = (y: number) => `V${y - R}Q.5 ${y} ${0.5 + R} ${y}H${EX}`

interface Flow {
  key: string
  id: number
}

function SubTree({
  group,
  items,
  open,
  collapsed,
  activeKey,
  flow,
  arriveKey,
  register,
  onChoose,
}: {
  group: string
  items: SidebarChild[]
  open: boolean
  collapsed: boolean
  activeKey: string
  flow: Flow | null
  arriveKey: string | null
  register: (key: string) => (el: HTMLElement | null) => void
  onChoose: (e: React.MouseEvent<HTMLElement>, key: string, href?: string, parent?: string) => void
}) {
  const Anchor = "a" as const
  const box = React.useRef<HTMLDivElement>(null)
  const litRef = React.useRef<SVGPathElement>(null)
  const cometRef = React.useRef<SVGPathElement>(null)
  const lastFlow = React.useRef(0)
  const [mids, setMids] = React.useState<number[]>([])
  const sig = items.map((i) => i.key).join("|")

  /* measure the real row positions, so the lines always meet the items */
  React.useLayoutEffect(() => {
    const rows = box.current?.querySelectorAll<HTMLElement>("[data-cs-row]")
    if (!rows) return
    setMids(Array.from(rows, (r) => r.offsetTop + r.offsetHeight / 2))
  }, [sig, collapsed])

  const idx = items.findIndex((i) => i.key === activeKey)
  let base = ""
  if (mids.length === items.length && items.length) {
    base = `M.5 0${elbow(mids[mids.length - 1])}`
    mids.slice(0, -1).forEach((y) => {
      base += `M.5 ${y - R}Q.5 ${y} ${0.5 + R} ${y}H${EX}`
    })
  }
  const lit = idx >= 0 && mids[idx] !== undefined ? `M.5 0${elbow(mids[idx])}` : ""

  /* keep the lit line drawn, and run the glow when the click came from the user */
  React.useEffect(() => {
    const line = litRef.current
    const comet = cometRef.current
    if (!line || !comet || !lit) return
    let len = 0
    try {
      len = line.getTotalLength()
    } catch {
      return
    }
    line.style.strokeDasharray = String(len)
    line.style.strokeDashoffset = "0"
    if (!flow || flow.id === lastFlow.current || items[idx]?.key !== flow.key) return
    lastFlow.current = flow.id
    if (reducedMotion() || typeof line.animate !== "function") return
    const seg = 34
    const T = 700
    const easing = "cubic-bezier(.45,.05,.25,1)"
    line.getAnimations().forEach((a) => a.cancel())
    comet.getAnimations().forEach((a) => a.cancel())
    line.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: T, easing })
    comet.style.strokeDasharray = `${seg} ${len + seg}`
    comet.animate(
      [
        { strokeDashoffset: seg, opacity: 1 },
        { strokeDashoffset: -len, opacity: 1, offset: 0.9 },
        { strokeDashoffset: -len, opacity: 0 },
      ],
      { duration: T + 80, easing }
    )
  }, [lit, flow, idx, items])

  return (
    <div className="cs-sub" id={`cs-sub-${group}`}>
      <div className="cs-sub-in" ref={box} inert={!open}>
        <svg className="cs-tree" aria-hidden="true">
          <path className="cs-base" d={base} />
          <path ref={litRef} className={cn("cs-lit", lit && "cs-on")} d={lit} />
          <path ref={cometRef} className="cs-comet" d={lit} />
        </svg>
        {items.map((c) => {
          const real = c.href && c.href !== "#"
          return (
            <Anchor
              key={c.key}
              ref={register(c.key)}
              href={c.href ?? "#"}
              data-cs-row=""
              data-cs-item=""
              aria-current={c.key === activeKey ? "page" : undefined}
              className={cn("cs-si", c.key === activeKey && "cs-on", arriveKey === c.key && "cs-arrive")}
              onClick={(e) => onChoose(e, c.key, real ? c.href : undefined, group)}
            >
              <span className="cs-lbl">{c.label}</span>
            </Anchor>
          )
        })}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------- the sidebar */

export function CollapsibleSidebar({
  groups = defaultGroups,
  brand = { name: "Halo" },
  user,
  menu = [],
  search = true,
  searchPlaceholder = "Search",
  activeKey: activeKeyProp,
  defaultActiveKey,
  onNavigate,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  mobileOpen: mobileOpenProp,
  onMobileOpenChange,
  sounds = true,
  shortcuts = true,
  storageKey = "veyl-sidebar",
  linkComponent,
  theme,
  className,
}: CollapsibleSidebarProps) {
  const Link = (linkComponent ?? "a") as React.ElementType

  /* ---- what exists ---- */
  const parentOf = React.useMemo(() => {
    const m = new Map<string, string>()
    groups.forEach((g) => g.items.forEach((i) => i.children?.forEach((c) => m.set(c.key, i.key))))
    return m
  }, [groups])
  const firstKey = React.useMemo(() => {
    for (const g of groups) for (const i of g.items) return i.children?.[0]?.key ?? i.key
    return ""
  }, [groups])

  /* ---- state ---- */
  const [activeKey, setActive] = useControllable(activeKeyProp, defaultActiveKey ?? firstKey, undefined)
  const [collapsedRaw, , setCollapsedInner] = useControllable(collapsedProp, defaultCollapsed, undefined)
  const [mobileOpen, setMobileOpen] = useControllable(mobileOpenProp, false, onMobileOpenChange)
  const [isMobile, setIsMobile] = React.useState(false)
  const [openGroups, setOpenGroups] = React.useState<Set<string>>(() => {
    const parent = parentOf.get(activeKeyProp ?? defaultActiveKey ?? firstKey)
    return new Set(parent ? [parent] : [])
  })
  const [query, setQuery] = React.useState("")
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [ready, setReady] = React.useState(false)
  const [flow, setFlow] = React.useState<Flow | null>(null)
  const [arriveKey, setArriveKey] = React.useState<string | null>(null)
  const [sparkKey, setSparkKey] = React.useState<string | null>(null)
  const [tip, setTip] = React.useState<{ text: string; top: number; left: number } | null>(null)
  const [fly, setFly] = React.useState<{ group: string; top: number; left: number; show: boolean } | null>(null)

  const collapsed = collapsedRaw && !isMobile

  /* ---- filtering ---- */
  const q = query.trim().toLowerCase()
  const view = React.useMemo(() => {
    if (!q) return groups
    return groups
      .map((g) => ({
        ...g,
        items: g.items
          .map((i) => {
            const self = i.label.toLowerCase().includes(q)
            if (!i.children) return self ? i : null
            const kids = self ? i.children : i.children.filter((c) => c.label.toLowerCase().includes(q))
            return kids.length ? { ...i, children: kids } : null
          })
          .filter((i): i is SidebarItem => i !== null),
      }))
      .filter((g) => g.items.length)
  }, [groups, q])
  const isOpen = (key: string) => (q ? true : openGroups.has(key))
  const openKey = view.flatMap((g) => g.items.filter((i) => i.children && isOpen(i.key)).map((i) => i.key)).join("|")

  /* ---- refs ---- */
  const navRef = React.useRef<HTMLElement>(null)
  const hovRef = React.useRef<HTMLSpanElement>(null)
  const indRef = React.useRef<HTMLSpanElement>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const els = React.useRef(new Map<string, HTMLElement>())
  const timers = React.useRef<number[]>([])
  const flowId = React.useRef(0)
  const lastHover = React.useRef<Element | null>(null)
  const flyTimer = React.useRef(0)
  const live = React.useRef({ activeKey, collapsed, openKey, parentOf })
  live.current = { activeKey, collapsed, openKey, parentOf }

  const register = React.useCallback(
    (key: string) => (el: HTMLElement | null) => {
      if (el) els.current.set(key, el)
      else els.current.delete(key)
    },
    []
  )

  /* ---- sounds ---- */
  const soundsOn = React.useRef(sounds)
  soundsOn.current = sounds
  const snd = React.useMemo(() => createSidebarSounds(() => soundsOn.current), [])
  React.useEffect(() => {
    const unlock = () => snd.unlock()
    window.addEventListener("pointerdown", unlock, { passive: true })
    window.addEventListener("keydown", unlock, { passive: true })
    return () => {
      window.removeEventListener("pointerdown", unlock)
      window.removeEventListener("keydown", unlock)
    }
  }, [snd])

  /* ---- the sliding pills ---- */
  const place = (pill: HTMLElement, target: HTMLElement, snap: boolean) => {
    const nav = navRef.current
    if (!nav) return
    const n = nav.getBoundingClientRect()
    const r = target.getBoundingClientRect()
    pill.classList.toggle("cs-snap", snap)
    pill.style.height = `${r.height}px`
    pill.style.left = `${r.left - n.left}px`
    pill.style.width = `${r.width}px`
    pill.style.right = "auto"
    pill.style.transform = `translateY(${r.top - n.top + nav.scrollTop}px)`
  }
  const updateInd = (snap: boolean) => {
    const ind = indRef.current
    if (!ind) return
    const { activeKey: a, collapsed: c, openKey: ok, parentOf: po } = live.current
    const own = els.current.get(a)
    const parent = po.get(a)
    let target: HTMLElement | null | undefined = own
    if (parent) {
      const open = ok.split("|").includes(parent)
      target = open && !c && own && own.offsetParent ? own : els.current.get(parent)
    }
    if (!target || !target.offsetParent) {
      ind.style.opacity = "0"
      return
    }
    ind.style.opacity = "1"
    place(ind, target, snap)
  }
  const track = (ms = 480) => {
    const t0 = performance.now()
    const step = () => {
      updateInd(true)
      if (performance.now() - t0 < ms) requestAnimationFrame(step)
    }
    step()
  }

  const first = React.useRef(true)
  React.useLayoutEffect(() => {
    updateInd(first.current)
    first.current = false
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey])
  React.useEffect(() => {
    track(520)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collapsed, openKey, q, groups])
  React.useEffect(() => {
    const on = () => updateInd(true)
    window.addEventListener("resize", on)
    void document.fonts?.ready.then(on)
    return () => window.removeEventListener("resize", on)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ---- mount: media query, saved state, first-paint guard ---- */
  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)")
    const on = () => setIsMobile(mq.matches)
    on()
    mq.addEventListener("change", on)
    if (storageKey && collapsedProp === undefined) {
      try {
        const saved = window.localStorage.getItem(storageKey)
        if (saved !== null) setCollapsedInner(saved === "true")
      } catch {}
    }
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)))
    return () => {
      mq.removeEventListener("change", on)
      cancelAnimationFrame(id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  React.useEffect(() => () => timers.current.forEach(window.clearTimeout), [])
  React.useEffect(() => {
    if (!isMobile) setMobileOpen(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile])

  /* ---- collapse ---- */
  const hideFloating = () => {
    setTip(null)
    setFly((f) => (f ? { ...f, show: false } : f))
  }
  const setCollapsed = (v: boolean) => {
    if (collapsedProp === undefined) setCollapsedInner(v)
    onCollapsedChange?.(v)
    if (storageKey) {
      try {
        window.localStorage.setItem(storageKey, String(v))
      } catch {}
    }
    snd.collapse(v)
    hideFloating()
    setMenuOpen(false)
  }

  /* ---- keyboard ---- */
  const focusSearch = () => {
    if (isMobile) setMobileOpen(true)
    if (collapsed) setCollapsed(false)
    window.setTimeout(() => inputRef.current?.focus(), collapsed ? 380 : 0)
  }
  React.useEffect(() => {
    if (!shortcuts) return
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === "b") {
        e.preventDefault()
        if (isMobile) setMobileOpen(!mobileOpen)
        else setCollapsed(!collapsed)
      } else if (mod && e.key.toLowerCase() === "k" && search) {
        e.preventDefault()
        focusSearch()
      } else if (e.key === "Escape") {
        setMenuOpen(false)
        hideFloating()
        if (document.activeElement === inputRef.current) {
          setQuery("")
          inputRef.current?.blur()
        }
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  })
  React.useEffect(() => {
    if (!menuOpen) return
    const close = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest("[data-cs-menu]")) setMenuOpen(false)
    }
    document.addEventListener("pointerdown", close)
    return () => document.removeEventListener("pointerdown", close)
  }, [menuOpen])

  /* ---- choosing ---- */
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }
  const choose = (e: React.MouseEvent<HTMLElement>, key: string, href?: string, parent?: string) => {
    if (!href) e.preventDefault()
    ripple(e.currentTarget, e)
    setActive(key)
    onNavigate?.(key)
    if (parent && !collapsed) {
      flowId.current += 1
      setFlow({ key, id: flowId.current })
      snd.flow()
      setSparkKey(parent)
      later(() => setSparkKey(null), 650)
      later(() => setArriveKey(key), 580)
      later(() => setArriveKey(null), 1530)
    } else {
      snd.click()
    }
    if (isMobile) setMobileOpen(false)
  }
  const toggleGroup = (key: string, e: React.MouseEvent<HTMLElement>) => {
    if (collapsed) return
    ripple(e.currentTarget, e)
    const next = new Set(openGroups)
    const open = !next.has(key)
    if (open) next.add(key)
    else next.delete(key)
    setOpenGroups(next)
    snd.group(open)
  }

  /* ---- hover: pill, sound, tooltip, flyout ---- */
  const onNavMove = (e: React.PointerEvent) => {
    const it = (e.target as HTMLElement).closest<HTMLElement>("[data-cs-item]")
    const hov = hovRef.current
    if (!it || !hov) return
    place(hov, it, !hov.classList.contains("cs-show"))
    hov.classList.add("cs-show")
    if (it !== lastHover.current) {
      lastHover.current = it
      const all = Array.from(navRef.current?.querySelectorAll<HTMLElement>("[data-cs-item]") ?? []).filter((x) => x.offsetParent)
      snd.hover(all.indexOf(it))
    }
  }
  const showTip = (el: HTMLElement, text: string) => {
    const r = el.getBoundingClientRect()
    setTip({ text, left: r.right + 10, top: r.top + r.height / 2 - 14 })
  }
  const onNavOver = (e: React.PointerEvent) => {
    if (!collapsed) return
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-cs-tip],[data-cs-group]")
    if (!el) return
    const r = el.getBoundingClientRect()
    if (el.dataset.csGroup) {
      window.clearTimeout(flyTimer.current)
      setTip(null)
      setFly({ group: el.dataset.csGroup, left: r.right + 10, top: Math.max(8, r.top - 6), show: true })
    } else {
      setFly((f) => (f ? { ...f, show: false } : f))
      showTip(el, el.dataset.csTip ?? "")
    }
  }
  const onNavOut = (e: React.PointerEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-cs-tip],[data-cs-group]")
    if (!el) return
    if (el.dataset.csGroup) {
      const to = e.relatedTarget as HTMLElement | null
      if (to?.closest?.(".cs-fly")) return
      flyTimer.current = window.setTimeout(() => setFly((f) => (f ? { ...f, show: false } : f)), 140)
    } else setTip(null)
  }
  const edgeHover = (el: HTMLElement, text: string, i: number) => {
    snd.hover(i)
    if (collapsed) showTip(el, text)
  }

  const flyGroup = fly ? groups.flatMap((g) => g.items).find((i) => i.key === fly.group) : undefined
  const empty = q !== "" && view.length === 0
  const initials = user ? user.initials ?? user.name.split(" ").map((w) => w[0]).join("").slice(0, 2) : ""
  const logo = brand.logo ?? <HaloLogo />

  const brandInner = (
    <>
      <span className="cs-logo">
        <span className="cs-mark">{logo}</span>
      </span>
      <span className="cs-two cs-fade">
        <b className="cs-lbl">{brand.name}</b>
      </span>
    </>
  )

  return (
    <div
      className={cn("cs-root", ready && "cs-ready", className)}
      data-collapsed={collapsed}
      data-mobile={mobileOpen || undefined}
      data-theme={theme}
    >
      <aside className="cs-sb" aria-label="Main">
        <button
          type="button"
          className="cs-edge"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}
        >
          <Icon d={ICONS.left} />
        </button>

        <div className="cs-sb-head">
          {brand.href ? (
            <Link
              href={brand.href}
              className="cs-ws"
              onPointerEnter={(e: React.PointerEvent<HTMLElement>) => edgeHover(e.currentTarget, brand.name, 0)}
              onPointerLeave={() => setTip(null)}
              onClick={() => snd.click()}
            >
              {brandInner}
            </Link>
          ) : (
            <button
              type="button"
              className="cs-ws"
              onPointerEnter={(e) => edgeHover(e.currentTarget, brand.name, 0)}
              onPointerLeave={() => setTip(null)}
              onClick={() => snd.click()}
            >
              {brandInner}
            </button>
          )}
        </div>

        {search && (
          <label
            className="cs-search"
            onPointerEnter={(e) => edgeHover(e.currentTarget, "Search  ⌘K", 1)}
            onPointerLeave={() => setTip(null)}
            onClick={() => {
              snd.click()
              if (collapsed) focusSearch()
            }}
          >
            <Icon d={ICONS.search} />
            <input
              ref={inputRef}
              className="cs-input"
              value={query}
              placeholder={searchPlaceholder}
              aria-label="Search menu"
              autoComplete="off"
              onChange={(e) => setQuery(e.target.value)}
            />
            <kbd className="cs-kbd cs-fade">⌘K</kbd>
          </label>
        )}

        <nav
          ref={navRef}
          className={cn("cs-nav", empty && "cs-empty")}
          onPointerMove={onNavMove}
          onPointerOver={onNavOver}
          onPointerOut={onNavOut}
          onPointerLeave={() => {
            hovRef.current?.classList.remove("cs-show")
            lastHover.current = null
          }}
          onScroll={() => updateInd(true)}
        >
          <span ref={hovRef} className="cs-hov" aria-hidden="true" />
          <span ref={indRef} className="cs-ind" aria-hidden="true" />

          {view.map((g, gi) => (
            <React.Fragment key={g.label ?? gi}>
              {g.label && !q && <span className="cs-glabel cs-lbl">{g.label}</span>}
              {g.items.map((item) => {
                const icon = item.icon && <span className="cs-icon">{item.icon}</span>
                if (item.children) {
                  const open = isOpen(item.key)
                  return (
                    <React.Fragment key={item.key}>
                      <button
                        type="button"
                        ref={register(item.key)}
                        className={cn("cs-it cs-grp", open && "cs-open", sparkKey === item.key && "cs-spark")}
                        data-cs-item=""
                        data-cs-group={item.key}
                        aria-expanded={open}
                        aria-controls={`cs-sub-${item.key}`}
                        onClick={(e) => toggleGroup(item.key, e)}
                      >
                        {icon}
                        <span className="cs-lbl cs-fade">{item.label}</span>
                        <Icon d={ICONS.down} className="cs-chev cs-fade" />
                      </button>
                      <SubTree
                        group={item.key}
                        items={item.children}
                        open={open && !collapsed}
                        collapsed={collapsed}
                        activeKey={activeKey}
                        flow={flow}
                        arriveKey={arriveKey}
                        register={register}
                        onChoose={choose}
                      />
                    </React.Fragment>
                  )
                }
                const real = item.href && item.href !== "#"
                return (
                  <Link
                    key={item.key}
                    ref={register(item.key)}
                    href={item.href ?? "#"}
                    data-cs-item=""
                    data-cs-tip={item.label}
                    aria-current={item.key === activeKey ? "page" : undefined}
                    className={cn("cs-it", item.key === activeKey && "cs-on")}
                    onClick={(e: React.MouseEvent<HTMLElement>) => choose(e, item.key, real ? item.href : undefined)}
                  >
                    {icon}
                    <span className="cs-lbl cs-fade">{item.label}</span>
                    {item.badge !== undefined && <span className="cs-bdg">{item.badge}</span>}
                  </Link>
                )
              })}
            </React.Fragment>
          ))}
          <div className="cs-nores">No matches</div>
        </nav>

        {user && (
          <div className="cs-sb-foot" data-cs-menu="">
            {menu.length > 0 && (
              <div className={cn("cs-menu", menuOpen && "cs-open")} role="menu">
                {menu.map((m, i) => (
                  <React.Fragment key={m.label}>
                    {i === menu.length - 1 && menu.length > 1 && <hr />}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        snd.click()
                        setMenuOpen(false)
                        m.onSelect?.()
                      }}
                    >
                      {m.icon}
                      {m.label}
                    </button>
                  </React.Fragment>
                ))}
              </div>
            )}
            <button
              type="button"
              className="cs-me"
              aria-haspopup={menu.length ? "menu" : undefined}
              aria-expanded={menu.length ? menuOpen : undefined}
              onPointerEnter={(e) => edgeHover(e.currentTarget, user.name, 2)}
              onPointerLeave={() => setTip(null)}
              onClick={() => {
                snd.click()
                if (menu.length) setMenuOpen(!menuOpen)
                setTip(null)
              }}
            >
              <span className="cs-av">{user.avatar ? <img src={user.avatar} alt="" /> : initials}</span>
              <span className="cs-two cs-fade">
                <b className="cs-lbl">{user.name}</b>
                {user.email && <small className="cs-lbl">{user.email}</small>}
              </span>
              {menu.length > 0 && <Icon d={ICONS.ud} className="cs-fade" />}
            </button>
          </div>
        )}
      </aside>

      <div className="cs-scrim" onClick={() => setMobileOpen(false)} />

      <div
        className={cn("cs-tt", tip && "cs-show")}
        style={tip ? { left: tip.left, top: tip.top } : undefined}
        role="tooltip"
      >
        {tip?.text}
      </div>
      <div
        className={cn("cs-fly", fly?.show && "cs-show")}
        style={fly ? { left: fly.left, top: fly.top } : undefined}
        onPointerEnter={() => window.clearTimeout(flyTimer.current)}
        onPointerLeave={() => {
          flyTimer.current = window.setTimeout(() => setFly((f) => (f ? { ...f, show: false } : f)), 140)
        }}
      >
        {flyGroup && (
          <>
            <h6>{flyGroup.label}</h6>
            {flyGroup.children?.map((c) => (
              <Link
                key={c.key}
                href={c.href ?? "#"}
                className={cn(c.key === activeKey && "cs-on")}
                onClick={(e: React.MouseEvent<HTMLElement>) => {
                  choose(e, c.key, c.href && c.href !== "#" ? c.href : undefined)
                  setFly((f) => (f ? { ...f, show: false } : f))
                }}
              >
                {c.label}
              </Link>
            ))}
          </>
        )}
      </div>
    </div>
  )
}