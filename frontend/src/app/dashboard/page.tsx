import Link from 'next/link';

export default function DashboardPage() {
  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        <header className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-semibold">Workspace Dashboard</h1>
          <div className="flex gap-4">
            <Link href="/app/import" className="px-4 py-2 bg-aegis-accent text-black rounded">Import Repo</Link>
          </div>
        </header>

        <section className="grid grid-cols-12 gap-6">
          <div className="col-span-8">
            <div className="p-6 bg-aegis-surface2 rounded-lg border border-white/6">Recent Pull Requests (placeholder)</div>
            <div className="mt-6 p-6 bg-aegis-surface2 rounded-lg border border-white/6">AI Activity (placeholder)</div>
          </div>
          <aside className="col-span-4">
            <div className="p-6 bg-aegis-surface2 rounded-lg border border-white/6">Repositories Summary (placeholder)</div>
            <div className="mt-6 p-6 bg-aegis-surface2 rounded-lg border border-white/6">Findings Summary (placeholder)</div>
          </aside>
        </section>
      </div>
    </div>
  );
}
