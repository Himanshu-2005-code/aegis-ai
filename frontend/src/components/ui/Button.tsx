import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'icon';
type ButtonSize = 'sm' | 'md' | 'lg';

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const baseClasses =
  'btn-sheen inline-flex items-center justify-center font-semibold uppercase tracking-[0.08em] rounded-[var(--radius-sm)] ' +
  'transition-all duration-150 ease-out select-none active:translate-y-px ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--aegis-surface)]';

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-b from-[#ffd24a] to-[var(--aegis-accent)] text-[#120d02] ' +
    'shadow-[inset_0_-2px_0_rgba(0,0,0,0.25),0_0_0_1px_rgba(255,184,28,0.4)] ' +
    'hover:from-[var(--aegis-accent)] hover:to-[var(--aegis-accent-2)] hover:shadow-[var(--aegis-glow)] ' +
    'active:brightness-95 focus-visible:ring-[var(--aegis-accent)]',
  secondary:
    'bg-[var(--aegis-surface-2)] text-[var(--aegis-text)] border border-paper/15 ' +
    'hover:border-aegis-accent/60 hover:text-[var(--aegis-accent)] ' +
    'hover:bg-aegis-accent/[0.06] active:bg-paper/[0.08] focus-visible:ring-[var(--aegis-accent-2)]',
  ghost:
    'bg-transparent text-[var(--aegis-text)] border border-transparent hover:bg-paper/[0.06] hover:text-[var(--aegis-accent)] ' +
    'active:bg-paper/[0.08] focus-visible:ring-[var(--aegis-accent)]',
  icon:
    'bg-[var(--aegis-surface-2)] text-[var(--aegis-text)] border border-paper/10 hover:border-aegis-accent/60 ' +
    'hover:bg-paper/[0.06] active:bg-paper/[0.08] focus-visible:ring-[var(--aegis-accent)]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-5 text-base',
};

const iconSizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 w-8 text-sm p-0',
  md: 'h-10 w-10 text-sm p-0',
  lg: 'h-12 w-12 text-base p-0',
};

function joinClasses(...classes: Array<string | undefined | false>): string {
  return classes.filter(Boolean).join(' ');
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', className, disabled, type = 'button', ...props },
  ref
) {
  const sizing = variant === 'icon' ? iconSizeClasses[size] : sizeClasses[size];
  const disabledClasses = disabled
    ? 'opacity-50 cursor-not-allowed pointer-events-none shadow-none'
    : '';

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      className={joinClasses(baseClasses, variantClasses[variant], sizing, disabledClasses, className)}
      {...props}
    />
  );
});

export default Button;
