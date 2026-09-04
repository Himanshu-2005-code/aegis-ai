import axios from 'axios';

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/$/, '');

const client = axios.create({
  baseURL: `${apiBaseUrl}/api/v1`,
  timeout: 10000,
});

export { apiBaseUrl };
export default client;
