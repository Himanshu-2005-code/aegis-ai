import Shell from '../../components/layout/Shell';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';

export default function ImportPage() {
  return (
    <Shell title="Import Repository" subtitle="Connect source repositories to the Aegis review pipeline">
      <div className="max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle>Import Repository</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-300">Connect your GitHub repository to Aegis.</p>
            <div className="mt-6 rounded-lg border border-white/10 bg-[var(--aegis-surface)] p-6 text-sm text-[var(--aegis-muted)]">
              Import form placeholder
            </div>
          </CardContent>
        </Card>
      </div>
    </Shell>
  );
}
