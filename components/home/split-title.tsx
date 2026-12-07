import type { CSSProperties } from 'react'

/**
 * Headline whose characters rise in sequence on first paint (pure CSS).
 * Screen readers get the plain text; the per-character spans are hidden.
 */
export function SplitTitle({ lines, className }: { lines: { text: string; className?: string }[]; className?: string }) {
  let i = 0
  return (
    <h1 className={className} aria-label={lines.map((l) => l.text).join(' ')}>
      {lines.map((line, li) => (
        <span key={li} aria-hidden="true" className={`fa-split block ${line.className ?? ''}`}>
          {line.text.split(' ').map((word, wi, words) => (
            <span key={wi} className="inline-block whitespace-nowrap">
              {[...word].map((ch, ci) => (
                <span key={ci} className="ch" style={{ '--i': i++ } as CSSProperties}>
                  {ch}
                </span>
              ))}
              {wi < words.length - 1 && <span className="ch">&nbsp;</span>}
            </span>
          ))}
        </span>
      ))}
    </h1>
  )
}
