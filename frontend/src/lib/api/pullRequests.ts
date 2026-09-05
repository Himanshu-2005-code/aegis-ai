import client from './client';

import type {
  ApiAnalysisComparison,
  ApiAnalysisContext,
  ApiAnalysisRun,
  ApiFinding,
  ApiFindingUpdate,
  ApiGitHubReviewPublish,
  ApiPullRequest,
  ApiPullRequestCreate,
  ApiPullRequestDiff,
} from './types';

export async function listPullRequests(repositoryId: number): Promise<ApiPullRequest[]> {
  const response = await client.get<ApiPullRequest[]>(`/repositories/${repositoryId}/pulls`);
  return response.data;
}

export async function getPullRequest(repositoryId: number, pullNumber: number): Promise<ApiPullRequest> {
  const response = await client.get<ApiPullRequest>(`/repositories/${repositoryId}/pulls/${pullNumber}`);
  return response.data;
}

export async function createPullRequest(
  repositoryId: number,
  payload: ApiPullRequestCreate,
): Promise<ApiPullRequest> {
  const response = await client.post<ApiPullRequest>(`/repositories/${repositoryId}/pulls`, payload);
  return response.data;
}

export async function createAnalysisRun(pullRequestId: number): Promise<ApiAnalysisRun> {
  const response = await client.post<ApiAnalysisRun>(`/pulls/${pullRequestId}/analysis`);
  return response.data;
}

export async function listAnalysisRunsForPullRequest(pullRequestId: number): Promise<ApiAnalysisRun[]> {
  const response = await client.get<ApiAnalysisRun[]>(`/pulls/${pullRequestId}/analysis`);
  return response.data;
}

export async function getAnalysisRun(analysisId: number): Promise<ApiAnalysisRun> {
  const response = await client.get<ApiAnalysisRun>(`/analysis/${analysisId}`);
  return response.data;
}

export async function listFindingsForPullRequest(pullRequestId: number): Promise<ApiFinding[]> {
  const response = await client.get<ApiFinding[]>(`/pulls/${pullRequestId}/findings`);
  return response.data;
}

export async function getAnalysisContext(analysisId: number): Promise<ApiAnalysisContext> {
  const response = await client.get<ApiAnalysisContext>(`/analysis/${analysisId}/context`);
  return response.data;
}

export async function getPullRequestDiff(pullRequestId: number): Promise<ApiPullRequestDiff> {
  const response = await client.get<ApiPullRequestDiff>(`/pulls/${pullRequestId}/diff`);
  return response.data;
}

export async function publishAnalysisReview(analysisId: number): Promise<ApiGitHubReviewPublish> {
  const response = await client.post<ApiGitHubReviewPublish>(`/analysis/${analysisId}/publish`);
  return response.data;
}

export async function compareAnalysisRuns(
  analysisId: number,
  baselineId: number,
): Promise<ApiAnalysisComparison> {
  const response = await client.get<ApiAnalysisComparison>(`/analysis/${analysisId}/compare/${baselineId}`);
  return response.data;
}

export async function updateFindingStatus(
  findingId: number,
  payload: ApiFindingUpdate,
): Promise<ApiFinding> {
  const response = await client.patch<ApiFinding>(`/findings/${findingId}`, payload);
  return response.data;
}
