"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { listRepositories, createRepository, Repository as RepoType } from '../../lib/api/repositories';
import Shell from '../../components/layout/Shell';
import Button from '../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';

export default function RepositoriesPage() {
  const [repos, setRepos] = useState<RepoType[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    full_name: '',
    url: '',
    description: '',
    default_branch: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetch = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listRepositories();
      setRepos(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to load repositories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await createRepository({
        name: form.name,
        full_name: form.full_name || undefined,
        url: form.url,
        description: form.description || undefined,
        default_branch: form.default_branch || undefined,
      });
      setForm({ name: '', full_name: '', url: '', description: '', default_branch: '' });
      await fetch();
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to create repository');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Shell title="Repositories" subtitle="Connected sources and import state">
      <section className="mb-8">
        <Card>
          <CardHeader>
            <CardTitle>Add Repository</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-sm text-gray-300">Name</label>
                <input name="name" value={form.name} onChange={handleChange} required className="mt-1 w-full rounded-md border border-white/10 bg-transparent p-2 text-sm text-[var(--aegis-text)]" />
              </div>
              <div>
                <label className="block text-sm text-gray-300">Full name</label>
                <input name="full_name" value={form.full_name} onChange={handleChange} className="mt-1 w-full rounded-md border border-white/10 bg-transparent p-2 text-sm text-[var(--aegis-text)]" />
              </div>
              <div>
                <label className="block text-sm text-gray-300">URL</label>
                <input name="url" value={form.url} onChange={handleChange} required className="mt-1 w-full rounded-md border border-white/10 bg-transparent p-2 text-sm text-[var(--aegis-text)]" />
              </div>
              <div>
                <label className="block text-sm text-gray-300">Default branch</label>
                <input name="default_branch" value={form.default_branch} onChange={handleChange} className="mt-1 w-full rounded-md border border-white/10 bg-transparent p-2 text-sm text-[var(--aegis-text)]" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm text-gray-300">Description</label>
                <textarea name="description" value={form.description} onChange={handleChange} className="mt-1 w-full rounded-md border border-white/10 bg-transparent p-2 text-sm text-[var(--aegis-text)]" />
              </div>
              <div className="md:col-span-2 flex items-center justify-end">
                <Button type="submit" disabled={submitting} size="sm">
                  {submitting ? 'Adding...' : 'Add Repository'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        {error && <div className="mt-2 text-red-400">{error}</div>}
      </section>

      <section>
        {loading && <div>Loading...</div>}
        {!loading && repos && repos.length === 0 && <div>No repositories yet.</div>}
        {!loading && repos && repos.length > 0 && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {repos.map((r) => (
              <Link key={r.id} href={`/repositories/${r.id}`}>
                <Card className="h-full">
                  <CardContent className="space-y-2 p-6">
                    <h3 className="text-lg font-semibold">{r.name}</h3>
                    <div className="text-sm text-gray-400">{r.full_name || r.owner}</div>
                    <p className="text-sm text-gray-300">{r.description}</p>
                    <div className="pt-2 text-xs text-gray-500">Default branch: {r.default_branch || 'main'}</div>
                    <div className="text-xs text-gray-500">Status: {r.status || 'unknown'}</div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
        {!loading && error && <div className="text-red-400">{error}</div>}
      </section>
    </Shell>
  );
}
