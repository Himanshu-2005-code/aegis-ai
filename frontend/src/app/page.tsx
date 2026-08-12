import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center p-8">
      <section className="max-w-6xl w-full">
        <div className="grid grid-cols-12 gap-8">
          <div className="col-span-7">
            <h1 className="text-5xl font-semibold mb-4">Aegis — AI-powered code review for engineering teams</h1>
            <p className="text-lg text-gray-300 mb-6">Automated code analysis, evidence-backed findings, and developer-grade insights.</p>

            <div className="flex gap-4">
              <Link href="/app/dashboard" className="px-6 py-3 bg-aegis-accent text-black rounded-md font-medium">Open Workspace</Link>
              <a href="#features" className="px-6 py-3 border border-gray-700 rounded-md text-gray-200">Learn more</a>
            </div>
          </div>
          <div className="col-span-5">
            <div className="h-80 bg-gradient-to-br from-[#071023] to-[#0b1220] rounded-xl border border-white/6 shadow-lg flex items-center justify-center">
              {/* Placeholder for 3D visual */}
              <div className="text-gray-400">3D canvas placeholder</div>
            </div>
          </div>
        </div>

        <section id="features" className="mt-14">
          <h2 className="text-2xl font-semibold mb-6">How Aegis helps teams</h2>
          <div className="grid grid-cols-3 gap-6">
            <div className="p-6 bg-aegis-surface2 rounded-lg border border-white/4">Automated PR analysis</div>
            <div className="p-6 bg-aegis-surface2 rounded-lg border border-white/4">Security & performance insights</div>
            <div className="p-6 bg-aegis-surface2 rounded-lg border border-white/4">Developer-friendly findings</div>
          </div>
        </section>
      </section>
    </main>
  );
}
