"use client"

import * as React from "react"
import { usePathname } from "next/navigation"

import { CollapsibleSidebar } from "@/registry/veyl/collapsible-sidebar"

export default function CollapsibleSidebarDemo() {
  const [open, setOpen] = React.useState(false)
  const pathname = usePathname()
  // Full-screen page (/view/...) fills the viewport. The docs preview keeps a fixed frame.
  const fullscreen = pathname?.startsWith("/view/")

  return (
    <div
      className={
        fullscreen
          ? "flex h-svh w-full overflow-hidden bg-background"
          : "flex h-[720px] w-full overflow-hidden rounded-xl border bg-background"
      }
    >
      <CollapsibleSidebar
        user={{ name: "Sahil", email: "sahil@example.com" }}
        menu={[{ label: "Profile" }, { label: "Preferences" }, { label: "Sign out" }]}
        mobileOpen={open}
        onMobileOpenChange={setOpen}
        storageKey={null}
      />
      <main className="flex-1 p-6">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-md border px-3 py-1.5 text-sm md:hidden"
        >
          Menu
        </button>
        <p className="mt-4 text-sm text-muted-foreground">
          Press ⌘B / Ctrl+B to collapse. Click anywhere once to enable sounds.
        </p>
      </main>
    </div>
  )
}