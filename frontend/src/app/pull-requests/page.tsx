"use client";

import React, { useMemo, useState } from 'react';

import Shell from '../../components/layout/Shell';
import PullRequestListItem from '../../components/pull-requests/PullRequestListItem';
import MetricCard from '../../components/ui/MetricCard';
import SectionHeader from '../../components/ui/SectionHeader';
import Tabs from '../../components/ui/Tabs';
import EmptyState from '../../components/ui/EmptyState';
import { listMockPullRequests } from '../../lib/data/mockAegisService';
import type { PullRequestSummary } from '../../types/domain';

export default function PullRequestsPage() {
  const [activeTab, setActiveTab] = useState<'all' | PullRequestSummary['state']>('all');
  const allPullRequests = listMockPullRequests();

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
