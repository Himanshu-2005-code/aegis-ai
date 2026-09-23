"use client";

import React from 'react';
import { cn } from '../../lib/utils';

export type TabItem = {
  id: string;
  label: string;
};

type TabsProps = {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
};

export default function Tabs({ items, value, onChange, className }: TabsProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1 border border-paper/10 bg-aegis-surface2/80 p-1',
        className
      )}
      role="tablist"
      aria-label="Section tabs"
    >
      {items.map((item) => {
        const isActive = item.id === value;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            className={cn(
              'relative px-3 py-1.5 text-sm font-semibold uppercase tracking-[0.08em] transition-all duration-150',
              isActive
                ? 'bg-aegis-accent text-[#120d02] shadow-[var(--aegis-glow)]'
                : 'text-[var(--aegis-muted)] hover:bg-paper/[0.06] hover:text-aegis-accent'
            )}
            onClick={() => onChange(item.id)}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
