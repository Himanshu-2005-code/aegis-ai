import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import CountUp from './CountUp';

// The global IntersectionObserver stub in src/test/setup.ts never reports an
// element as in view (by design, so every other test doesn't have to care
// about it). This component's whole job is "animate once in view", so this
// file installs its own observer that fires immediately - the one place
// that actually needs to exercise that behavior.
class ImmediateIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin: string = '';
  readonly thresholds: ReadonlyArray<number> = [];
  private callback: IntersectionObserverCallback;

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
  }

  observe(target: Element) {
    this.callback(
      [{ isIntersecting: true, target } as IntersectionObserverEntry],
      this,
    );
  }
  unobserve() {}
  disconnect() {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

describe('CountUp', () => {
  const originalIntersectionObserver = globalThis.IntersectionObserver;

  beforeEach(() => {
    globalThis.IntersectionObserver = ImmediateIntersectionObserver as unknown as typeof IntersectionObserver;
  });

  afterEach(() => {
    globalThis.IntersectionObserver = originalIntersectionObserver;
  });

  it('starts at 0', () => {
    // With the default (never-intersecting) global stub, the animation
    // never starts - this is the behavior every other test in the suite
    // relies on when it renders a MetricCard and doesn't care about the
    // animated value.
    globalThis.IntersectionObserver = originalIntersectionObserver;
    render(<CountUp value={250} />);
    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('counts up to the target value once in view', async () => {
    render(<CountUp value={250} duration={0.05} />);

    await waitFor(() => expect(screen.getByText('250')).toBeInTheDocument(), { timeout: 2000 });
  });

  it('formats large numbers with thousands separators', async () => {
    render(<CountUp value={12500} duration={0.05} />);

    await waitFor(() => expect(screen.getByText('12,500')).toBeInTheDocument(), { timeout: 2000 });
  });

  it('restarts the animation when the target value changes', async () => {
    const { rerender } = render(<CountUp value={10} duration={0.05} />);
    await waitFor(() => expect(screen.getByText('10')).toBeInTheDocument(), { timeout: 2000 });

    rerender(<CountUp value={20} duration={0.05} />);
    await waitFor(() => expect(screen.getByText('20')).toBeInTheDocument(), { timeout: 2000 });
  });
});
