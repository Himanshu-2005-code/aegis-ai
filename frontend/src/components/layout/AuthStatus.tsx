'use client';

import React, { useEffect, useState } from 'react';

import Button from '../ui/Button';
import Dropdown from '../ui/Dropdown';
import { getCurrentUser, githubLoginUrl, logout } from '../../lib/api/auth';
import type { ApiUser } from '../../lib/api/types';

type AuthState = 'loading' | 'logged-out' | 'logged-in';

export default function AuthStatus() {
  const [state, setState] = useState<AuthState>('loading');
  const [user, setUser] = useState<ApiUser | null>(null);

  useEffect(() => {
    let isMounted = true;

    getCurrentUser()
      .then((apiUser) => {
        if (!isMounted) return;
        setUser(apiUser);
        setState('logged-in');
      })
      .catch(() => {
        // Not authenticated (401) or the backend is unreachable - either
        // way, the only real action available is "log in", so both cases
        // get the same UI rather than a misleading error on every page.
        if (!isMounted) return;
        setState('logged-out');
      });

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleLogout() {
    try {
      await logout();
    } catch {
      // The cookie may already be gone server-side (expired) - either
      // way, drop to the logged-out view locally rather than leaving the
      // user stuck on a logout button that just failed silently.
    } finally {
      setUser(null);
      setState('logged-out');
    }
  }

  if (state === 'loading') {
    return <div className="h-9 w-24" aria-hidden="true" />;
  }

  if (state === 'logged-out') {
    return (
      <a href={githubLoginUrl()}>
        <Button size="sm">Log in with GitHub</Button>
      </a>
    );
  }

  return (
    <Dropdown
      trigger={
        <Button variant="secondary" size="sm">
          {user?.avatar_url ? (
            <img
              src={user.avatar_url}
              alt=""
              aria-hidden="true"
              className="mr-2 h-5 w-5 rounded-full"
            />
          ) : null}
          {user?.username}
        </Button>
      }
      items={[
        { label: `${user?.credits_balance ?? 0} credits`, disabled: true },
        { label: 'Log out', onSelect: handleLogout },
      ]}
    />
  );
}
