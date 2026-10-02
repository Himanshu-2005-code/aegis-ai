import axios from 'axios';

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/$/, '');

const client = axios.create({
  baseURL: `${apiBaseUrl}/api/v1`,
  timeout: 10000,
  // The session cookie set by /auth/github/callback is httpOnly, and the
  // frontend (localhost:3000) and backend (localhost:8000) are different
  // origins in dev - without this, the browser never sends it back on
  // subsequent requests, so every call would look logged-out.
  withCredentials: true,
});

export { apiBaseUrl };
export default client;
