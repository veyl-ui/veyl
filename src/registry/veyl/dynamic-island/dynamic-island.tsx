"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { createIslandSounds } from "./island-sounds"
import "./dynamic-island.css"

export type IslandState = "idle" | "compact" | "live" | "medium" | "large"

export interface IslandTrack {
  title: string
  artist?: string
  /** URL of the audio file. For files in /public use a path like "/music/song.mp3". */
  src: string
  /** Optional cover image URL. Without it the artwork is a gradient. */
  cover?: string
  /** The two gradient colors of the artwork. */
  colors?: [string, string]
  /** Color of the equalizer and the played part of the waveform. */
  accent?: string
}

export interface DynamicIslandProps {
  /** The playlist. Put your audio files in /public and point `src` at them. */
  tracks?: IslandTrack[]
  /** Controlled state of the island. */
  state?: IslandState
  defaultState?: IslandState
  onStateChange?: (state: IslandState) => void
  /** Loops through every state on its own until the visitor touches the island. */
  demo?: boolean
  /** Interface sounds when the island changes size and when you press the controls. Not the music. */
  sounds?: boolean
  /** "fit" scales the phone to its container. A number sets a fixed scale. */
  scale?: number | "fit"
  /** "top" crops to the top of the phone. "full" shows the whole device. */
  view?: "top" | "full"
  /** Any CSS background for the phone's wallpaper. */
  wallpaper?: string
  /** The time shown in the status bar. */
  statusTime?: string
  /** Content drawn on the phone screen, under the island. */
  children?: React.ReactNode
  onTrackChange?: (index: number, track: IslandTrack) => void
  onPlayingChange?: (playing: boolean) => void
  className?: string
}

/* ---------------------------------------------------------------- helpers */

const ORDER: readonly IslandState[] = ["idle", "compact", "live", "medium", "large"]
const BARS = 44
const DEMO_SEQUENCE: [IslandState, number][] = [
  ["live", 0],
  ["medium", 1700],
  ["large", 3400],
  ["idle", 8200],
  ["compact", 9700],
]
const DEMO_LOOP = 12000
const FALLBACK_COLORS: [string, string] = ["#5b7cfa", "#14b8a6"]

const fmt = (x: number) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, "0")}`

function pseudoBars(seed: number) {
  let r = seed * 9301 + 49297
  return Array.from({ length: BARS }, (_, i) => {
    r = (r * 9301 + 49297) % 233280
    return 16 + Math.round((Math.sin(i / 3 + seed) * 0.5 + 0.5) * 24 + (r / 233280) * 24)
  })
}

/* A real waveform from the audio. Skipped for big files or when the host blocks CORS. */
async function readBars(src: string): Promise<number[] | null> {
  try {
    const res = await fetch(src)
    if ((Number(res.headers.get("content-length")) || 0) > 9e6) return null
    const buf = await res.arrayBuffer()
    if (buf.byteLength > 9e6) return null
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    const ac = new Ctor()
    const audio = await ac.decodeAudioData(buf)
    void ac.close()
    const data = audio.getChannelData(0)
    const seg = Math.floor(data.length / BARS)
    if (!seg) return null
    const out: number[] = []
    for (let b = 0; b < BARS; b++) {
      let sum = 0
      let n = 0
      for (let j = b * seg; j < (b + 1) * seg; j += 8) {
        sum += data[j] * data[j]
        n++
      }
      out.push(Math.sqrt(sum / n))
    }
    const mx = Math.max(...out)
    const mn = Math.min(...out)
    if (mx - mn * 0.9 <= 0) return null
    return out.map((v) => Math.round(10 + Math.pow((v - mn * 0.9) / (mx - mn * 0.9), 1.5) * 56))
  } catch {
    return null
  }
}

/* ------------------------------------------------------------- small parts */

const Eq = () => (
  <span className="di-eq" aria-hidden="true">
    <i />
    <i />
    <i />
    <i />
  </span>
)

function SkipButton({
  dir,
  label,
  onTap,
  onScrub,
  onScrubChange,
  children,
}: {
  dir: 1 | -1
  label: string
  onTap: () => void
  onScrub: (seconds: number) => void
  onScrubChange: (on: boolean) => void
  children: React.ReactNode
}) {
  const [hold, setHold] = React.useState(false)
  const timer = React.useRef(0)
  const loop = React.useRef(0)
  const held = React.useRef(false)

  const end = () => {
    window.clearTimeout(timer.current)
    window.clearInterval(loop.current)
    setHold(false)
    onScrubChange(false)
  }
  React.useEffect(() => () => {
    window.clearTimeout(timer.current)
    window.clearInterval(loop.current)
  }, [])

  return (
    <button
      type="button"
      className={cn("di-sk", hold && "di-hold")}
      data-dir={dir}
      data-di-act=""
      aria-label={label}
      onPointerDown={() => {
        held.current = false
        timer.current = window.setTimeout(() => {
          held.current = true
          setHold(true)
          onScrubChange(true)
          loop.current = window.setInterval(() => onScrub(dir * 0.9), 90)
        }, 380)
      }}
      onPointerUp={end}
      onPointerLeave={end}
      onPointerCancel={end}
      onClick={() => {
        if (held.current) {
          held.current = false
          return
        }
        onTap()
      }}
    >
      {children}
    </button>
  )
}

/* --------------------------------------------------------------- component */

export function DynamicIsland({
  tracks = [],
  state: stateProp,
  defaultState = "compact",
  onStateChange,
  demo = false,
  sounds = true,
  scale = "fit",
  view = "top",
  wallpaper,
  statusTime = "9:41",
  children,
  onTrackChange,
  onPlayingChange,
  className,
}: DynamicIslandProps) {
  /* ---- island state (controlled or not) ---- */
  const [inner, setInner] = React.useState<IslandState>(defaultState)
  const state = stateProp ?? inner
  const stateRef = React.useRef(state)
  stateRef.current = state
  const [auto, setAuto] = React.useState(demo)
  React.useEffect(() => setAuto(demo), [demo])

  const soundsOn = React.useRef(sounds)
  soundsOn.current = sounds
  const snd = React.useMemo(() => createIslandSounds(() => soundsOn.current), [])
  React.useEffect(() => {
    const unlock = () => snd.unlock()
    window.addEventListener("pointerdown", unlock, { passive: true })
    window.addEventListener("keydown", unlock, { passive: true })
    return () => {
      window.removeEventListener("pointerdown", unlock)
      window.removeEventListener("keydown", unlock)
    }
  }, [snd])

  const go = React.useCallback(
    (next: IslandState) => {
      const prev = stateRef.current
      if (prev === next) return
      snd.morph(prev, next, ORDER)
      stateRef.current = next
      if (stateProp === undefined) setInner(next)
      onStateChange?.(next)
    },
    [snd, stateProp, onStateChange]
  )
  const goRef = React.useRef(go)
  goRef.current = go

  /* the demo loop */
  React.useEffect(() => {
    if (!auto) return
    let ids: number[] = []
    const run = () => {
      ids = DEMO_SEQUENCE.map(([s, t]) => window.setTimeout(() => goRef.current(s), t))
      ids.push(window.setTimeout(run, DEMO_LOOP))
    }
    run()
    return () => ids.forEach(window.clearTimeout)
  }, [auto])
  const stopAuto = () => setAuto(false)

  /* ---- music ---- */
  const audioRef = React.useRef<HTMLAudioElement | null>(null)
  const playingRef = React.useRef(false)
  const [playing, setPlayingState] = React.useState(false)
  const [index, setIndex] = React.useState(0)
  const [popKey, setPopKey] = React.useState(0)
  const [cur, setCur] = React.useState(0)
  const [dur, setDur] = React.useState(0)
  const [bars, setBars] = React.useState<number[]>(() => pseudoBars(2))
  const [scrubbing, setScrubbing] = React.useState(false)

  const count = tracks.length
  const i = count ? index % count : 0
  const track: IslandTrack | undefined = tracks[i]
  const setPlaying = (v: boolean) => {
    playingRef.current = v
    setPlayingState(v)
  }

  React.useEffect(() => {
    const a = new Audio()
    a.preload = "metadata"
    audioRef.current = a
    const meta = () => setDur(Number.isFinite(a.duration) ? a.duration : 0)
    a.addEventListener("loadedmetadata", meta)
    a.addEventListener("durationchange", meta)
    return () => {
      a.removeEventListener("loadedmetadata", meta)
      a.removeEventListener("durationchange", meta)
      a.pause()
      a.removeAttribute("src")
      audioRef.current = null
    }
  }, [])

  /* load the track whenever it changes, and keep playing if we were */
  React.useEffect(() => {
    const a = audioRef.current
    if (!a || !track) return
    a.src = track.src
    a.currentTime = 0
    setCur(0)
    setDur(0)
    if (playingRef.current) a.play().catch(() => setPlaying(false))
    let dead = false
    setBars(pseudoBars(i + 2))
    void readBars(track.src).then((b) => {
      if (!dead && b) setBars(b)
    })
    return () => {
      dead = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track?.src])

  const lastIndex = React.useRef(i)
  React.useEffect(() => {
    if (lastIndex.current !== i && track) {
      lastIndex.current = i
      setPopKey((k) => k + 1)
      onTrackChange?.(i, track)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i])
  React.useEffect(() => {
    onPlayingChange?.(playing)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing])

  React.useEffect(() => {
    const a = audioRef.current
    if (!a) return
    const onEnded = () => {
      if (count > 1) setIndex((n) => n + 1)
      else {
        a.currentTime = 0
        a.play().catch(() => setPlaying(false))
      }
    }
    a.addEventListener("ended", onEnded)
    return () => a.removeEventListener("ended", onEnded)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count])
  React.useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => {
      const a = audioRef.current
      if (a) setCur(a.currentTime)
    }, 200)
    return () => window.clearInterval(id)
  }, [playing])

  const toggle = () => {
    const a = audioRef.current
    if (!a || !track) return
    stopAuto()
    if (playingRef.current) {
      a.pause()
      setPlaying(false)
      snd.pause()
    } else {
      setPlaying(true)
      a.play().catch(() => setPlaying(false))
      snd.play()
    }
  }
  const change = (dir: 1 | -1) => {
    const a = audioRef.current
    if (!a || !count) return
    stopAuto()
    snd.skip(dir)
    if (dir < 0 && a.currentTime > 3) {
      a.currentTime = 0
      setCur(0)
    } else setIndex((n) => (n + dir + count) % count)
  }
  const seekBy = (d: number) => {
    const a = audioRef.current
    if (!a) return
    stopAuto()
    const total = Number.isFinite(a.duration) ? a.duration : 0
    const t = a.currentTime + d
    if (total && t >= total - 0.05) {
      if (count > 1) setIndex((n) => n + 1)
      else a.currentTime = 0
      return
    }
    a.currentTime = Math.max(0, t)
    setCur(a.currentTime)
  }
  const seekTo = (ratio: number) => {
    const a = audioRef.current
    if (!a || !dur) return
    stopAuto()
    a.currentTime = Math.max(0, Math.min(1, ratio)) * dur
    setCur(a.currentTime)
    snd.seek()
  }

  /* ---- island interaction ---- */
  const islandRef = React.useRef<HTMLDivElement>(null)
  const onIslandClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("[data-di-act]")) return
    stopAuto()
    go(state === "large" ? "compact" : ORDER[(ORDER.indexOf(state) + 1) % ORDER.length])
  }
  const onIslandKey = (e: React.KeyboardEvent) => {
    if (e.target !== islandRef.current) return
    if (e.key === "Enter" || (e.key === " " && state !== "large")) {
      e.preventDefault()
      islandRef.current?.click()
    } else if (e.key === "Escape") {
      stopAuto()
      go("compact")
    }
  }
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = islandRef.current
      if (!el || !(stateRef.current === "large" || document.activeElement === el)) return
      if (e.key === " " && stateRef.current === "large") {
        e.preventDefault()
        toggle()
      } else if (e.key === "ArrowRight") {
        e.preventDefault()
        if (e.shiftKey) change(1)
        else {
          seekBy(5)
          snd.seek()
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault()
        if (e.shiftKey) change(-1)
        else {
          seekBy(-5)
          snd.seek()
        }
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })
  /* tapping outside folds the big card back to compact */
  React.useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (stateRef.current !== "large") return
      if (islandRef.current?.contains(e.target as Node)) return
      goRef.current("compact")
    }
    document.addEventListener("pointerdown", onDown)
    return () => document.removeEventListener("pointerdown", onDown)
  }, [])

  /* ---- fit the phone to its container ---- */
  const rootRef = React.useRef<HTMLDivElement>(null)
  const [k, setK] = React.useState(typeof scale === "number" ? scale : 1)
  React.useLayoutEffect(() => {
    if (typeof scale === "number") {
      setK(scale)
      return
    }
    const el = rootRef.current
    if (!el) return
    const fit = () => setK(Math.min(1, Math.max(0.3, el.clientWidth / 440)))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [scale])

  /* ---- render ---- */
  const colors = track?.colors ?? FALLBACK_COLORS
  const total = dur || 0
  const played = total ? Math.round((cur / total) * BARS) : 0
  const title = track?.title ?? "Nothing playing"
  const artist = track?.artist ?? ""
  const art = (cls?: string) => (
    <span
      key={popKey}
      className={cn("di-art", popKey > 0 && "di-pop", cls)}
      data-cover={track?.cover ? "" : undefined}
      style={track?.cover ? { backgroundImage: `url("${track.cover.replace(/"/g, "%22")}")` } : undefined}
      aria-hidden="true"
    />
  )
  const layer = (name: string, on: boolean, node: React.ReactNode) => (
    <div className={cn("di-layer", `di-l-${name}`, on && "di-on")} inert={!on} aria-hidden={!on}>
      {node}
    </div>
  )

  const rootStyle = {
    "--di-k": k,
    "--di-vw": `${440 * k}px`,
    "--di-vh": `${(view === "full" ? 880 : 560) * k}px`,
  } as React.CSSProperties
  const islandStyle = {
    "--di-c1": colors[0],
    "--di-c2": colors[1],
    "--di-ac": track?.accent ?? colors[0],
  } as React.CSSProperties

  return (
    <div ref={rootRef} className={cn("di-root", className)} style={rootStyle}>
      <div className="di-view">
        <div className="di-scale">
          <div className="di-phone">
            <i className="di-btn di-btn-a" />
            <i className="di-btn di-btn-b" />
            <i className="di-btn di-btn-c" />
            <i className="di-btn di-btn-d" />
            <div className="di-screen">
              <div className="di-wall" style={wallpaper ? { background: wallpaper } : undefined} />
              {children && <div className="di-content">{children}</div>}

              <div className="di-status" data-hide={state === "live" || state === "medium" || state === "large"}>
                <span>{statusTime}</span>
                <span className="di-status-r">
                  <svg width="19" height="12" viewBox="0 0 19 12" fill="#111" aria-hidden="true">
                    <rect x="0" y="8" width="3.2" height="4" rx="1" />
                    <rect x="5" y="5.5" width="3.2" height="6.5" rx="1" />
                    <rect x="10" y="2.8" width="3.2" height="9.2" rx="1" />
                    <rect x="15" y="0" width="3.2" height="12" rx="1" />
                  </svg>
                  <svg width="27" height="13" viewBox="0 0 27 13" aria-hidden="true">
                    <rect x=".5" y=".5" width="22" height="12" rx="3.8" fill="none" stroke="#111" opacity=".4" />
                    <rect x="2" y="2" width="19" height="9" rx="2.5" fill="#111" />
                    <path d="M24 4.5v4c.9-.3 1.6-1.1 1.6-2s-.7-1.7-1.6-2z" fill="#111" opacity=".5" />
                  </svg>
                </span>
              </div>

              <div
                ref={islandRef}
                className={cn("di-island", playing && "di-playing")}
                data-state={state}
                style={islandStyle}
                role="button"
                tabIndex={0}
                aria-expanded={state === "medium" || state === "large"}
                aria-label="Dynamic Island"
                onClick={onIslandClick}
                onKeyDown={onIslandKey}
              >
                {layer(
                  "compact",
                  state === "compact",
                  <>
                    {art()}
                    <Eq />
                  </>
                )}
                {layer(
                  "live",
                  state === "live",
                  <>
                    {art()}
                    <span className="di-t">{title}</span>
                    <Eq />
                  </>
                )}
                {layer(
                  "head",
                  state === "medium" || state === "large",
                  <>
                    {art()}
                    <span className="di-ti">{title}</span>
                    <span className="di-su">{artist}</span>
                    <Eq />
                  </>
                )}
                {layer(
                  "body",
                  state === "large",
                  <>
                    <div
                      className={cn("di-wave", scrubbing && "di-seeking")}
                      data-di-act=""
                      role="slider"
                      aria-label="Seek"
                      aria-valuemin={0}
                      aria-valuemax={Math.round(total)}
                      aria-valuenow={Math.round(cur)}
                      onClick={(e) => {
                        const r = e.currentTarget.getBoundingClientRect()
                        seekTo((e.clientX - r.left) / r.width)
                      }}
                    >
                      {bars.map((h, n) => (
                        <i key={n} className={n < played ? "di-p" : undefined} style={{ height: h }} />
                      ))}
                    </div>
                    <div className="di-times">
                      <span>{fmt(cur)}</span>
                      <span>-{fmt(Math.max(0, total - cur))}</span>
                    </div>
                    <div className="di-ctrls">
                      <SkipButton
                        dir={-1}
                        label="Previous"
                        onTap={() => change(-1)}
                        onScrub={(s) => {
                          seekBy(s)
                          snd.tick()
                        }}
                        onScrubChange={setScrubbing}
                      >
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M6 5.5h2v13H6zM20 5.7v12.6a.8.8 0 0 1-1.2.7L9.5 12.7a.8.8 0 0 1 0-1.4L18.8 5a.8.8 0 0 1 1.2.7z" />
                        </svg>
                      </SkipButton>
                      <button
                        type="button"
                        className="di-pl"
                        data-di-act=""
                        aria-label={playing ? "Pause" : "Play"}
                        onClick={toggle}
                      >
                        <svg className="di-ic-play" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M8 5.6v12.8a.9.9 0 0 0 1.4.8l10-6.4a.9.9 0 0 0 0-1.5l-10-6.4A.9.9 0 0 0 8 5.6z" />
                        </svg>
                        <svg className="di-ic-pause" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <rect x="6.5" y="5" width="4" height="14" rx="1.3" />
                          <rect x="13.5" y="5" width="4" height="14" rx="1.3" />
                        </svg>
                      </button>
                      <SkipButton
                        dir={1}
                        label="Next"
                        onTap={() => change(1)}
                        onScrub={(s) => {
                          seekBy(s)
                          snd.tick()
                        }}
                        onScrubChange={setScrubbing}
                      >
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M16 5.5h2v13h-2zM4 5.7v12.6a.8.8 0 0 0 1.2.7l9.3-6.3a.8.8 0 0 0 0-1.4L5.2 5A.8.8 0 0 0 4 5.7z" />
                        </svg>
                      </SkipButton>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}