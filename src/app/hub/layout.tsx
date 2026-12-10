export const dynamic = 'force-dynamic'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { OpsHeader, OpsNav } from '@/components/ops-shell'
import { ADMIN_COOKIE, verifyAdminSessionToken } from '@/lib/admin-session'
import { createAdminClient } from '@/lib/supabase/server'

// Same signed-session gate as /admin (and src/proxy.ts runs before render) — the Hub is an internal tool. Server Actions in
// ./actions.ts re-check the cookie themselves (the layout gate alone doesn't
// protect them once an action ID is known).
export default async function HubLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  if (!(await verifyAdminSessionToken(cookieStore.get(ADMIN_COOKIE)?.value))) redirect('/admin/login')

  // Open help requests from artists' playbooks, shown next to the Playbook link.
  const { count: openHelp } = await createAdminClient()
    .from('playbook_help')
    .select('id', { count: 'exact', head: true })
    .eq('resolved', false)

  const links = [
    { href: '/hub', label: 'Library' },
    { href: '/hub/league', label: 'WaveWarZ Archives' },
    { href: '/hub/artists', label: 'Artists' },
    { href: '/hub/playbook', label: openHelp ? `Playbook (${openHelp} help)` : 'Playbook' },
    { href: '/hub/events', label: 'Events' },
    { href: '/hub/storylines', label: 'Storylines' },
    { href: '/hub/sponsors', label: 'Sponsor Inventory' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <OpsHeader
          kicker="WaveWarZ"
          lead="League"
          accent="Hub"
          desc="Identity · History · Story · Content · Sponsorship, with the whole family: WavID, WaveZStation, The ZAO and ZAO Festivals."
        />
        <OpsNav links={links} />
      </div>
      {children}
    </div>
  )
}
