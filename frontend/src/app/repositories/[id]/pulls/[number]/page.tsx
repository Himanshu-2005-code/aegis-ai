import Shell from '../../../../../components/layout/Shell';
import EmptyState from '../../../../../components/ui/EmptyState';
import PullRequestHeader from '../../../../../components/pull-requests/PullRequestHeader';
import FindingsPanel from '../../../../../components/pull-requests/FindingsPanel';
import AgentStatusPanel from '../../../../../components/pull-requests/AgentStatusPanel';
import DiffPreviewPanel from '../../../../../components/pull-requests/DiffPreviewPanel';
import {
  getMockPullRequest,
  listMockFindingsByPullRequest,
} from '../../../../../lib/data/mockAegisService';

type PullRequestDetailPageProps = {
  params: {
    id: string;
    number: string;
  };
};

export default function PullRequestDetailPage({ params }: PullRequestDetailPageProps) {
  const repositoryId = Number(params.id);
  const pullNumber = Number(params.number);
  const pullRequest = getMockPullRequest(repositoryId, pullNumber);

  if (!pullRequest) {
    return (
      <Shell title="Pull Request" subtitle="Review Workspace">
        <EmptyState
          title="Pull request not found"
          description="This page currently uses mock pull-request data. Verify repository id and PR number."
        />
      </Shell>
    );
  }

  const findings = listMockFindingsByPullRequest(pullRequest.id);

  return (
    <Shell
      title={`PR #${pullRequest.number}`}
      subtitle="Changed files, analysis state, and findings review"
    >
      <div className="space-y-6">
        <PullRequestHeader pullRequest={pullRequest} />
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-8">
            <DiffPreviewPanel />
            <FindingsPanel findings={findings} />
          </div>
          <aside className="space-y-6 xl:col-span-4">
            <AgentStatusPanel />
          </aside>
        </section>
      </div>
    </Shell>
  );
}
