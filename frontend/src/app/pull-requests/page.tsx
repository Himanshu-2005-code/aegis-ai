"use client";

import React, { useEffect, useMemo, useState } from 'react';

import Shell from '../../components/layout/Shell';
import PullRequestListItem from '../../components/pull-requests/PullRequestListItem';
import MetricCard from '../../components/ui/MetricCard';
import SectionHeader from '../../components/ui/SectionHeader';
import Tabs from '../../components/ui/Tabs';
import EmptyState from '../../components/ui/EmptyState';
import LoadingState from '../../components/ui/LoadingState';
import { listMockPullRequests } from '../../lib/data/mockAegisService';
import { listRepositories } from '../../lib/api/repositories';
import { listPullRequests } from '../../lib/api/pullRequests';
import { toPullRequestSummary } from '../../lib/api/mappers';
import type { PullRequestSummary } from '../../types/domain';

export default function PullRequestsPage() {
  const [activeTab, setActiveTab] = useState<'all' | PullRequestSummary['state']>('all');
  const [allPullRequests, setAllPullRequests] = useState<PullRequestSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadPullRequests() {
      try {
        const repositories = await listRepositories();
        const pullRequestResults = await Promise.all(
          repositories.map(async (repository) => {
            try {
              const prs = await listPullRequests(repository.id);
              return prs.map((pr) => toPullRequestSummary(pr, repository.full_name));
            } catch {
              return [];
            }
          })
        );

        if (!isMounted) {
          return;
        }

        setAllPullRequests(pullRequestResults.flat());
        setApiError(null);
      } catch {
        if (!isMounted) {
          return;
        }

        setAllPullRequests(listMockPullRequests());
        setApiError('The backend is unavailable; showing the local demo pull requests.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void loadPullRequests();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredPullRequests = useMemo(() => {
    if (activeTab === 'all') {
      return allPullRequests;
    }
    return allPullRequests.filter((pr) => pr.state === activeTab);
  }, [activeTab, allPullRequests]);

  const totalChangedFiles = filteredPullRequests.reduce((sum, pr) => sum + pr.changedFiles, 0);
  const highOrCritical = filteredPullRequests.reduce(
    (sum, pr) => sum + pr.findings.critical + pr.findings.high,
    0
  );

  if (loading) {
    return (
      <Shell title="Pull Requests" subtitle="Review queue, analysis status, and severity insights">
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
          <LoadingState label="Loading pull requests from the Aegis backend..." />
        </div>
      </Shell>
    );
  }

  return (
    <Shell
      title="Pull Requests"
      subtitle="Review queue, analysis status, and severity insights"
    >
      <div className="space-y-6">
        <SectionHeader
          title="Pull Request Workspace"
          description="Track pull requests from import to analysis and developer-ready review outputs."
        />
        {apiError ? (
          <div className="rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-sm text-amber-200">
            {apiError}
          </div>
        ) : null}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard label="Pull Requests" value={filteredPullRequests.length} />
          <MetricCard label="Changed Files" value={totalChangedFiles} />
          <MetricCard label="High/Critical Findings" value={highOrCritical} />
        </div>
        <Tabs
          items={[
            { id: 'all', label: 'All' },
            { id: 'open', label: 'Open' },
            { id: 'merged', label: 'Merged' },
            { id: 'closed', label: 'Closed' },
          ]}
          value={activeTab}
          onChange={(id) => setActiveTab(id as 'all' | PullRequestSummary['state'])}
        />
        {filteredPullRequests.length === 0 ? (
          <EmptyState
            title="No pull requests in this state"
            description="Switch tabs to inspect other pull request states."
          />
        ) : (
          <div className="space-y-4">
            {filteredPullRequests.map((pullRequest) => (
              <PullRequestListItem key={pullRequest.id} pullRequest={pullRequest} />
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}
