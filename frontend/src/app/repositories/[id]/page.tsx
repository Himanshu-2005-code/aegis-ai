import Shell from '../../../components/layout/Shell';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import MetricCard from '../../../components/ui/MetricCard';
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

  return (
    <Shell
      title={repository.fullName}
      subtitle="Repository metadata, pull requests, and analysis summary"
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
                <CardTitle>Analysis Statistics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-[var(--aegis-muted)]">
                <p>Repository status: {repository.status}</p>
                <p>Language: {repository.language}</p>
                <p>PRs in pipeline: {repository.pullRequestCount}</p>
                <p>Recent findings: {totalFindings}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>AI Analysis</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-[var(--aegis-muted)]">
                AI analysis panels currently use prototype data. Live analysis, changed-file ingestion, and persisted findings integration will connect in the next backend stage.
              </CardContent>
            </Card>
          </aside>
        </div>
      </section>
    </Shell>
  );
}
