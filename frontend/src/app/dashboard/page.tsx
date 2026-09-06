"use client";

import Link from 'next/link';
import { useEffect, useState } from 'react';

import AnalysisActivityCard from '../../components/dashboard/AnalysisActivityCard';
import DashboardMetrics from '../../components/dashboard/DashboardMetrics';
import QuickActionsCard from '../../components/dashboard/QuickActionsCard';
import RecentActivityCard from '../../components/dashboard/RecentActivityCard';
import RecentPullRequestsCard from '../../components/dashboard/RecentPullRequestsCard';
import RepositorySnapshotCard from '../../components/dashboard/RepositorySnapshotCard';
import Shell from '../../components/layout/Shell';
import Button from '../../components/ui/Button';
import LoadingState from '../../components/ui/LoadingState';
import SectionHeader from '../../components/ui/SectionHeader';
import { listMockPullRequests, listMockRepositories } from '../../lib/data/mockAegisService';
import { listAnalysisRunsForPullRequest, listFindingsForPullRequest, listPullRequests } from '../../lib/api/pullRequests';
import { listRepositories } from '../../lib/api/repositories';
import { normalizeAnalysisStatus, toPullRequestSummary, toRepositorySummary, toFinding } from '../../lib/api/mappers';
import type { Finding, PullRequestSummary, RepositorySummary } from '../../types/domain';

export default function DashboardPage() {
  const [repositories, setRepositories] = useState<RepositorySummary[]>([]);
  const [pullRequests, setPullRequests] = useState<PullRequestSummary[]>([]);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadDashboardData() {
      try {
        const apiRepositories = await listRepositories();

        const pullRequestResults = await Promise.all(
          apiRepositories.map(async (repository) => {
            try {
              const prs = await listPullRequests(repository.id);
              return Promise.all(
                prs.map(async (pr) => {
                  const runs = await listAnalysisRunsForPullRequest(pr.id).catch(() => []);
                  const latestRun = runs[0] ?? null;
                  return toPullRequestSummary(
                    pr,
                    repository.full_name,
                    latestRun ? normalizeAnalysisStatus(latestRun.status) : 'queued'
                  );
                })
              );
            } catch {
              return [];
            }
          })
        );

        const apiMappedRepositories = apiRepositories.map((repository, index) =>
          toRepositorySummary(repository, pullRequestResults[index].length)
        );

        const flattenedPullRequests = pullRequestResults.flat();

        const findingsResults = await Promise.all(
          flattenedPullRequests.map(async (pullRequest) => {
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

        setRepositories(apiMappedRepositories);
        setPullRequests(flattenedPullRequests);
        setFindings(findingsResults.flat());
        setError(null);
      } catch {
        if (!isMounted) {
          return;
        }

        setRepositories(listMockRepositories());
        setPullRequests(listMockPullRequests());
        setFindings([]);
        setError('The backend is unavailable; showing the local demo dashboard.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void loadDashboardData();

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <Shell title="Overview / Dashboard" subtitle="Repository, pull-request, and analysis activity at a glance">
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
          <LoadingState label="Loading workspace data from the Aegis backend..." />
        </div>
      </Shell>
    );
  }

  return (
    <Shell
      title="Overview / Dashboard"
      subtitle="Repository, pull-request, and analysis activity at a glance"
      headerActions={
        <Link href="/import">
          <Button size="sm">Import Repository</Button>
        </Link>
      }
    >
      <div className="space-y-6">
        <SectionHeader
          title="Workspace Overview"
          description="High-level health indicators across repositories, pull requests, and analysis agents."
        />
        {error ? (
          <div className="rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-sm text-amber-200">
            {error}
          </div>
        ) : null}
        <DashboardMetrics repositories={repositories} pullRequests={pullRequests} findings={findings} />
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-8">
            <RecentPullRequestsCard pullRequests={pullRequests} />
            <RecentActivityCard repositories={repositories} pullRequests={pullRequests} />
          </div>
          <aside className="space-y-6 xl:col-span-4">
            <RepositorySnapshotCard repositories={repositories} />
            <AnalysisActivityCard pullRequests={pullRequests} />
            <QuickActionsCard />
          </aside>
        </section>
      </div>
    </Shell>
  );
}
