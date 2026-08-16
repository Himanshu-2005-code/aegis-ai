import React from 'react';

export default function AmbientBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="aegis-grid absolute inset-0 opacity-35" />
      <div className="absolute -left-40 top-10 h-80 w-80 rounded-full bg-cyan-500/15 blur-3xl" />
      <div className="absolute right-0 top-1/3 h-72 w-72 rounded-full bg-violet-500/15 blur-3xl" />
      <div className="aegis-particles absolute inset-0" />
    </div>
  );
}
