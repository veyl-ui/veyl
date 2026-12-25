import * as React from "react"

export interface StatItem {
  /** Whole number that rolls up. Rendered as `${value}${suffix}`. */
  value: number
  suffix?: string
  label: string
  /** Any 16px icon: your own SVG, Pika, Lucide, etc. */
  icon?: React.ReactNode
  /** Muted first line. */
  description: string
  /** Darker second line. */
  emphasis: string
}

export interface Testimonial {
  quote: string
  name: string
  /** Shown next to the logo on the card. */
  company: string
  /** Shown after the counter, e.g. "Pulse Technology". Falls back to company. */
  source?: string
  logo?: React.ReactNode
  /** Image URL. Falls back to initials on a gradient. */
  avatar?: string
  /** Gradient colour for the initials avatar. */
  color?: string
}

const svg = {
  viewBox: "0 0 16 16",
  "aria-hidden": true,
} as const

export const ClockIcon = () => (
  <svg {...svg}>
    <circle cx="8" cy="8" r="8" fill="#7a5af0" />
    <path d="M8 4v4.2l2.6 1.6" stroke="#fff" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export const WalletIcon = () => (
  <svg {...svg}>
    <rect x="1" y="3" width="14" height="11" rx="2.4" fill="#3fb56b" />
    <path d="M1.6 5.4h12.8" stroke="#fff" strokeOpacity=".55" strokeWidth="1.2" />
    <rect x="9.6" y="7.6" width="5.4" height="3" rx="1.2" fill="#fff" />
    <circle cx="11.4" cy="9.1" r=".7" fill="#3fb56b" />
  </svg>
)

export const DatabaseIcon = () => (
  <svg {...svg}>
    <ellipse cx="8" cy="3.6" rx="6" ry="2.6" fill="#e8508f" />
    <path d="M2 6.2v3.2c0 1.4 2.7 2.6 6 2.6s6-1.2 6-2.6V6.2c0 1.4-2.7 2.6-6 2.6S2 7.6 2 6.2z" fill="#e8508f" opacity=".8" />
    <path d="M2 10.4v2c0 1.4 2.7 2.6 6 2.6s6-1.2 6-2.6v-2c0 1.4-2.7 2.6-6 2.6s-6-1.2-6-2.6z" fill="#e8508f" opacity=".6" />
  </svg>
)

const mark = (shape: React.ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    {shape}
  </svg>
)

const PulseMark = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="3" y="3" width="8" height="8" rx="2" />
    <rect x="13" y="3" width="8" height="8" rx="2" opacity=".55" />
    <rect x="3" y="13" width="8" height="8" rx="2" opacity=".55" />
    <rect x="13" y="13" width="8" height="8" rx="2" />
  </svg>
)

export const defaultStats: StatItem[] = [
  {
    value: 72,
    suffix: "%",
    label: "Faster reports",
    icon: <ClockIcon />,
    description: "Most finance teams export clean reports and track data",
    emphasis: "automatically across multiple accounts daily",
  },
  {
    value: 52,
    suffix: "%",
    label: "Lower spend",
    icon: <WalletIcon />,
    description: "Finance leads reduce spend and build new policies",
    emphasis: "with flexible controls and built-in approval limits.",
  },
  {
    value: 45,
    suffix: "%",
    label: "Cleaner data",
    icon: <DatabaseIcon />,
    description: "CFOs detect duplicate records and stop leakages by",
    emphasis: "mapping every vendor to categories instantly.",
  },
]

export const defaultTestimonials: Testimonial[] = [
  { quote: "Closing the books went from nine days to three, and nobody had to chase a spreadsheet.", name: "Daniel Okafor", company: "Northwind", source: "Northwind Finance", logo: mark(<circle cx="12" cy="12" r="8" />), color: "#e5736a" },
  { quote: "We stopped arguing about whose numbers were right. There is one set now, and it updates itself.", name: "Priya Raman", company: "Lumen", source: "Lumen Labs", logo: mark(<path d="M4 18L12 5l8 13z" />), color: "#7a5af0" },
  { quote: "Approval limits took an afternoon to set up, and our overspend dropped within the first quarter.", name: "Marcus Lindqvist", company: "Arcadia", source: "Arcadia Group", logo: mark(<rect x="5" y="5" width="14" height="14" rx="3" />), color: "#3fb56b" },
  { quote: "Budget tracking was ready out of the box — with instant sync, custom roles, and secure approval chains from day one.", name: "Sophia Williams", company: "Pulse™", source: "Pulse Technology", logo: PulseMark, color: "#d9894a" },
  { quote: "Every vendor now maps to a category on its own. Our audit prep shrank to a single review.", name: "Tomás Herrera", company: "Helix", source: "Helix Health", logo: mark(<path d="M5 12h14M12 5v14" />), color: "#2f9bb5" },
  { quote: "Forecasts that used to take a week now sit on my screen every Monday morning.", name: "Aiko Tanaka", company: "Orbit", source: "Orbit Systems", logo: mark(<circle cx="12" cy="12" r="8" />), color: "#c0507f" },
  { quote: "Our controllers finally trust the data, which means they finally use it.", name: "Rachel Cohen", company: "Vantage", source: "Vantage Capital", logo: mark(<path d="M4 18L12 5l8 13z" />), color: "#5f70ee" },
  { quote: "Duplicate invoices used to slip through every month. Now they are flagged before anyone pays.", name: "Ben Adeyemi", company: "Kite", source: "Kite Logistics", logo: mark(<rect x="5" y="5" width="14" height="14" rx="3" />), color: "#8a6a3f" },
  { quote: "Rolling out to six regions took days, not quarters. The roles and limits just carried over.", name: "Lena Fischer", company: "Meridian", source: "Meridian Retail", logo: mark(<path d="M5 12h14M12 5v14" />), color: "#4a7bd0" },
  { quote: "It reads like it was built by people who have actually run a close. That rarely happens.", name: "Omar Haddad", company: "Sable", source: "Sable Energy", logo: mark(<circle cx="12" cy="12" r="8" />), color: "#6a6e79" },
]