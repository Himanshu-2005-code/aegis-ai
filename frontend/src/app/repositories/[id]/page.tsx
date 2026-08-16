"use client";

import React, { useEffect, useState } from 'react';
import { getRepository } from '../../../lib/api/repositories';
import Shell from '../../../components/layout/Shell';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/Card';

export default function RepositoryPage({ params }: any) {
  const repoId = parseInt(params.id || '1', 10);
  const [repo, setRepo] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const fetch = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getRepository(repoId);
        if (mounted) setRepo(data);
      } catch (err: any) {
        setError(err?.response?.data?.detail || err?.message || 'Failed to load repository');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetch();
    return () => { mounted = false; };
  }, [repoId]);

  return (
    <Shell
      title={repo ? repo.name : `Repository ${params.id}`}
      subtitle="Repository details, pull requests and analysis readiness"
    >
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle>Pull Requests</CardTitle>
            </CardHeader>
            <CardContent>
              {loading && <div>Loading repository...</div>}
              {error && <div className="text-red-400">{error}</div>}
              {!loading && repo && (
                <div className="rounded-md bg-[var(--aegis-surface)] p-4">
                  <div className="text-sm text-gray-300">Full name: {repo.full_name || repo.owner}</div>
                  <div className="text-sm text-gray-300">
                    URL:{' '}
                    <a href={repo.url} className="text-aegis-accent">
                      {repo.url}
                    </a>
                  </div>
                  <div className="text-sm text-gray-300">Default branch: {repo.default_branch || 'main'}</div>
                  <p className="mt-3 text-gray-300">{repo.description}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        <aside className="xl:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>AI Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-300">
                AI analysis will be available in the next development stage. The system will run analysis agents against pull requests and changed files, producing findings with severity, confidence and evidence.
              </p>
            </CardContent>
          </Card>
        </aside>
      </section>
    </Shell>
  );
}
