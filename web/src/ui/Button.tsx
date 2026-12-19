import type { ButtonHTMLAttributes, ReactNode } from 'react'

type ButtonVariant = 'default' | 'primary' | 'ghost' | 'success'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  children: ReactNode
}

export function Button({ variant = 'default', className, children, type = 'button', ...props }: ButtonProps) {
  const variantClass =
    variant === 'primary'
      ? 'ui-btn-primary'
      : variant === 'ghost'
        ? 'ui-btn-ghost'
        : variant === 'success'
          ? 'ui-btn-success'
          : ''
  return (
    <button type={type} className={['ui-btn', variantClass, className].filter(Boolean).join(' ')} {...props}>
      {children}
    </button>
  )
}
