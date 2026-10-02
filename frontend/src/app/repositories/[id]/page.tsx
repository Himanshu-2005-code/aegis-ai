"use client";

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

import Shell from '../../../components/layout/Shell';
import RepositoryOverviewPanel from '../../../components/repositories/RepositoryOverviewPanel';
import Button from '../../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import LoadingState from '../../../components/ui/LoadingState';
import MetricCard from '../../../components/ui/MetricCard';
import StatusIndicator from '../../../components/ui/StatusIndicator';
import { getRepository } from '../../../lib/api/repositories';
import { listFindingsForPullRequest, listPullRequests } from '../../../lib/api/pullRequests';
import { toFinding, toPullRequestSummary, toRepositorySummary } from '../../../lib/api/mappers';
import {
  getMockRepositoryById,
  listMockFindingsByPullRequest,
  listMockPullRequestsByRepository,
} from '../../../lib/data/mockAegisService';
import type { Finding, PullRequestSummary, RepositorySummary } from '../../../types/domain';

type RepositoryPageProps = {
  params: {
    id: string;
  };
};

export default function RepositoryPage({ params }: RepositoryPageProps) {
  const repositoryId = Number(params.id);
  const [repository, setRepository] = useState<RepositorySummary | null>(null);
  const [pullRequests, setPullRequests] = useState<PullRequestSummary[]>([]);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [usingMockFindings, setUsingMockFindings] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadRepository() {
      const fallbackRepository = getMockRepositoryById(repositoryId);
      try {
        const backendRepository = await getRepository(repositoryId);
        const backendPullRequests = await listPullRequests(repositoryId);

        if (!isMounted) {
          return;
        }

        const mappedPullRequests = backendPullRequests.map((pullRequest) =>
          toPullRequestSummary(pullRequest, backendRepository.full_name || `${backendRepository.owner}/${backendRepository.name}`)
        );

        const findingsResults = await Promise.all(
          mappedPullRequests.map(async (pullRequest) => {
            try {
              const apiFindings = await listFindingsForPullRequest(pullRequest.id);
              return apiFindings.map((finding) => toFinding(pullRequest.id, finding));
            } catch {
              return [];
            }
          })
        );

        if (!isMounted) {
          return;
        }

        setRepository(toRepositorySummary(backendRepository, mappedPullRequests.length));
        setPullRequests(mappedPullRequests);
        setFindings(findingsResults.flat());
        setUsingMockFindings(false);
        setError(null);
      } catch {
        if (!isMounted) {
          return;
        }

        setRepository(fallbackRepository ?? null);
        setPullRequests(
          fallbackRepository ? listMockPullRequestsByRepository(fallbackRepository.id) : []
        );
        setFindings([]);
        setUsingMockFindings(true);
        setError('The repository backend is unavailable; showing cached demo data for this workspace.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void loadRepository();

    return () => {
      isMounted = false;
    };
  }, [repositoryId]);

  const totalFindings = useMemo(() => {
    if (usingMockFindings) {
      return pullRequests.reduce((sum, pr) => sum + listMockFindingsByPullRequest(pr.id).length, 0);
    }
    return findings.length;
  }, [findings, pullRequests, usingMockFindings]);

  const openPullRequests = pullRequests.filter((pr) => pr.state === 'open').length;
  const latestPullRequest = pullRequests[0] ?? null;

  if (loading) {
    return (
      <Shell title="Repository" subtitle="Overview">
        <div className="rounded-xl border border-paper/10 bg-paper/[0.02] p-6">
          <LoadingState label="Loading repository workspace..." />
        </div>
      </Shell>
    );
  }

  if (!repository) {
    return (
      <Shell title="Repository" subtitle="Overview">
        <EmptyState
          title="Repository not found"
          description="Verify the repository id in the URL or check whether the repository is available in the backend."
        />
      </Shell>
    );
  }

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
        {error ? (
          <div className="rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-sm text-amber-200">
            {error}
          </div>
        ) : null}
        <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-3">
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
          <aside className="stagger space-y-6 xl:col-span-4">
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
                  <span className="text-[var(--aegis-text)]">{repository.openIssues ?? '—'}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>AI Analysis</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-[var(--aegis-muted)]">
                <p>
                  Repository review is connected to the backend API and can be paired with queue-based analysis runs.
                </p>
                <div className="flex items-center justify-between gap-3 rounded-md border border-paper/10 bg-paper/[0.02] p-3">
                  <span>Analysis score</span>
                  <span className="font-medium text-[var(--aegis-accent)]">Queued / Preview</span>
                </div>
              </CardContent>
            </Card>
          </aside>
        </div>
      </section>
    </Shell>
  );
}
