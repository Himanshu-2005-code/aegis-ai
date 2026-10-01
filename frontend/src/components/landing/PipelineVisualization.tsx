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
    <div className="hud-frame relative overflow-hidden border border-paper/10 bg-aegis-surface2/70 p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <p className="hud-label">Aegis Analysis Pipeline</p>
        <p className="hud-label text-[var(--aegis-radar)]">{stages.length} checkpoints</p>
      </div>
      <div className="relative">
        <span aria-hidden="true" className="absolute left-0 right-0 top-1/2 hidden h-px -translate-y-1/2 bg-paper/15 md:block" />
        <span
          aria-hidden="true"
          className="animate-ticker absolute top-1/2 hidden h-px w-[200%] bg-[repeating-linear-gradient(90deg,transparent_0_60px,var(--aegis-accent)_60px_90px)] opacity-70 md:block [animation-direction:reverse] [animation-duration:6s]"
        />
        <ol className="stagger relative grid gap-2 md:grid-cols-7">
          {stages.map((stage, index) => (
            <li
              key={stage}
              className="hud-chip group border border-paper/10 bg-[var(--aegis-surface)] px-3 py-2 text-center transition-colors hover:border-aegis-accent/60 hover:bg-aegis-accent/10"
            >
              <span aria-hidden="true" className="block font-mono text-[10px] text-[var(--aegis-accent)]">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="text-xs font-semibold uppercase tracking-[0.04em] text-[var(--aegis-text)]">{stage}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
