import Link from 'next/link';
import Shell from '../../components/layout/Shell';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import Button from '../../components/ui/Button';

export default function DashboardPage() {
  return (
    <Shell
      title="Overview / Dashboard"
      subtitle="Engineering review activity and system readiness"
      headerActions={
        <Link href="/import">
          <Button size="sm">Import Repository</Button>
        </Link>
      }
    >
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Pull Requests</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-[var(--aegis-muted)]">Placeholder section for upcoming pull request overview.</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>AI Review Activity</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-[var(--aegis-muted)]">Placeholder section for deterministic checks and future AI analysis runs.</CardContent>
          </Card>
        </div>
        <aside className="xl:col-span-4 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Repository Summary</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-[var(--aegis-muted)]">Placeholder summary for connected repositories and health indicators.</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Findings Snapshot</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-[var(--aegis-muted)]">Placeholder summary for severity distribution and triage queue.</CardContent>
          </Card>
        </aside>
      </section>
    </Shell>
  );
}
