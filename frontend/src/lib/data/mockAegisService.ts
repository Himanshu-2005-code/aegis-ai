import {
  mockAgentActivity,
  mockAnalysisStages,
  mockDiffFiles,
  mockFindings,
  mockPullRequests,
  mockRepositories,
  mockTimelineEvents,
} from '../../data/mock/aegisData';
import type {
  AgentActivity,
  AnalysisStage,
  DiffFile,
  Finding,
  PullRequestSummary,
  RepositorySummary,
  TimelineEvent,
} from '../../types/domain';

export function listMockRepositories(): RepositorySummary[] {
  return mockRepositories;
}

export function getMockRepositoryById(id: number): RepositorySummary | undefined {
  return mockRepositories.find((repo) => repo.id === id);
}

export function listMockPullRequests(): PullRequestSummary[] {
  return mockPullRequests;
}

export function listMockPullRequestsByRepository(repositoryId: number): PullRequestSummary[] {
  return mockPullRequests.filter((pr) => pr.repositoryId === repositoryId);
}

export function getMockPullRequest(
  repositoryId: number,
  number: number
): PullRequestSummary | undefined {
  return mockPullRequests.find((pr) => pr.repositoryId === repositoryId && pr.number === number);
}

export function listMockFindingsByPullRequest(prId: number): Finding[] {
  return mockFindings.filter((finding) => finding.prId === prId);
}

export function listMockAgentActivity(): AgentActivity[] {
  return mockAgentActivity;
}

export function listMockTimelineEvents(): TimelineEvent[] {
  return mockTimelineEvents;
}

export function listMockAnalysisStages(): AnalysisStage[] {
  return mockAnalysisStages;
}

export function listMockDiffFiles(): DiffFile[] {
  return mockDiffFiles;
}

export function getRepositoryCounts() {
  const repositories = mockRepositories.length;
  const pullRequests = mockPullRequests.length;
  const findings = mockFindings.length;
  const activeAgents = mockAgentActivity.filter((agent) => agent.status === 'running').length;

  return {
    repositories,
    pullRequests,
    findings,
    activeAgents,
  };
}
