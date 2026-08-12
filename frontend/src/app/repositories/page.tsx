"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { listRepositories, createRepository, Repository as RepoType } from '../../lib/api/repositories';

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
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        <header className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-semibold">Repositories</h1>
        </header>

        <section className="mb-8">
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4 bg-aegis-surface2 p-6 rounded-md border border-white/6">
            <div>
              <label className="block text-sm text-gray-300">Name</label>
              <input name="name" value={form.name} onChange={handleChange} required className="w-full mt-1 p-2 rounded bg-transparent border border-white/6" />
            </div>
            <div>
              <label className="block text-sm text-gray-300">Full name</label>
              <input name="full_name" value={form.full_name} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-transparent border border-white/6" />
            </div>

            <div>
              <label className="block text-sm text-gray-300">URL</label>
              <input name="url" value={form.url} onChange={handleChange} required className="w-full mt-1 p-2 rounded bg-transparent border border-white/6" />
            </div>

            <div>
              <label className="block text-sm text-gray-300">Default branch</label>
              <input name="default_branch" value={form.default_branch} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-transparent border border-white/6" />
            </div>

            <div className="col-span-2">
              <label className="block text-sm text-gray-300">Description</label>
              <textarea name="description" value={form.description} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-transparent border border-white/6" />
            </div>

            <div className="col-span-2 flex items-center justify-end">
              <button type="submit" disabled={submitting} className="px-4 py-2 bg-aegis-accent text-black rounded">{submitting ? 'Adding...' : 'Add Repository'}</button>
            </div>
          </form>
          {error && <div className="mt-2 text-red-400">{error}</div>}
        </section>

        <section>
          {loading && <div>Loading...</div>}
          {!loading && repos && repos.length === 0 && <div>No repositories yet.</div>}
          {!loading && repos && repos.length > 0 && (
            <div className="grid grid-cols-3 gap-6">
              {repos.map((r) => (
                <Link key={r.id} href={`/repositories/${r.id}`} className="p-6 bg-aegis-surface2 rounded-lg border border-white/6 hover:shadow">
                  <h3 className="font-semibold text-lg">{r.name}</h3>
                  <div className="text-sm text-gray-400">{r.full_name || r.owner}</div>
                  <p className="mt-2 text-sm text-gray-300">{r.description}</p>
                  <div className="mt-3 text-xs text-gray-500">Default branch: {r.default_branch || 'main'}</div>
                  <div className="mt-1 text-xs text-gray-500">Status: {r.status || 'unknown'}</div>
                </Link>
              ))}
            </div>
          )}
          {!loading && error && <div className="text-red-400">{error}</div>}
        </section>
      </div>
    </div>
  );
}
