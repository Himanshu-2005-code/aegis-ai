import Link from 'next/link';

import Shell from '../../components/layout/Shell';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';

export default function PullRequestsPage() {
  return (
    <Shell title="Pull Requests" subtitle="Review queue and pull request lifecycle">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Pull Request Queue</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-[var(--aegis-muted)]">
            <p>This overview page is ready for pull request data integration.</p>
            <p>
              For repository-scoped pull request details, open a repository from{' '}
              <Link href="/repositories" className="text-aegis-accent hover:underline">
                repositories
              </Link>
              .
            </p>
          </CardContent>
        </Card>
      </div>
    </Shell>
  );
}
