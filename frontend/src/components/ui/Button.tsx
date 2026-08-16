import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'icon';
type ButtonSize = 'sm' | 'md' | 'lg';

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const baseClasses =
  'inline-flex items-center justify-center font-medium rounded-md transition-all duration-150 ease-out select-none ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--aegis-surface)]';

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--aegis-accent)] text-black shadow-[0_0_0_0_transparent] hover:brightness-110 ' +
    'hover:shadow-[0_0_24px_-8px_var(--aegis-glow)] active:brightness-95 focus-visible:ring-[var(--aegis-accent)]',
  secondary:
    'bg-[var(--aegis-surface-2)] text-[var(--aegis-text)] border border-white/10 hover:border-white/20 ' +
    'hover:bg-white/[0.06] active:bg-white/[0.08] focus-visible:ring-[var(--aegis-accent-2)]',
  ghost:
    'bg-transparent text-[var(--aegis-text)] border border-transparent hover:bg-white/[0.06] ' +
    'active:bg-white/[0.08] focus-visible:ring-[var(--aegis-accent)]',
  icon:
    'bg-[var(--aegis-surface-2)] text-[var(--aegis-text)] border border-white/10 hover:border-white/20 ' +
    'hover:bg-white/[0.06] active:bg-white/[0.08] focus-visible:ring-[var(--aegis-accent)]',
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
