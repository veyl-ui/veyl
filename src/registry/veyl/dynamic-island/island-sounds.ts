/* Small interface sounds made with the Web Audio API. There are no audio files to ship. */

export type IslandSoundState = "idle" | "compact" | "live" | "medium" | "large"

export interface IslandSounds {
  /** Call from a user gesture so the browser allows audio. */
  unlock(): void
  /** The island changes size. Rises when it opens, falls when it closes. */
  morph(from: IslandSoundState, to: IslandSoundState, order: readonly IslandSoundState[]): void
  play(): void
  pause(): void
  skip(direction: 1 | -1): void
  /** One tick while holding next or previous to scrub. */
  tick(): void
  seek(): void
}

export function createIslandSounds(isOn: () => boolean): IslandSounds {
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
      master.gain.value = 0.7
      master.connect(ctx.destination)
    }
    if (ctx.state === "suspended") void ctx.resume()
  }

  const tone = (
    f: number,
    f2: number | null,
    t: number,
    v: number,
    d = 0,
    type: OscillatorType = "sine",
    a = 0.008
  ) => {
    if (!ctx || !master || !isOn() || ctx.state !== "running") return
    const t0 = ctx.currentTime + d
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(f, t0)
    if (f2) osc.frequency.exponentialRampToValueAtTime(f2, t0 + t)
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.exponentialRampToValueAtTime(v, t0 + a)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + t)
    osc.connect(gain)
    gain.connect(master)
    osc.start(t0)
    osc.stop(t0 + t + 0.03)
  }

  return {
    unlock,
    morph(from, to, order) {
      const a = order.indexOf(from)
      const b = order.indexOf(to)
      const span = Math.abs(b - a)
      if (b > a) {
        tone(260 + a * 60, 560 + b * 130, 0.17 + 0.05 * span, 0.05, 0, "sine", 0.02)
        tone(520 + a * 120, 1100 + b * 200, 0.15 + 0.05 * span, 0.014, 0, "triangle", 0.02)
        tone(880 + b * 70, null, 0.14, 0.03, 0.11 + 0.03 * span)
        if (to === "large") {
          ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, null, 0.55, 0.022, 0.1 + i * 0.055, "sine", 0.02))
        }
        if (to === "medium") {
          ;[659.25, 880].forEach((f, i) => tone(f, null, 0.3, 0.02, 0.12 + i * 0.06))
        }
      } else {
        tone(720, 240, 0.2 + 0.04 * span, 0.05, 0, "sine", 0.01)
        tone(1100, 420, 0.16, 0.012, 0, "triangle", 0.01)
        tone(150, 62, 0.2, 0.07, 0.1, "sine", 0.01)
        if (to === "idle") tone(420, null, 0.07, 0.02, 0.2, "triangle")
      }
    },
    play() {
      tone(523.25, 783.99, 0.12, 0.05, 0, "triangle")
      tone(1046.5, null, 0.1, 0.015, 0.06)
    },
    pause() {
      tone(783.99, 440, 0.13, 0.05, 0, "triangle")
    },
    skip(direction) {
      if (direction > 0) tone(480, 900, 0.1, 0.045, 0, "triangle")
      else tone(900, 480, 0.1, 0.045, 0, "triangle")
      tone(1400, null, 0.05, 0.012, 0.05)
    },
    tick() {
      tone(1500 + Math.random() * 200, null, 0.022, 0.012, 0, "square", 0.002)
    },
    seek() {
      tone(900, 1200, 0.05, 0.02, 0, "sine", 0.004)
    },
  }
}