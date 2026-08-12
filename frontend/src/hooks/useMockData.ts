import { mockRepositories } from '../../mock/repositories';
import { mockPullRequests } from '../../mock/pullRequests';

export function useMockRepositories() {
  return { data: mockRepositories };
}

export function useMockPullRequests(repoId: number) {
  return { data: mockPullRequests.filter((p) => p.repository_id === repoId) };
}
