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
        'hud-frame rounded-[var(--radius-md)] border border-paper/10 text-[var(--aegis-text)]',
        'bg-[linear-gradient(160deg,rgba(57,230,122,0.035),transparent_40%),var(--aegis-surface-2)]',
        'shadow-[0_18px_40px_-28px_rgba(0,0,0,0.95)]',
        'transition-all duration-200 hover:border-aegis-accent/30',
        'hover:shadow-[0_18px_40px_-24px_rgba(0,0,0,0.95),0_0_0_1px_rgba(57,230,122,0.08)]',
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
      className={joinClasses('text-base font-bold uppercase tracking-[0.06em] text-[var(--aegis-text)]', className)}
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
