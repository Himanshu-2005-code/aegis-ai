import Link from 'next/link';

import AmbientBackground from '../components/landing/AmbientBackground';
import AnalysisPipelineVisual from '../components/landing/AnalysisPipelineVisual';
import ProductPreview from '../components/landing/ProductPreview';
import Button from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';

const features = [
  {
    title: 'Deterministic + AI review flow',
    body: 'Blend static checks with specialized agents for bug, security, performance, and architecture analysis.',
  },
  {
    title: 'Evidence-backed findings',
    body: 'Each finding includes category, severity, confidence, and source evidence for rapid triage.',
  },
  {
    title: 'PR-native developer workflow',
    body: 'Move from repository import to pull-request review and ready-to-post GitHub comments in one platform.',
  },
];

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      <AmbientBackground />
      <section className="relative mx-auto max-w-7xl px-6 pb-28 pt-14 sm:px-8 sm:pt-20 lg:px-10">
        <header className="mb-16 flex items-center justify-between rounded-[var(--radius-md)] border border-white/10 bg-white/[0.02] px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--aegis-accent)] shadow-[0_0_16px_-4px_var(--aegis-glow)]" />
            <span className="text-sm font-semibold tracking-[0.1em]">AEGIS</span>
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
          <div className="space-y-8">
            <p className="inline-flex rounded-full border border-white/15 bg-white/[0.03] px-3 py-1 text-xs uppercase tracking-[0.12em] text-[var(--aegis-muted)]">
              AI-powered distributed code review
            </p>
            <h1 className="text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              Premium developer intelligence for{' '}
              <span className="bg-gradient-to-r from-[var(--aegis-accent)] to-[var(--aegis-accent-2)] bg-clip-text text-transparent">
                modern pull-request workflows.
              </span>
            </h1>
            <p className="max-w-2xl text-base text-[var(--aegis-muted)] sm:text-lg">
              Aegis connects repositories, ingests pull requests and diffs, runs multi-agent analysis, and surfaces
              high-confidence findings with evidence. Built for engineering teams that care about code quality and
              delivery velocity.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/dashboard">
                <Button size="lg">Open Workspace</Button>
              </Link>
              <Link href="/repositories">
                <Button variant="secondary" size="lg">Browse Repositories</Button>
              </Link>
            </div>
            <AnalysisPipelineVisual />
          </div>
          <div className="space-y-6">
            <ProductPreview />
            <Card>
              <CardHeader>
                <CardTitle>Platform Preview</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-3">
                {features.map((feature) => (
                  <article key={feature.title} className="rounded-md border border-white/10 bg-white/[0.02] p-3">
                    <h3 className="text-sm font-medium">{feature.title}</h3>
                    <p className="mt-1 text-xs text-[var(--aegis-muted)]">{feature.body}</p>
                  </article>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </main>
  );
}
