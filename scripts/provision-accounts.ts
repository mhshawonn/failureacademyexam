import { accountEmail } from '../lib/auth/supabase-auth'
import { SECTION_IDS, SECTIONS, type SectionId } from '../lib/auth/sections'
import { flag, getServiceClient } from './lib/bank'

/**
 * Creates (or repairs) the four shared section accounts in Supabase Auth.
 *
 *   npm run provision:accounts                     create missing accounts, fix their section
 *   npm run provision:accounts -- --dry-run        show what would change
 *   npm run provision:accounts -- --reset-passwords also set existing accounts' passwords
 *                                                   from the *_INITIAL_PASSWORD variables
 *
 * Passwords come only from these environment variables (.env.local or the shell):
 *   BUP_INITIAL_PASSWORD, VARSITY_INITIAL_PASSWORD, SSC_INITIAL_PASSWORD, HSC_INITIAL_PASSWORD
 * They are sent to Supabase Auth (which stores only a hash) and are never printed.
 * The section is written to app_metadata, which users cannot modify.
 */
const DRY_RUN = flag('dry-run')
const RESET = flag('reset-passwords')
const PASSWORD_ENV: Record<SectionId, string> = {
  bup: 'BUP_INITIAL_PASSWORD',
  varsity: 'VARSITY_INITIAL_PASSWORD',
  ssc: 'SSC_INITIAL_PASSWORD',
  hsc: 'HSC_INITIAL_PASSWORD',
}

async function main() {
  const supabase = getServiceClient() // also loads .env.local / .env
  console.log(`Section account provisioning${DRY_RUN ? ' (DRY RUN)' : ''}\n`)

  const byEmail = new Map<string, { id: string; app_metadata: Record<string, unknown> }>()
  for (let page = 1; ; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 })
    if (error) throw new Error(`Could not list users: ${error.message}`)
    data.users.forEach((u) => u.email && byEmail.set(u.email.toLowerCase(), { id: u.id, app_metadata: u.app_metadata ?? {} }))
    if (data.users.length < 1000) break
  }

  let failures = 0
  for (const section of SECTION_IDS) {
    const { username } = SECTIONS[section]
    const email = accountEmail(section)
    const password = process.env[PASSWORD_ENV[section]]
    const existing = byEmail.get(email.toLowerCase())
    const label = `${username.padEnd(8)}`

    if (password !== undefined && password.length < 10) {
      console.log(`${label} FAILED   ${PASSWORD_ENV[section]} must be at least 10 characters`)
      failures++
      continue
    }

    if (!existing) {
      if (!password) {
        console.log(`${label} SKIPPED  not created: set ${PASSWORD_ENV[section]} first`)
        failures++
        continue
      }
      if (DRY_RUN) {
        console.log(`${label} would CREATE`)
        continue
      }
      const { error } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { section, account_type: 'section' },
        user_metadata: { username },
      })
      if (error) {
        console.log(`${label} FAILED   ${error.message}`)
        failures++
      } else console.log(`${label} CREATED`)
      continue
    }

    const changes: Parameters<typeof supabase.auth.admin.updateUserById>[1] = {}
    const notes: string[] = []
    if (existing.app_metadata.section !== section || existing.app_metadata.account_type !== 'section') {
      changes.app_metadata = { ...existing.app_metadata, section, account_type: 'section' }
      notes.push('section fixed')
    }
    if (RESET) {
      if (!password) {
        console.log(`${label} FAILED   --reset-passwords needs ${PASSWORD_ENV[section]}`)
        failures++
        continue
      }
      changes.password = password
      notes.push('password reset')
    }
    if (!notes.length) {
      console.log(`${label} OK       already provisioned`)
      continue
    }
    if (DRY_RUN) {
      console.log(`${label} would UPDATE (${notes.join(', ')})`)
      continue
    }
    const { error } = await supabase.auth.admin.updateUserById(existing.id, changes)
    if (error) {
      console.log(`${label} FAILED   ${error.message}`)
      failures++
    } else console.log(`${label} UPDATED  ${notes.join(', ')}`)
  }

  process.exit(failures ? 1 : 0)
}

main().catch((e) => {
  console.error(`\nProvisioning aborted: ${(e as Error).message}`)
  process.exit(1)
})
