/* Small sounds made with the Web Audio API. There are no audio files to ship. */

export interface SidebarSounds {
  /** Call from a user gesture so the browser allows audio. */
  unlock(): void
  hover(index?: number): void
  click(): void
  flow(): void
  group(open: boolean): void
  collapse(collapsed: boolean): void
}

interface Tone {
  f: number
  f2?: number
  t: number
  v: number
  a?: number
  d?: number
  type?: OscillatorType
}

const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]

export function createSidebarSounds(isOn: () => boolean): SidebarSounds {
  let ctx: AudioContext | null = null
  let master: GainNode | null = null

  const unlock = () => {
    if (typeof window === "undefined") return
    if (!ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return
      ctx = new Ctor()
      master = ctx.createGain()
      master.gain.value = 0.55
      master.connect(ctx.destination)
    }
    if (ctx.state === "suspended") void ctx.resume()
  }

  const tone = (o: Tone) => {
    if (!ctx || !master || !isOn() || ctx.state !== "running") return
    const t0 = ctx.currentTime + (o.d ?? 0)
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = o.type ?? "sine"
    osc.frequency.setValueAtTime(o.f, t0)
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t0 + o.t)
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.exponentialRampToValueAtTime(o.v, t0 + (o.a ?? 0.006))
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + o.t)
    osc.connect(gain)
    gain.connect(master)
    osc.start(t0)
    osc.stop(t0 + o.t + 0.03)
  }

  return {
    unlock,
    /* Hovering walks up a pentatonic scale, so moving down the menu sounds like a tiny melody. */
    hover(i = 0) {
      const n = i % SCALE.length
      const octave = 1 + Math.floor(i / SCALE.length) * 0.5
      tone({ f: SCALE[n] * octave, t: 0.1, v: 0.02, a: 0.004 })
      tone({ f: SCALE[n] * octave * 2, t: 0.06, v: 0.006, a: 0.004 })
    },
    click() {
      tone({ f: 420, f2: 640, t: 0.09, v: 0.05, type: "triangle" })
      tone({ f: 1280, t: 0.05, v: 0.012 })
    },
    /* A rising shimmer that matches the glow running down the line, then a soft chime as it lands. */
    flow() {
      tone({ f: 360, f2: 1500, t: 0.68, v: 0.028, a: 0.18 })
      tone({ f: 720, f2: 2200, t: 0.68, v: 0.01, type: "triangle", a: 0.22 })
      tone({ f: 988, t: 0.55, v: 0.05, d: 0.58 })
      tone({ f: 1318, t: 0.65, v: 0.032, d: 0.63 })
      tone({ f: 1760, t: 0.6, v: 0.012, d: 0.68 })
    },
    group(open) {
      tone(open ? { f: 340, f2: 560, t: 0.14, v: 0.045, type: "triangle" } : { f: 560, f2: 340, t: 0.14, v: 0.04, type: "triangle" })
    },
    collapse(collapsed) {
      if (collapsed) {
        tone({ f: 520, f2: 220, t: 0.24, v: 0.05 })
        tone({ f: 260, f2: 110, t: 0.28, v: 0.03, type: "triangle" })
      } else {
        tone({ f: 220, f2: 560, t: 0.26, v: 0.05 })
        tone({ f: 440, f2: 1100, t: 0.24, v: 0.02, type: "triangle" })
      }
    },
  }
}