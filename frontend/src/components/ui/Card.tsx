import React from 'react';

type DivProps = React.HTMLAttributes<HTMLDivElement>;
type HeadingProps = React.HTMLAttributes<HTMLHeadingElement>;
type ParagraphProps = React.HTMLAttributes<HTMLParagraphElement>;

function joinClasses(...classes: Array<string | undefined | false>): string {
  return classes.filter(Boolean).join(' ');
}

export const Card = React.forwardRef<HTMLDivElement, DivProps>(function Card(
  { className, ...props },
  ref
) {
  return (
    <article
      ref={ref}
      className={joinClasses(
        'rounded-[var(--radius-md)] border border-white/10 bg-[var(--aegis-surface-2)] text-[var(--aegis-text)]',
        'shadow-[0_14px_40px_-28px_rgba(0,0,0,0.95)]',
        'transition-colors duration-150 hover:border-white/20',
        className
      )}
      {...props}
    />
  );
});

export const CardHeader = React.forwardRef<HTMLDivElement, DivProps>(function CardHeader(
  { className, ...props },
  ref
) {
  return (
    <header
      ref={ref}
      className={joinClasses('px-5 pt-5 pb-3', className)}
      {...props}
    />
  );
});

export const CardTitle = React.forwardRef<HTMLHeadingElement, HeadingProps>(function CardTitle(
  { className, ...props },
  ref
) {
  return (
    <h3
      ref={ref}
      className={joinClasses('text-base font-semibold tracking-[-0.01em] text-[var(--aegis-text)]', className)}
      {...props}
    />
  );
});

export const CardDescription = React.forwardRef<HTMLParagraphElement, ParagraphProps>(
  function CardDescription({ className, ...props }, ref) {
    return (
      <p
        ref={ref}
        className={joinClasses('mt-1 text-sm leading-6 text-[var(--aegis-muted)]', className)}
        {...props}
      />
    );
  }
);

export const CardContent = React.forwardRef<HTMLDivElement, DivProps>(function CardContent(
  { className, ...props },
  ref
) {
  return (
    <div
      ref={ref}
      className={joinClasses('px-5 py-3', className)}
      {...props}
    />
  );
});

export const CardFooter = React.forwardRef<HTMLDivElement, DivProps>(function CardFooter(
  { className, ...props },
  ref
) {
  return (
    <footer
      ref={ref}
      className={joinClasses('px-5 pt-3 pb-5', className)}
      {...props}
    />
  );
});

export default Card;
