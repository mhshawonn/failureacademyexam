'use client'

import { LogOut } from 'lucide-react'
import { logout } from '@/app/actions/auth'
import { purgeServiceWorkerCache } from '@/components/pwa/sw-register'

/** Logout (server action) that also drops the service worker's runtime cache on this device. */
export function LogoutButton() {
  return (
    <form action={logout} onSubmit={purgeServiceWorkerCache}>
      <button
        type="submit"
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <LogOut className="size-4" aria-hidden="true" />
        Log out
      </button>
    </form>
  )
}
