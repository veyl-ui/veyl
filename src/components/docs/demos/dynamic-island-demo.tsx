"use client"

import * as React from "react"
import { usePathname } from "next/navigation"

import {
  DynamicIsland,
  type IslandState,
  type IslandTrack,
} from "@/registry/veyl/dynamic-island"

// The mp3 files live in public/music/ and are not part of the registry.
const tracks: IslandTrack[] = [
  { title: "Shape of You", artist: "Ed Sheeran", src: "/music/shape-of-you.mp3", colors: ["#ff9a3c", "#e11d48"], accent: "#ffb36b", cover: "/covers/shape-of-you.jpg" },
  { title: "Baby", artist: "Justin Bieber", src: "/music/baby.mp3", colors: ["#60a5fa", "#7c3aed"], accent: "#9cc4ff", cover: "/covers/baby.jpg" },
  { title: "We Don't Talk Anymore", artist: "Charlie Puth", src: "/music/we-dont-talk-anymore.mp3", colors: ["#34d399", "#0e7490"], accent: "#7be8c0", cover: "/covers/we-dont-talk-anymore.jpg" },
]

const STATES: { key: IslandState; label: string }[] = [
  { key: "idle", label: "Idle" },
  { key: "compact", label: "Compact" },
  { key: "live", label: "Live" },
  { key: "medium", label: "Medium" },
  { key: "large", label: "Expanded" },
]

export default function DynamicIslandDemo() {
  const pathname = usePathname()
  const fullscreen = !!pathname?.startsWith("/view/")

  const [state, setState] = React.useState<IslandState>("live")
  const [auto, setAuto] = React.useState(true)
  const [full, setFull] = React.useState(false)
  const [height, setHeight] = React.useState(900)

  React.useEffect(() => {
    const on = () => setHeight(window.innerHeight)
    on()
    window.addEventListener("resize", on)
    return () => window.removeEventListener("resize", on)
  }, [])

  // The whole phone is 880px tall, so shrink it to fit the window height.
  const scale = full ? Math.min(1, Math.max(0.3, (height - 150) / 880)) : "fit"

  const pick = (s: IslandState) => {
    setAuto(false)
    setState(s)
  }

  const island = (
    <DynamicIsland
      tracks={tracks}
      state={state}
      onStateChange={setState}
      demo={auto}
      view={full ? "full" : "top"}
      scale={scale}
    />
  )

  // The docs preview stays as it was, with no buttons.
  if (!fullscreen) {
    return <div className="w-full max-w-[520px]">{island}</div>
  }

  const btn = (active: boolean) =>
    "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors " +
    (active ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")

  return (
    <div className="flex min-h-svh w-full flex-col items-center justify-center gap-5 p-6">
      <div className="w-full max-w-[520px]">{island}</div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="flex gap-1 rounded-xl border bg-background p-1" role="group" aria-label="Island state">
          {STATES.map((s) => (
            <button key={s.key} type="button" className={btn(state === s.key)} onClick={() => pick(s.key)}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="flex gap-1 rounded-xl border bg-background p-1">
          <button type="button" className={btn(full)} onClick={() => setFull((v) => !v)}>
            Full phone
          </button>
          <button type="button" className={btn(auto)} onClick={() => setAuto((v) => !v)}>
            Autoplay
          </button>
        </div>
      </div>
    </div>
  )
}