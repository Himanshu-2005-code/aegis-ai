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
        'inline-flex items-center gap-1 rounded-[var(--radius-md)] border border-white/10 bg-[var(--aegis-surface-2)]/80 p-1',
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
              'rounded-[var(--radius-sm)] px-3 py-1.5 text-sm transition-colors',
              isActive
                ? 'bg-white/[0.12] text-white'
                : 'text-[var(--aegis-muted)] hover:bg-white/[0.06] hover:text-[var(--aegis-text)]'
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
