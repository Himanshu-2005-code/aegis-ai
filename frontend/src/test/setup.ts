import '@testing-library/jest-dom/vitest';

// jsdom has no IntersectionObserver implementation. Framer Motion's
// useInView (used by components/ui/CountUp, and by Reveal-style scroll
// animations if any are added later) calls it unconditionally on mount,
// which otherwise crashes every test that renders a MetricCard. This stub
// never reports an element as in view, so CountUp just stays at its
// initial value in tests - that's fine, tests assert on structure/labels,
// not on the animated count.
class MockIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin: string = '';
  readonly thresholds: ReadonlyArray<number> = [];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

globalThis.IntersectionObserver = MockIntersectionObserver as unknown as typeof IntersectionObserver;
