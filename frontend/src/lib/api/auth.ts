import client, { apiBaseUrl } from './client';
import type { ApiUser } from './types';

/** Navigates the whole browser to GitHub's login flow - not an API call
 * the axios client can make, since it ends in a cross-site redirect
 * sequence (GitHub -> our callback -> back here) that only works as a
 * real page navigation. */
export function githubLoginUrl(): string {
  return `${apiBaseUrl}/api/v1/auth/github/login`;
}

export async function getCurrentUser(): Promise<ApiUser> {
  const response = await client.get<ApiUser>('/auth/me');
  return response.data;
}

export async function logout(): Promise<void> {
  await client.post('/auth/logout');
}
