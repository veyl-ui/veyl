import * as React from "react"

export interface SidebarChild {
  key: string
  label: string
  href?: string
}

export interface SidebarItem {
  key: string
  label: string
  icon?: React.ReactNode
  /** A number or short text shown on the right. In the collapsed rail it becomes a dot. */
  badge?: number | string
  href?: string
  /** Sub-items. An item with children opens and closes instead of navigating. */
  children?: SidebarChild[]
}

export interface SidebarGroup {
  label?: string
  items: SidebarItem[]
}

type IconProps = { className?: string }

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const

/* Two-tone icons: an outline plus a soft tinted fill. Any 20px icon can replace them. */
export const HomeIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path className="cs-d" d="M5 9.5V20h14V9.5L12 4z" />
    <path d="M3 11l9-7.5 9 7.5" />
    <path d="M5 9.5V20h5v-5h4v5h5V9.5" />
  </svg>
)
export const InboxIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path className="cs-d" d="M3 13h5.5a2.5 2.5 0 0 0 7 0H21v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <path d="M3 13l2.5-7.5A2 2 0 0 1 7.4 4h9.2a2 2 0 0 1 1.9 1.5L21 13" />
    <path d="M3 13v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5h-5.5a2.5 2.5 0 0 1-5 0z" />
  </svg>
)
export const FolderIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path className="cs-d" d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
  </svg>
)
export const ChartIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path className="cs-d" d="M4 20l4-5 3.5-4.5 3 2.5L19 7v13z" />
    <path d="M4 20V4" />
    <path d="M4 20h16" />
    <path d="M8 15l3.5-4.5 3 2.5L19 7" />
  </svg>
)
export const UsersIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <circle className="cs-d" cx="9" cy="8" r="3.2" />
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 19.5c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
    <path d="M16 5.2a3 3 0 0 1 0 5.6" />
    <path d="M18 14.4c1.8.7 3 2.3 3 5.1" />
  </svg>
)
export const CardIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <rect className="cs-d" x="3" y="5.5" width="18" height="13" rx="2.5" />
    <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
    <path d="M3 10h18" />
    <path d="M7 15h3" />
  </svg>
)
export const CogIcon = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <circle className="cs-d" cx="12" cy="12" r="3.6" />
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" />
  </svg>
)

export const HaloLogo = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      d="M21.36 11h-2.323c-.935 0-1.402 0-1.796.034-4.381.38-7.855 3.83-8.238 8.182-.034.386-.035.843-.035 1.749M21.36 11c-.15-.519-.458-1.067-1.005-2.045l-1.49-2.663c-.67-1.198-1.004-1.797-1.481-2.233c-.422-.387-.922-.68-1.466-.857C15.302 3 14.612 3 13.232 3h-2.486c-1.38 0-2.07 0-2.685.202c-.544.177-1.044.47-1.466.857c-.477.436-.812 1.035-1.482 2.233l-1.454 2.6c-.635 1.134-.952 1.702-1.076 2.302-.11.532-.11 1.08 0 1.612.124.6.441 1.168 1.076 2.302l1.454 2.6c.67 1.198 1.005 1.797 1.482 2.234.422.385.921.677 1.466.856c.294.092.599.148.907.167M21.36 11q.032.107.054.213c.111.522.116 1.06.014 1.585-.115.591-.417 1.153-1.02 2.276L19.91 16l-1.03 1.784c-.676 1.171-1.014 1.757-1.489 2.183-.42.377-.915.662-1.453.836C15.33 21 14.65 21 13.29 21h-2.544c-.773 0-1.33 0-1.778-.035m0-10.965c-.266.001-.522-.104-.711-.291-.189-.188-.295-.443-.296-.709c0-.552.451-1 1.007-1s1.007.448 1.007 1-.45 1-1.007 1Z"
    />
  </svg>
)

export const defaultGroups: SidebarGroup[] = [
  {
    label: "Platform",
    items: [
      { key: "dashboard", label: "Dashboard", icon: <HomeIcon /> },
      { key: "inbox", label: "Inbox", icon: <InboxIcon />, badge: 12 },
      {
        key: "projects",
        label: "Projects",
        icon: <FolderIcon />,
        children: [
          { key: "projects-all", label: "All projects" },
          { key: "projects-starred", label: "Starred" },
          { key: "projects-archived", label: "Archived" },
        ],
      },
      { key: "analytics", label: "Analytics", icon: <ChartIcon /> },
    ],
  },
  {
    label: "Workspace",
    items: [
      { key: "team", label: "Team", icon: <UsersIcon /> },
      { key: "billing", label: "Billing", icon: <CardIcon /> },
      {
        key: "settings",
        label: "Settings",
        icon: <CogIcon />,
        children: [
          { key: "settings-general", label: "General" },
          { key: "settings-security", label: "Security" },
          { key: "settings-integrations", label: "Integrations" },
        ],
      },
    ],
  },
]