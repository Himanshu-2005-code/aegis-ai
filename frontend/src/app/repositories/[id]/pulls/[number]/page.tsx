"use client";

import React, { useMemo, useState } from 'react';
import Link from 'next/link';

import Shell from '../../../../../components/layout/Shell';
import AnalysisProgress from '../../../../../components/analysis/AnalysisProgress';
import DiffViewer from '../../../../../components/diff/DiffViewer';
import FindingsList from '../../../../../components/findings/FindingsList';
import PullRequestHeader from '../../../../../components/pull-requests/PullRequestHeader';
import Button from '../../../../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../../components/ui/Card';
import EmptyState from '../../../../../components/ui/EmptyState';
import MetricCard from '../../../../../components/ui/MetricCard';
import Tabs from '../../../../../components/ui/Tabs';
import {
  getMockPullRequest,
  listMockAnalysisStages,
  listMockDiffFiles,
  listMockFindingsByPullRequest,
} from '../../../../../lib/data/mockAegisService';

type PullRequestDetailPageProps = {
  params: {
    id: string;
    number: string;
  };
};

type PullRequestTab = 'overview' | 'files' | 'findings';

export default function PullRequestDetailPage({ params }: PullRequestDetailPageProps) {
  const repositoryId = Number(params.id);
  const pullNumber = Number(params.number);
  const pullRequest = getMockPullRequest(repositoryId, pullNumber);
  const [activeTab, setActiveTab] = useState<PullRequestTab>('overview');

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
  const highRiskFindings = findings.filter((finding) => ['critical', 'high'].includes(finding.severity));
  const reviewScore = useMemo(() => {
    const weighted = findings.reduce((sum, finding) => {
      const weight = { critical: 15, high: 10, medium: 5, low: 2, info: 1 }[finding.severity];
      return sum + weight;
    }, 0);
    return Math.max(60, 96 - weighted);
  }, [findings]);

  return (
    <Shell
      title={`PR #${pullRequest.number}`}
      subtitle="Changed files, analysis state, and findings review"
      headerActions={
        <Link href={`/repositories/${repositoryId}`}>
          <Button variant="secondary" size="sm">
            Repository
          </Button>
        </Link>
      }
    >
      <div className="space-y-6">
        <PullRequestHeader pullRequest={pullRequest} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            items={[
              { id: 'overview', label: 'Overview' },
              { id: 'files', label: 'Files' },
              { id: 'findings', label: 'Findings' },
            ]}
            value={activeTab}
            onChange={(id) => setActiveTab(id as PullRequestTab)}
          />
          <div className="flex items-center gap-2 text-xs text-[var(--aegis-muted)]">
            <span>{pullRequest.changedFiles} files</span>
            <span>•</span>
            <span>{pullRequest.additions} additions</span>
            <span>•</span>
            <span>{pullRequest.deletions} deletions</span>
          </div>
        </div>

        {activeTab === 'overview' ? (
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="space-y-6 xl:col-span-8">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <MetricCard label="Review score" value={`${reviewScore}/100`} />
                <MetricCard label="Critical + High" value={highRiskFindings.length} />
                <MetricCard label="Files reviewed" value={pullRequest.changedFiles} />
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Review Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-[var(--aegis-muted)]">
                  <p>
                    Aegis analyzed this pull request across repository, diff, and agent contexts. The current
                    review shows a mostly stable change set with a manageable list of actionable findings.
                  </p>
                  <p>
                    Risk posture remains <strong className="text-[var(--aegis-text)]">low-moderate</strong> due to
                    one redirect validation issue and a small set of concurrency concerns in the retry path.
                  </p>
                </CardContent>
              </Card>

              <AnalysisProgress stages={listMockAnalysisStages()} />
            </div>

            <aside className="space-y-6 xl:col-span-4">
              <Card>
                <CardHeader>
                  <CardTitle>PR Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-[var(--aegis-muted)]">
                  <div className="flex items-center justify-between gap-2">
                    <span>Author</span>
                    <span className="text-[var(--aegis-text)]">{pullRequest.author}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Source</span>
                    <span className="text-[var(--aegis-text)]">{pullRequest.sourceBranch}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Target</span>
                    <span className="text-[var(--aegis-text)]">{pullRequest.targetBranch}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Updated</span>
                    <span className="text-[var(--aegis-text)]">
                      {new Date(pullRequest.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>AI Review Status</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--aegis-muted)]">Policy check</span>
                    <span className="text-sm text-emerald-300">Passed</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--aegis-muted)]">Security audit</span>
                    <span className="text-sm text-amber-300">Needs review</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--aegis-muted)]">Architectural check</span>
                    <span className="text-sm text-cyan-300">In progress</span>
                  </div>
                </CardContent>
              </Card>
            </aside>
          </section>
        ) : null}

        {activeTab === 'files' ? <DiffViewer files={listMockDiffFiles()} /> : null}
        {activeTab === 'findings' ? <FindingsList findings={findings} /> : null}
      </div>
    </Shell>
  );
}
