import Link from 'next/link'

export function BrandMark() {
  return (
    <Link href="/" className="flex items-center gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="" width={40} height={40} className="size-10 shrink-0 rounded-full ring-1 ring-white/10" />
      <span className="flex flex-col leading-tight">
        <span className="whitespace-nowrap text-xs font-semibold uppercase tracking-[0.2em] text-gold">Failure Academy</span>
        <span className="text-sm font-bold text-foreground">Exam Arena</span>
      </span>
    </Link>
  )
}

export function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 md:px-6">
        <BrandMark />
        <p className="hidden text-sm text-muted-foreground sm:block">Practice like it is the real hall.</p>
      </div>
    </header>
  )
}
