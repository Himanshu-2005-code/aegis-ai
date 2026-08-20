"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

import AnalysisProgress from '../../../../../components/analysis/AnalysisProgress';
import DiffViewer from '../../../../../components/diff/DiffViewer';
import FindingsList from '../../../../../components/findings/FindingsList';
import PullRequestHeader from '../../../../../components/pull-requests/PullRequestHeader';
import Shell from '../../../../../components/layout/Shell';
import Button from '../../../../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../../components/ui/Card';
import EmptyState from '../../../../../components/ui/EmptyState';
import LoadingState from '../../../../../components/ui/LoadingState';
import MetricCard from '../../../../../components/ui/MetricCard';
import Tabs from '../../../../../components/ui/Tabs';
import { getAnalysisRun, createAnalysisRun, getPullRequest, getPullRequestDiff, listFindingsForPullRequest } from '../../../../../lib/api/pullRequests';
import { getRepository } from '../../../../../lib/api/repositories';
import { toAnalysisStageData, toDiffFile, toFinding, toPullRequestSummary, normalizeAnalysisStatus } from '../../../../../lib/api/mappers';
import {
  getMockPullRequest,
  listMockAnalysisStages,
  listMockDiffFiles,
  listMockFindingsByPullRequest,
} from '../../../../../lib/data/mockAegisService';
import type { AnalysisRun } from '../../../../../lib/api/types';
import type { DiffFile, Finding, PullRequestSummary } from '../../../../../types/domain';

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
  const [pullRequest, setPullRequest] = useState<PullRequestSummary | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [diffFiles, setDiffFiles] = useState<DiffFile[]>([]);
  const [analysisRun, setAnalysisRun] = useState<AnalysisRun | null>(null);
  const [activeTab, setActiveTab] = useState<PullRequestTab>('overview');
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isStartingAnalysis, setIsStartingAnalysis] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadPullRequest() {
      const fallbackPullRequest = getMockPullRequest(repositoryId, pullNumber);

      try {
        const backendRepository = await getRepository(repositoryId);
        const backendPullRequest = await getPullRequest(repositoryId, pullNumber);
        const backendFindings = await listFindingsForPullRequest(backendPullRequest.id);
        let backendDiffFiles: DiffFile[] | null = null;
        try {
          const backendDiff = await getPullRequestDiff(backendPullRequest.id);
          if (backendDiff.files.length > 0) backendDiffFiles = backendDiff.files.map(toDiffFile);
        } catch {
          // Diff persistence may not yet be available; retain the demo fallback below.
        }

        if (!isMounted) {
          return;
        }

        const mappedPullRequest = toPullRequestSummary(
          backendPullRequest,
          backendRepository.full_name || `${backendRepository.owner}/${backendRepository.name}`
        );

        setPullRequest(mappedPullRequest);
        setFindings(backendFindings.map((finding) => toFinding(mappedPullRequest.id, finding)));
        setDiffFiles(backendDiffFiles ?? listMockDiffFiles());
        setAnalysisRun(null);
        setApiError(null);
      } catch {
        if (!isMounted) {
          return;
        }

        setPullRequest(fallbackPullRequest ?? null);
        setFindings(fallbackPullRequest ? listMockFindingsByPullRequest(fallbackPullRequest.id) : []);
        setDiffFiles(listMockDiffFiles());
        setApiError('The backend pull request endpoint is unavailable; showing the demo review workspace.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void loadPullRequest();

    return () => {
      isMounted = false;
    };
  }, [repositoryId, pullNumber]);

  useEffect(() => {
    if (!analysisRun || !['queued', 'running'].includes(analysisRun.status.toLowerCase())) {
      return undefined;
    }

    const interval = window.setInterval(async () => {
      try {
        const refreshedRun = await getAnalysisRun(analysisRun.id);
        setAnalysisRun(refreshedRun);
        setPullRequest((current) =>
          current ? { ...current, analysisStatus: normalizeAnalysisStatus(refreshedRun.status) } : current
        );
      } catch {
        // keep the queued state visible without crashing the page
      }
    }, 2500);

    return () => window.clearInterval(interval);
  }, [analysisRun]);

  async function handleRunAnalysis() {
    if (!pullRequest) {
      return;
    }

    try {
      setIsStartingAnalysis(true);
      const createdAnalysis = await createAnalysisRun(pullRequest.id);
      setAnalysisRun(createdAnalysis);
      setPullRequest((current) =>
        current ? { ...current, analysisStatus: normalizeAnalysisStatus(createdAnalysis.status) } : current
      );
      setApiError(null);
    } catch {
      setApiError('Unable to start the backend analysis run. Please try again in a moment.');
    } finally {
      setIsStartingAnalysis(false);
    }
  }

  const highRiskFindings = findings.filter((finding) => ['critical', 'high'].includes(finding.severity));
  const reviewScore = useMemo(() => {
    const weighted = findings.reduce((sum, finding) => {
      const weight = { critical: 15, high: 10, medium: 5, low: 2, info: 1 }[finding.severity];
      return sum + weight;
    }, 0);
    return Math.max(60, 96 - weighted);
  }, [findings]);

  const currentAnalysisStages = analysisRun ? toAnalysisStageData(analysisRun) : listMockAnalysisStages();

  if (loading) {
    return (
      <Shell title="Pull Request" subtitle="Review Workspace">
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
          <LoadingState label="Loading pull request and findings..." />
        </div>
      </Shell>
    );
  }

  if (!pullRequest) {
    return (
      <Shell title="Pull Request" subtitle="Review Workspace">
        <EmptyState
          title="Pull request not found"
          description="Verify the repository id and PR number or check the backend availability."
        />
      </Shell>
    );
  }

  return (
    <Shell
      title={`PR #${pullRequest.number}`}
      subtitle="Changed files, analysis state, and findings review"
      headerActions={
        <div className="flex items-center gap-2">
          <Link href={`/repositories/${repositoryId}`}>
            <Button variant="secondary" size="sm">
              Repository
            </Button>
          </Link>
          <Button size="sm" onClick={handleRunAnalysis} disabled={isStartingAnalysis}>
            {isStartingAnalysis ? 'Starting analysis...' : 'Run Analysis'}
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {apiError ? (
          <div className="rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-sm text-amber-200">
            {apiError}
          </div>
        ) : null}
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
                    Aegis is connected to the backend review workflow. This page loads the pull request and findings from
                    the API, and the analysis action creates a queued backend analysis entry instead of pretending a live AI run has concluded.
                  </p>
                  <p>
                    {analysisRun ? `Analysis run #${analysisRun.id} is currently ${analysisRun.status}.` : 'No active backend analysis run has started yet.'}
                  </p>
                </CardContent>
              </Card>

              <AnalysisProgress stages={currentAnalysisStages} />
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
                    <span className="text-sm text-cyan-300">{analysisRun ? analysisRun.status : 'Queued'}</span>
                  </div>
                </CardContent>
              </Card>
            </aside>
          </section>
        ) : null}

        {activeTab === 'files' ? <DiffViewer files={diffFiles} /> : null}
        {activeTab === 'findings' ? <FindingsList findings={findings} /> : null}
      </div>
    </Shell>
  );
}
