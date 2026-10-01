'use client';

import React, { useEffect, useState } from 'react';

import PipelineScene from '../3d/PipelineScene';
import { WebGLErrorBoundary } from '../3d/WebGLErrorBoundary';
import PipelineVisualization from './PipelineVisualization';

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
  } catch {
    return false;
  }
}

// Below Tailwind's `md` breakpoint the 3D row of seven nodes is too narrow
// for its labels, which overlap; the CSS diagram stacks vertically instead.
const WIDE_VIEWPORT_QUERY = '(min-width: 768px)';

/**
 * Renders the 3D pipeline scene where it's actually supported, and the
 * original CSS diagram everywhere else: during server-side rendering (no
 * `window`/WebGL there), on narrow viewports, on a browser that can't
 * create a WebGL context, and as a safety net if the 3D scene throws at
 * runtime. The CSS version
 * is never removed - it's this component's real fallback, not dead code.
 */
export default function AnalysisPipelineVisual() {
  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    const hasWebGL = supportsWebGL();
    const wideViewport = window.matchMedia(WIDE_VIEWPORT_QUERY);
    const update = () => setWebglReady(hasWebGL && wideViewport.matches);

    update();
    wideViewport.addEventListener('change', update);
    return () => wideViewport.removeEventListener('change', update);
  }, []);

  if (!webglReady) {
    return <PipelineVisualization />;
  }

  return (
    <WebGLErrorBoundary fallback={<PipelineVisualization />}>
      <PipelineScene />
    </WebGLErrorBoundary>
  );
}
