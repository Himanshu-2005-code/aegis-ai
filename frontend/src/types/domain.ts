export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type AnalysisStatus = 'queued' | 'running' | 'completed' | 'failed';
export type PullRequestState = 'open' | 'merged' | 'closed';

export type RepositorySummary = {
  id: number;
  owner: string;
  name: string;
  fullName: string;
  description: string;
  language: string;
  status: 'healthy' | 'attention' | 'paused';
  pullRequestCount: number;
  latestActivityAt: string;
  defaultBranch: string;
  stars: number;
  openIssues: number;
  url: string;
};

export type PullRequestSummary = {
  id: number;
  repositoryId: number;
  repositoryFullName: string;
  number: number;
  title: string;
  state: PullRequestState;
  author: string;
  sourceBranch: string;
  targetBranch: string;
  changedFiles: number;
  additions: number;
  deletions: number;
  createdAt: string;
  updatedAt: string;
  analysisStatus: AnalysisStatus;
  findings: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
};

export type Finding = {
  id: string;
  prId: number;
  severity: Severity;
  category: 'bug' | 'security' | 'performance' | 'architecture' | 'quality';
  title: string;
  description: string;
  file: string;
  line: number;
  agent: string;
  confidence: number;
};

export type AgentActivity = {
  id: string;
  name: string;
  status: AnalysisStatus;
  progress: number;
  updatedAt: string;
};

export type TimelineEvent = {
  id: string;
  type: 'import' | 'analysis' | 'finding' | 'comment';
  title: string;
  detail: string;
  timestamp: string;
};
