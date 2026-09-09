'use client';

import Link from 'next/link';
import React, { useEffect, useRef, useState } from 'react';

export type DropdownItem = {
  label: string;
  href?: string;
  external?: boolean;
  onSelect?: () => void;
  disabled?: boolean;
};

type DropdownProps = {
  trigger: React.ReactNode;
  items: DropdownItem[];
  align?: 'left' | 'right';
};

function joinClasses(...classes: Array<string | undefined | false>): string {
  return classes.filter(Boolean).join(' ');
}

const itemClasses =
  'flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm text-[var(--aegis-text)] ' +
  'transition-colors hover:bg-paper/[0.06] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent';

export default function Dropdown({ trigger, items, align = 'right' }: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="inline-flex"
      >
        {trigger}
      </button>
      {isOpen ? (
        <div
          role="menu"
          className={joinClasses(
            'absolute z-30 mt-2 min-w-[200px] overflow-hidden rounded-[var(--radius-md)] border border-paper/10',
            'bg-[var(--aegis-surface-2)] py-1 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)]',
            align === 'right' ? 'right-0' : 'left-0'
          )}
        >
          {items.map((item) => {
            const inner = (
              <>
                <span>{item.label}</span>
                {item.external ? (
                  <span aria-hidden="true" className="text-xs text-[var(--aegis-muted)]">
                    ↗
                  </span>
                ) : null}
              </>
            );

            if (item.disabled) {
              return (
                <button key={item.label} type="button" role="menuitem" disabled className={itemClasses}>
                  {inner}
                </button>
              );
            }

            if (item.href && item.external) {
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  role="menuitem"
                  className={itemClasses}
                  onClick={() => setIsOpen(false)}
                >
                  {inner}
                </a>
              );
            }

            if (item.href) {
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  role="menuitem"
                  className={itemClasses}
                  onClick={() => setIsOpen(false)}
                >
                  {inner}
                </Link>
              );
            }

            return (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                className={itemClasses}
                onClick={() => {
                  setIsOpen(false);
                  item.onSelect?.();
                }}
              >
                {inner}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
