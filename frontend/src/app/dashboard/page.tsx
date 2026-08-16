import Link from 'next/link';
import Shell from '../../components/layout/Shell';
import Button from '../../components/ui/Button';
import DashboardMetrics from '../../components/dashboard/DashboardMetrics';
import RecentPullRequestsCard from '../../components/dashboard/RecentPullRequestsCard';
import RepositorySnapshotCard from '../../components/dashboard/RepositorySnapshotCard';
import AgentActivityCard from '../../components/dashboard/AgentActivityCard';
import TimelineCard from '../../components/dashboard/TimelineCard';
import QuickActionsCard from '../../components/dashboard/QuickActionsCard';
import SectionHeader from '../../components/ui/SectionHeader';

export default function DashboardPage() {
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
        <DashboardMetrics />
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-8">
            <RecentPullRequestsCard />
            <TimelineCard />
          </div>
          <aside className="space-y-6 xl:col-span-4">
            <RepositorySnapshotCard />
            <AgentActivityCard />
            <QuickActionsCard />
          </aside>
        </section>
      </div>
    </Shell>
  );
}
