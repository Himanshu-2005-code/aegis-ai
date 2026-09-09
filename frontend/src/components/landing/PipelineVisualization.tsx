import React from 'react';

// Kept identical to PIPELINE_STAGES in components/3d/PipelineScene.tsx (the
// WebGL version of this same diagram) so the two views never say different
// things about what Aegis actually does.
const stages = [
  'GitHub Repository',
  'Pull Request',
  'Changed Files / Diff',
  'Rule Engine + AI Review',
  'Findings',
  'Developer Review',
  'GitHub Comment',
];

export default function PipelineVisualization() {
  return (
    <div className="rounded-[var(--radius-lg)] border border-paper/10 bg-[var(--aegis-surface-2)]/70 p-4 sm:p-5">
      <p className="mb-3 text-xs uppercase tracking-[0.1em] text-[var(--aegis-muted)]">Aegis Analysis Pipeline</p>
      <div className="grid gap-2 md:grid-cols-7">
        {stages.map((stage, index) => (
          <div key={stage} className="relative">
            <div className="rounded-[var(--radius-sm)] border border-paper/10 bg-paper/[0.03] px-3 py-2 text-center text-xs text-[var(--aegis-text)]">
              {stage}
            </div>
            {index < stages.length - 1 ? (
              <div className="hidden md:block">
                <span className="absolute -right-2 top-1/2 h-px w-4 -translate-y-1/2 bg-paper/25" />
                <span className="absolute right-0 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-[var(--aegis-accent)]" />
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
