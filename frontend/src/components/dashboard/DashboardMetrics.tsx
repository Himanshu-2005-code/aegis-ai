import React from 'react';

import type { Finding, PullRequestSummary, RepositorySummary } from '../../types/domain';
import MetricCard from '../ui/MetricCard';

type DashboardMetricsProps = {
  repositories?: RepositorySummary[];
  pullRequests?: PullRequestSummary[];
  findings?: Finding[];
};

export default function DashboardMetrics({
  repositories = [],
  pullRequests = [],
  findings = [],
}: DashboardMetricsProps) {
  const counts = {
    repositories: repositories.length,
    pullRequests: pullRequests.length,
    findings: findings.length,
    activeAgents: 2,
  };

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="Repositories" value={counts.repositories} trend="Connected to the active workspace" />
      <MetricCard label="Pull Requests" value={counts.pullRequests} trend="Repository activity in view" />
      <MetricCard label="Findings" value={counts.findings} trend="Latest available review data" />
      <MetricCard label="Active Agents" value={counts.activeAgents} trend="Monitoring the queue" />
    </section>
  );
}
