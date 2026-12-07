import katex from 'katex'
import 'katex/contrib/mhchem'
import { cn } from '@/lib/utils'

type Segment = { type: 'text'; value: string } | { type: 'math'; value: string; display: boolean }

/** Splits text into plain and $...$ / $$...$$ math segments. `\$` is a literal dollar sign. */
function parse(input: string): Segment[] {
  const out: Segment[] = []
  let text = ''
  let i = 0
  while (i < input.length) {
    if (input[i] === '\\' && input[i + 1] === '$') {
      text += '$'
      i += 2
      continue
    }
    if (input[i] === '$') {
      const display = input[i + 1] === '$'
      const delim = display ? '$$' : '$'
      const start = i + delim.length
      let end = start
      while (end < input.length) {
        if (input[end] === '\\') {
          end += 2
          continue
        }
        if (input.startsWith(delim, end)) break
        end++
      }
      if (end < input.length && end > start) {
        if (text) out.push({ type: 'text', value: text })
        text = ''
        out.push({ type: 'math', value: input.slice(start, end), display })
        i = end + delim.length
        continue
      }
    }
    text += input[i]
    i++
  }
  if (text) out.push({ type: 'text', value: text })
  return out
}

export function MathText({ text, className }: { text: string; className?: string }) {
  return (
    <span className={cn('whitespace-pre-line', className)}>
      {parse(text).map((seg, i) => {
        if (seg.type === 'text') return <span key={i}>{seg.value}</span>
        const html = katex.renderToString(seg.value, { displayMode: seg.display, throwOnError: false, trust: false, strict: 'ignore' })
        return seg.display ? (
          <span key={i} className="block" dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <span key={i} dangerouslySetInnerHTML={{ __html: html }} />
        )
      })}
    </span>
  )
}

/** Bengali first, English below when both exist. */
export function BilingualText({ bn, en, className, secondaryClassName }: { bn?: string | null; en?: string | null; className?: string; secondaryClassName?: string }) {
  if (bn && en) {
    return (
      <span className="flex flex-col gap-1">
        <MathText text={bn} className={className} />
        <MathText text={en} className={cn('text-muted-foreground', secondaryClassName)} />
      </span>
    )
  }
  return <MathText text={bn || en || ''} className={className} />
}
