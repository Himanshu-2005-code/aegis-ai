import React from 'react';

type SectionHeaderProps = {
  title: string;
  description?: string;
  action?: React.ReactNode;
};

export default function SectionHeader({ title, description, action }: SectionHeaderProps) {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div className="border-l-2 border-[var(--aegis-accent)] pl-3">
        <h2 className="hud-title text-3xl">{title}</h2>
        {description ? <p className="mt-1 text-sm text-[var(--aegis-muted)]">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
