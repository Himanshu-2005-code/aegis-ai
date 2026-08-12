import React, { ReactNode } from 'react';
import Link from 'next/link';

export default function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex">
      <aside className="w-72 p-6 bg-aegis-surface2 border-r border-white/6">
        <div className="mb-8">
          <Link href="/" className="text-xl font-semibold">Aegis</Link>
        </div>
        <nav className="flex flex-col gap-3 text-gray-300">
          <Link href="/app/dashboard" className="px-3 py-2 rounded hover:bg-white/2">Dashboard</Link>
          <Link href="/app/repositories" className="px-3 py-2 rounded hover:bg-white/2">Repositories</Link>
          <Link href="/app/analysis" className="px-3 py-2 rounded hover:bg-white/2">Analysis</Link>
          <Link href="/app/settings" className="px-3 py-2 rounded hover:bg-white/2">Settings</Link>
        </nav>
      </aside>
      <main className="flex-1 p-6 bg-transparent">{children}</main>
    </div>
  );
}
