import Link from 'next/link';

import AmbientBackground from '../components/landing/AmbientBackground';
import AnalysisPipelineVisual from '../components/landing/AnalysisPipelineVisual';
import ProductPreview from '../components/landing/ProductPreview';
import Button from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';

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
        <header className="mb-16 flex items-center justify-between rounded-[var(--radius-md)] border border-paper/10 bg-paper/[0.02] px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--aegis-accent)]" />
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
            <p className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--aegis-border-strong)] px-3 py-1 text-xs uppercase tracking-[0.12em] text-[var(--aegis-muted)]">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--aegis-accent)]" />
              Deterministic rules + grounded AI review
            </p>
            <h1 className="font-display text-5xl font-semibold leading-[1.08] tracking-tight sm:text-6xl lg:text-[4.5rem]">
              Findings checked against{' '}
              <span className="text-[var(--aegis-accent)]">the real diff</span> - never guessed by a model.
            </h1>
            <p className="max-w-2xl text-base text-[var(--aegis-muted)] sm:text-lg">
              Aegis runs a deterministic rule engine on every pull request, plus an optional LLM reviewer whose
              findings are validated against the actual diff before they're ever shown to you. Every review posts as
              one neutral GitHub comment - it never auto-approves or blocks a PR.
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
                  <article key={feature.title} className="rounded-md border border-paper/10 bg-paper/[0.02] p-3">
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
