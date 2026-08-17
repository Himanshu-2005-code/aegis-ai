import Link from 'next/link';

import Shell from '../../../components/layout/Shell';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import EmptyState from '../../../components/ui/EmptyState';
import MetricCard from '../../../components/ui/MetricCard';
import StatusIndicator from '../../../components/ui/StatusIndicator';
import RepositoryOverviewPanel from '../../../components/repositories/RepositoryOverviewPanel';
import {
  getMockRepositoryById,
  listMockFindingsByPullRequest,
  listMockPullRequestsByRepository,
} from '../../../lib/data/mockAegisService';

type RepositoryPageProps = {
  params: {
    id: string;
  };
};

export default function RepositoryPage({ params }: RepositoryPageProps) {
  const repositoryId = Number(params.id);
  const repository = getMockRepositoryById(repositoryId);

  if (!repository) {
    return (
      <Shell title="Repository" subtitle="Overview">
        <EmptyState
          title="Repository not found"
          description="This prototype currently uses mock repository data. Verify the repository id in the URL."
        />
      </Shell>
    );
  }

  const pullRequests = listMockPullRequestsByRepository(repository.id);
  const totalFindings = pullRequests.reduce((sum, pr) => {
    const findings = listMockFindingsByPullRequest(pr.id);
    return sum + findings.length;
  }, 0);
  const openPullRequests = pullRequests.filter((pr) => pr.state === 'open').length;
  const latestPullRequest = pullRequests[0];

  return (
    <Shell
      title={repository.fullName}
      subtitle="Repository metadata, pull requests, and analysis summary"
      headerActions={
        <div className="flex items-center gap-2">
          <a href={repository.url} target="_blank" rel="noreferrer">
            <Button variant="secondary" size="sm">
              GitHub
            </Button>
          </a>
          {latestPullRequest ? (
            <Link href={`/repositories/${repository.id}/pulls/${latestPullRequest.number}`}>
              <Button size="sm">Inspect PR</Button>
            </Link>
          ) : null}
        </div>
      }
    >
      <section className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard label="Open Pull Requests" value={openPullRequests} />
          <MetricCard label="Tracked Findings" value={totalFindings} />
          <MetricCard
            label="Last Activity"
            value={new Date(repository.latestActivityAt).toLocaleDateString()}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-8">
            <RepositoryOverviewPanel repository={repository} recentPullRequests={pullRequests} />
          </div>
          <aside className="space-y-6 xl:col-span-4">
            <Card>
              <CardHeader>
                <CardTitle>Repository Health</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-[var(--aegis-muted)]">
                <div className="flex items-center justify-between gap-3">
                  <span>Repository status</span>
                  <StatusIndicator status={repository.status} label={repository.status} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span>Language</span>
                  <span className="text-[var(--aegis-text)]">{repository.language}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span>Default branch</span>
                  <span className="text-[var(--aegis-text)]">{repository.defaultBranch}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span>Open issues</span>
                  <span className="text-[var(--aegis-text)]">{repository.openIssues}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>AI Analysis</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-[var(--aegis-muted)]">
                <p>
                  Repository review state is active. The current mock workflow tracks diff ingestion, agent execution,
                  and findings summarization without presenting fake backend execution as live AI output.
                </p>
                <div className="flex items-center justify-between gap-3 rounded-md border border-white/10 bg-white/[0.02] p-3">
                  <span>Analysis score</span>
                  <span className="font-medium text-cyan-300">89 / 100</span>
                </div>
              </CardContent>
            </Card>
          </aside>
        </div>
      </section>
    </Shell>
  );
}
