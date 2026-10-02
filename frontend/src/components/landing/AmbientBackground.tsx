import React from 'react';

/**
 * A tactical-map backdrop: a fading grid, a slow radar sweep anchored off
 * the top-right corner, a scanning beam dropping down the page, and a CRT
 * scanline wash. Every moving part is CSS-only and is switched off under
 * `prefers-reduced-motion`.
 */
export default function AmbientBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="aegis-grid absolute inset-0 opacity-70" />

      <div className="absolute -right-48 -top-48 h-[640px] w-[640px] rounded-full border border-aegis-accent/15">
        <div className="absolute inset-[18%] rounded-full border border-aegis-accent/10" />
        <div className="absolute inset-[36%] rounded-full border border-aegis-accent/10" />
        <div className="animate-radar absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,rgba(57,230,122,0.22),transparent_22%)] [animation-duration:9s]" />
      </div>

      <div className="absolute left-[12%] top-[62%] h-3 w-3">
        <span className="animate-radar-ping absolute inset-0 rounded-full bg-[var(--aegis-accent-2)]" />
        <span className="absolute inset-[3px] rounded-full bg-[var(--aegis-accent-2)]" />
      </div>
      <div className="absolute right-[22%] top-[38%] h-3 w-3">
        <span className="animate-radar-ping absolute inset-0 rounded-full bg-[var(--aegis-radar)] [animation-delay:900ms]" />
        <span className="absolute inset-[3px] rounded-full bg-[var(--aegis-radar)]" />
      </div>

      <div className="animate-scan-drop absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-transparent via-aegis-accent/[0.06] to-transparent" />
      <div className="hud-scanlines absolute inset-0 opacity-40" />
      <div className="absolute left-1/2 top-0 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-aegis-accent/60 to-transparent" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.7)_100%)]" />
    </div>
  );
}
