import client from './client';

import type { ApiRepository, ApiRepositoryCreate, ApiRepositorySync } from './types';

export type RepositoryCreate = ApiRepositoryCreate;
export type Repository = ApiRepository;

export async function listRepositories(): Promise<Repository[]> {
  const response = await client.get<Repository[]>('/repositories');
  return response.data;
}

export async function getRepository(repositoryId: number): Promise<Repository> {
  const response = await client.get<Repository>(`/repositories/${repositoryId}`);
  return response.data;
}

export async function createRepository(data: RepositoryCreate): Promise<Repository> {
  const response = await client.post<Repository>('/repositories', data);
  return response.data;
}

export async function importGitHubRepository(owner: string, name: string): Promise<Repository> {
  const response = await client.post<Repository>(`/github/repositories/${owner}/${name}/import`);
  return response.data;
}

export async function synchronizeRepository(repositoryId: number): Promise<ApiRepositorySync> {
  const response = await client.post<ApiRepositorySync>(`/repositories/${repositoryId}/sync`);
  return response.data;
}
