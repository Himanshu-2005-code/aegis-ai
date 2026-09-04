import client from './client';

import type { ApiHealthResponse } from './types';

export async function checkApiHealth(): Promise<ApiHealthResponse> {
  const response = await client.get<ApiHealthResponse>('/health');
  return response.data;
}
