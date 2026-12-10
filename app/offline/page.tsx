import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Offline | Exam Arena', robots: { index: false } }

/**
 * Served by the service worker when a page cannot be reached. Contains no
 * personal or exam data, needs no JavaScript, and is styled inline so it still
 * looks right if no stylesheet is cached.
 */
export default function OfflinePage() {
  return (
    <main
      style={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        padding: '24px',
        background: 'radial-gradient(60% 50% at 50% 35%, rgba(198,0,36,0.18), transparent 70%), #090909',
        color: '#f5f5f5',
        fontFamily: 'var(--font-manrope), ui-sans-serif, system-ui, sans-serif',
        textAlign: 'center',
      }}
    >
      <div style={{ maxWidth: 420, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- precached by the service worker */}
        <img src="/logo.png" alt="" width={72} height={72} style={{ borderRadius: 999, boxShadow: '0 0 0 1px rgba(255,255,255,0.1)' }} />
        <p style={{ margin: 0, fontSize: 11, fontWeight: 600, letterSpacing: '0.32em', textTransform: 'uppercase', color: '#999' }}>Failure Academy · Exam Arena</p>
        <h1 style={{ margin: 0, fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em' }}>You&rsquo;re offline.</h1>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: '#999' }}>
          Exams, logins and results need an Internet connection, so nothing is shown here until you are back online. Reconnect and try again.
        </p>
        <a
          href="/"
          style={{
            marginTop: 6,
            display: 'inline-flex',
            alignItems: 'center',
            height: 44,
            padding: '0 22px',
            borderRadius: 12,
            background: '#C60024',
            color: '#fff',
            fontWeight: 600,
            textDecoration: 'none',
          }}
        >
          Try again
        </a>
      </div>
    </main>
  )
}
