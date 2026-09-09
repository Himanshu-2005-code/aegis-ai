import React from 'react';

/**
 * A fine structural grid fading toward the fold, standing in for the
 * blurred cyan/violet glow-blob background common to generic AI-product
 * landing pages. No blur, no drift animation, one accent color used once.
 */
export default function AmbientBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="aegis-grid absolute inset-0 opacity-60" />
      <div className="absolute left-1/2 top-0 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-[var(--aegis-accent)]/40 to-transparent" />
    </div>
  );
}
