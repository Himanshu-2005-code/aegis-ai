import React from 'react';

import MetricCard from '../ui/MetricCard';
import { getRepositoryCounts } from '../../lib/data/mockAegisService';

export default function DashboardMetrics() {
  const counts = getRepositoryCounts();

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="Repositories" value={counts.repositories} trend="+2 in the last 7 days" />
      <MetricCard label="Pull Requests" value={counts.pullRequests} trend="2 currently active" />
      <MetricCard label="Findings" value={counts.findings} trend="1 critical requires attention" />
      <MetricCard label="Active Agents" value={counts.activeAgents} trend="Running this hour" />
    </section>
  );
}
