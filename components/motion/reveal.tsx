'use client'

import type { CSSProperties, ElementType, ReactNode } from 'react'
import { useReveal } from '@/lib/motion'

export function Reveal({
  as: Tag = 'div',
  delay = 0,
  className,
  children,
  ...rest
}: {
  as?: ElementType
  delay?: number
  className?: string
  children: ReactNode
  id?: string
  'aria-labelledby'?: string
}) {
  const ref = useReveal<HTMLElement>()
  return (
    <Tag ref={ref} className={className} style={{ '--delay': `${delay}ms` } as CSSProperties} {...rest}>
      {children}
    </Tag>
  )
}
