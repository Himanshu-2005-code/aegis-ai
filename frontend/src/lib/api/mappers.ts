import type {
  AnalysisStage,
  AnalysisStatus,
  Finding,
  FindingStatus,
  PullRequestState,
  PullRequestSummary,
  RepositorySummary,
  Severity,
} from '../../types/domain';

import type { ApiAnalysisRun, ApiChangedFile, ApiFinding, ApiPullRequest, ApiRepository } from './types';
import type { DiffFile, DiffLine } from '../../types/domain';

export function normalizeRepositoryStatus(status: string | null | undefined): RepositorySummary['status'] {
  const value = (status ?? 'active').toLowerCase();
  if (value.includes('paused') || value === 'inactive') return 'paused';
  if (value.includes('attention') || value.includes('warn') || value.includes('error')) return 'attention';
  return 'healthy';
}

export function normalizePullRequestState(state: string | null | undefined): PullRequestState {
  const value = (state ?? 'open').toLowerCase();
  if (value === 'merged') return 'merged';
  if (value === 'closed') return 'closed';
  return 'open';
}

export function normalizeAnalysisStatus(status: string | null | undefined): AnalysisStatus {
  const value = (status ?? 'queued').toLowerCase();
  if (value === 'completed') return 'completed';
  if (value === 'running') return 'running';
  if (value === 'failed') return 'failed';
  return 'queued';
}

export type GitHubReviewStatus = 'not_published' | 'publishing' | 'published' | 'failed';

export function normalizeGithubReviewStatus(status: string | null | undefined): GitHubReviewStatus {
  const value = (status ?? 'not_published').toLowerCase();
  if (value === 'published') return 'published';
  if (value === 'publishing') return 'publishing';
  if (value === 'failed') return 'failed';
  return 'not_published';
}

export function normalizeFindingStatus(status: string | null | undefined): FindingStatus {
  const value = (status ?? 'open').toLowerCase();
  if (value === 'resolved') return 'resolved';
  if (value === 'dismissed') return 'dismissed';
  return 'open';
}

export function normalizeSeverity(severity: string | null | undefined): Severity {
  const value = (severity ?? 'info').toLowerCase();
  if (value === 'critical') return 'critical';
  if (value === 'high') return 'high';
  if (value === 'medium') return 'medium';
  if (value === 'low') return 'low';
  return 'info';
}

export function toRepositorySummary(repository: ApiRepository, pullRequestCount = 0): RepositorySummary {
  return {
    id: repository.id,
    owner: repository.owner,
    name: repository.name,
    fullName: repository.full_name || `${repository.owner}/${repository.name}`,
    description: repository.status ? `Repository ${repository.full_name || repository.name} is ${repository.status}.` : 'Repository imported into Aegis.',
    language: repository.language || 'Unknown',
    status: normalizeRepositoryStatus(repository.status),
    pullRequestCount,
    latestActivityAt: repository.updated_at || repository.created_at,
    defaultBranch: repository.default_branch || 'main',
    // Aegis does not sync GitHub star/issue counts; null means "not tracked", not "zero".
    stars: null,
    openIssues: null,
    url: repository.url,
  };
}

export function toPullRequestSummary(
  pullRequest: ApiPullRequest,
  repositoryFullName: string,
  analysisStatus: AnalysisStatus = 'queued',
): PullRequestSummary {
  return {
    id: pullRequest.id,
    repositoryId: pullRequest.repository_id,
    repositoryFullName,
    number: pullRequest.number,
    title: pullRequest.title,
    state: normalizePullRequestState(pullRequest.state),
    author: pullRequest.author,
    sourceBranch: pullRequest.source_branch,
    targetBranch: pullRequest.target_branch,
    changedFiles: pullRequest.changed_files,
    additions: pullRequest.additions,
    deletions: pullRequest.deletions,
    createdAt: pullRequest.created_at,
    updatedAt: pullRequest.updated_at,
    analysisStatus,
    githubUrl: pullRequest.github_url,
    findings: {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    },
  };
}

// Maps a backend rule_id to the frontend's finding category. AI_* rule ids
// are a fixed, validated set (see backend AI_RULE_IDS) that map one-to-one
// onto categories; deterministic rule-engine ids (TODO_ADDED, DEBUG_STATEMENT,
// etc.) are all code-hygiene checks, so they fall through to 'quality'.
const AI_RULE_CATEGORY: Record<string, Finding['category']> = {
  AI_SECURITY: 'security',
  AI_PERFORMANCE: 'performance',
  AI_ARCHITECTURE: 'architecture',
  AI_BUG: 'bug',
  AI_CORRECTNESS: 'bug',
  AI_MAINTAINABILITY: 'quality',
};

export function toFindingCategory(ruleId: string | null | undefined): Finding['category'] {
  if (!ruleId) return 'quality';
  return AI_RULE_CATEGORY[ruleId] ?? 'quality';
}

export function toFinding(prId: number, finding: ApiFinding): Finding {
  return {
    id: String(finding.id),
    prId,
    severity: normalizeSeverity(finding.severity),
    category: toFindingCategory(finding.rule_id),
    title: finding.title,
    description: finding.description,
    file: finding.file_path || 'n/a',
    line: finding.line_number,
    ruleId: finding.rule_id || undefined,
    agent: finding.rule_id?.startsWith('AI_') ? 'AI Reviewer' : 'Deterministic Rule Engine',
    confidence: finding.confidence ?? 0,
    status: normalizeFindingStatus(finding.status),
  };
}

export function toDiffFile(file: ApiChangedFile): DiffFile {
  return {
    id: String(file.id),
    path: file.filename,
    additions: file.additions,
    deletions: file.deletions,
    lines: parseUnifiedPatch(file.patch),
  };
}

function parseUnifiedPatch(patch: string | null): DiffLine[] {
  if (!patch) return [];
  const lines: DiffLine[] = [];
  let oldLine = 0;
  let newLine = 0;
  for (const line of patch.split('\n')) {
    const hunk = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
    if (hunk) {
      oldLine = Number(hunk[1]);
      newLine = Number(hunk[2]);
      continue;
    }
    if (line.startsWith('+++') || line.startsWith('---') || line.startsWith('\\')) continue;
    if (line.startsWith('+')) {
      lines.push({ type: 'added', newLineNumber: newLine++, content: line.slice(1) });
    } else if (line.startsWith('-')) {
      lines.push({ type: 'removed', oldLineNumber: oldLine++, content: line.slice(1) });
    } else {
      lines.push({ type: 'context', oldLineNumber: oldLine++, newLineNumber: newLine++, content: line.startsWith(' ') ? line.slice(1) : line });
    }
  }
  return lines;
}

export function toAnalysisStageData(analysis: ApiAnalysisRun): AnalysisStage[] {
  const status = normalizeAnalysisStatus(analysis.status);
  const stages: AnalysisStage[] = [
    { id: 'queued', label: 'Queued', status: 'completed', progress: 100, detail: 'Request accepted' },
    { id: 'loading-sync', label: 'Loading synchronized data', status: status === 'queued' ? 'pending' : 'completed', progress: status === 'queued' ? 20 : 100, detail: 'Loading persisted repository, PR, and diff data' },
    {
      id: 'validating-diffs',
      label: 'Validating diffs',
      status: status === 'queued' ? 'pending' : 'completed',
      progress: status === 'queued' ? 20 : 100,
      detail: status === 'queued' ? 'Waiting to validate synchronized patches' : 'Persisted patches are ready',
    },
    {
      id: 'building-context',
      label: 'Building context',
      status: status === 'running' ? 'running' : status === 'completed' ? 'completed' : 'pending',
      progress: status === 'running' ? 70 : status === 'completed' ? 100 : 30,
      detail: status === 'running' ? 'Preparing deterministic PR context' : 'Context preparation pending',
    },
    {
      id: 'preparation-complete',
      label: 'Preparation complete',
      status: status === 'completed' ? 'completed' : 'pending',
      progress: status === 'completed' ? 100 : 45,
      detail: status === 'completed' ? 'Deterministic rule-based review finished' : 'Preparing synchronized diff context',
    },
  ];

  return stages;
}
