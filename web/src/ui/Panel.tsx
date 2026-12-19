import type { ReactNode } from 'react'

type PanelProps = {
  children: ReactNode
  className?: string
  label?: string
}

export function Panel({ children, className, label }: PanelProps) {
  return (
    <section className={['ui-panel', className].filter(Boolean).join(' ')} aria-label={label}>
      {children}
    </section>
  )
}
