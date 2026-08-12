"use client";

import React, { useEffect, useState } from 'react';
import { getRepository } from '../../../lib/api/repositories';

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
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <header className="mb-6">
          <h1 className="text-2xl font-semibold">Repository {repo ? repo.name : params.id}</h1>
        </header>

        <section className="grid grid-cols-12 gap-6">
          <div className="col-span-8">
            <div className="p-6 bg-aegis-surface2 rounded-lg">Pull Requests</div>
            <div className="mt-4">
              {/* Placeholder for future PR list and AI analysis */}
              {loading && <div>Loading repository...</div>}
              {error && <div className="text-red-400">{error}</div>}
              {!loading && repo && (
                <div className="p-4 bg-aegis-surface rounded-md">
                  <div className="text-sm text-gray-300">Full name: {repo.full_name || repo.owner}</div>
                  <div className="text-sm text-gray-300">URL: <a href={repo.url} className="text-aegis-accent">{repo.url}</a></div>
                  <div className="text-sm text-gray-300">Default branch: {repo.default_branch || 'main'}</div>
                  <p className="mt-3 text-gray-300">{repo.description}</p>
                </div>
              )}
            </div>
          </div>
          <aside className="col-span-4">
            <div className="p-6 bg-aegis-surface2 rounded-lg">
              <h3 className="font-semibold">AI Analysis</h3>
              <p className="mt-2 text-sm text-gray-300">AI analysis will be available in the next development stage. The system will run analysis agents against pull requests and changed files, producing findings with severity, confidence and evidence.</p>
            </div>
          </aside>
        </section>
      </div>
    </div>
  );
}
