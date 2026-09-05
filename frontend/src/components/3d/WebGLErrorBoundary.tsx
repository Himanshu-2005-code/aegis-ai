'use client';

import React from 'react';

type WebGLErrorBoundaryProps = {
  fallback: React.ReactNode;
  children: React.ReactNode;
};

type WebGLErrorBoundaryState = {
  hasError: boolean;
};

/**
 * Catches render/runtime errors from a Three.js/React Three Fiber subtree
 * (e.g. a WebGL context failing to initialize) and swaps to a plain,
 * non-3D fallback instead of taking down the page.
 */
export class WebGLErrorBoundary extends React.Component<WebGLErrorBoundaryProps, WebGLErrorBoundaryState> {
  state: WebGLErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): WebGLErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    // eslint-disable-next-line no-console
    console.error('3D scene failed to render; falling back to the static view.', error);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}
