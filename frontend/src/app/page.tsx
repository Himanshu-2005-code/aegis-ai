import Link from 'next/link';

import AmbientBackground from '../components/landing/AmbientBackground';
import AnalysisPipelineVisual from '../components/landing/AnalysisPipelineVisual';
import ProductPreview from '../components/landing/ProductPreview';
import Button from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';

const tickerItems = [
  'Rule engine armed',
  'Diff-grounded AI findings',
  'Inline GitHub comments',
  'No auto-approve, no auto-block',
  'Debug statements flagged',
  'TODO / FIXME tracked',
  'Oversized diffs called out',
  'Missing tests detected',
];

const features = [
  {
    title: 'A deterministic rule engine, always on',
    body: 'Flags debug statements, TODO/FIXME comments, oversized diffs, and missing tests. No API key required.',
  },
  {
    title: 'AI findings are grounded, not trusted blindly',
    body: "Every LLM-reported file, line, and confidence score is checked against the real diff before it's persisted.",
  },
  {
    title: 'One real GitHub review per run',
    body: 'Inline comments land on the exact file and line, posted as a neutral comment - never an auto-approve or block.',
  },
];

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      <AmbientBackground />
      <section className="relative mx-auto max-w-7xl px-6 pb-28 pt-14 sm:px-8 sm:pt-20 lg:px-10">
        <header className="hud-frame animate-rise mb-16 flex items-center justify-between border border-paper/10 bg-aegis-surface/70 px-4 py-3 backdrop-blur">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="relative inline-flex h-3 w-3">
              <span className="animate-radar-ping absolute inset-0 rounded-full bg-[var(--aegis-accent)]" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-[var(--aegis-accent)]" />
            </span>
            <span className="hud-title text-3xl transition-colors group-hover:text-[var(--aegis-accent)]">Aegis</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/import">
              <Button variant="ghost" size="sm">Import Repository</Button>
            </Link>
            <Link href="/dashboard">
              <Button size="sm">Open Workspace</Button>
            </Link>
          </div>
        </header>

        <div className="grid items-start gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="stagger space-y-8">
            <p className="hud-chip inline-flex items-center gap-2 border border-aegis-accent/40 bg-aegis-accent/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--aegis-accent)]">
              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--aegis-accent)] motion-reduce:animate-none" />
              Deterministic rules + grounded AI review
            </p>
            <h1 className="hud-title text-6xl sm:text-7xl lg:text-[6.5rem]">
              Findings checked against{' '}
              <span className="text-gradient-loot animate-flicker">the real diff</span>
              <span className="block text-[0.55em] text-paper/70">- never guessed by a model.</span>
            </h1>
            <p className="max-w-2xl text-base text-[var(--aegis-muted)] sm:text-lg">
              Aegis runs a deterministic rule engine on every pull request, plus an optional LLM reviewer whose
              findings are validated against the actual diff before they're ever shown to you. Every review posts as
              one neutral GitHub comment - it never auto-approves or blocks a PR.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/dashboard">
                <Button size="lg" className="animate-glow-pulse">
                  Open Workspace
                  <span aria-hidden="true" className="ml-2">&#9654;</span>
                </Button>
              </Link>
              <Link href="/repositories">
                <Button variant="secondary" size="lg">Browse Repositories</Button>
              </Link>
            </div>
            <AnalysisPipelineVisual />
          </div>
          <div className="stagger space-y-6">
            <ProductPreview />
            <Card>
              <CardHeader>
                <CardTitle>Platform Preview</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 pb-5 sm:grid-cols-3">
                {features.map((feature, index) => (
                  <article
                    key={feature.title}
                    className="group relative overflow-hidden border border-paper/10 bg-paper/[0.02] p-3 transition-all duration-200 hover:-translate-y-1 hover:border-aegis-accent/50 hover:bg-aegis-accent/[0.06]"
                  >
                    <span aria-hidden="true" className="absolute right-2 top-1 font-display text-4xl leading-none text-paper/[0.07] transition-colors group-hover:text-aegis-accent/30">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className="relative text-sm font-bold uppercase tracking-[0.04em]">{feature.title}</h3>
                    <p className="relative mt-1 text-xs text-[var(--aegis-muted)]">{feature.body}</p>
                  </article>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <div className="relative border-y border-aegis-accent/30 bg-aegis-accent/[0.06] py-3" aria-hidden="true">
        <div className="hud-hazard absolute inset-x-0 top-0 h-1 opacity-60" />
        <div className="overflow-hidden">
          <div className="animate-ticker flex w-max gap-10 whitespace-nowrap">
            {[...tickerItems, ...tickerItems].map((item, index) => (
              <span key={`${item}-${index}`} className="hud-title inline-flex items-center gap-3 text-2xl text-paper/80">
                <span className="text-[var(--aegis-accent)]">&#9670;</span>
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
