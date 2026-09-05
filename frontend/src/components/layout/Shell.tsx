"use client";

import React, { ReactNode, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import Button from '../ui/Button';
import { Card, CardContent, CardDescription, CardTitle } from '../ui/Card';
import Dropdown from '../ui/Dropdown';
import { apiBaseUrl } from '../../lib/api/client';

type ShellProps = {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  headerActions?: ReactNode;
};

type NavItem = {
  label: string;
  href: string;
};

const NAV_ITEMS: NavItem[] = [
  { label: 'Overview / Dashboard', href: '/dashboard' },
  { label: 'Repositories', href: '/repositories' },
  { label: 'Pull Requests', href: '/pull-requests' },
  { label: 'Import Repository', href: '/import' },
];

function joinClasses(...classes: Array<string | undefined | false>): string {
  return classes.filter(Boolean).join(' ');
}

function isRouteActive(pathname: string, href: string): boolean {
  if (href === '/dashboard') {
    return pathname === '/dashboard';
  }
  if (href === '/pull-requests' && pathname.includes('/pulls/')) {
    return true;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Shell({ children, title, subtitle, headerActions }: ShellProps) {
  const pathname = usePathname();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const activeItem = useMemo(
    () => NAV_ITEMS.find((item) => isRouteActive(pathname, item.href)),
    [pathname]
  );

  return (
    <div className="min-h-screen bg-[var(--aegis-bg)] text-[var(--aegis-text)]">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-72 shrink-0 border-r border-white/10 bg-[var(--aegis-surface)]/95 px-5 py-6 lg:flex lg:flex-col">
          <Link
            href="/"
            className="mb-8 flex items-center gap-3 rounded-[var(--radius-md)] border border-white/10 bg-white/[0.02] px-3 py-2 transition-colors hover:border-white/20"
          >
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--aegis-accent)] shadow-[0_0_18px_-3px_var(--aegis-glow)]" />
            <span className="text-sm font-semibold tracking-[0.08em] text-[var(--aegis-text)]">AEGIS</span>
          </Link>

          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={joinClasses(
                    'rounded-[var(--radius-sm)] px-3 py-2 text-sm transition-all duration-150',
                    isActive
                      ? 'border border-white/15 bg-white/[0.07] text-white shadow-[0_0_20px_-14px_var(--aegis-glow)]'
                      : 'border border-transparent text-[var(--aegis-muted)] hover:border-white/10 hover:bg-white/[0.04] hover:text-[var(--aegis-text)]'
                  )}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto pt-6">
            <Card className="bg-white/[0.02]">
              <CardContent className="space-y-2 px-4 py-4">
                <CardTitle className="text-sm">System Status</CardTitle>
                <CardDescription className="text-xs">
                  <span className="inline-flex items-center gap-2">
                    <span className="inline-block h-2 w-2 rounded-full bg-[var(--aegis-accent)]" />
                    Frontend shell active
                  </span>
                </CardDescription>
                <p className="text-xs text-[var(--aegis-muted)]">Route: {activeItem?.label || 'Landing'}</p>
              </CardContent>
            </Card>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-white/10 bg-[var(--aegis-surface)]/80 px-4 py-3 backdrop-blur md:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Button
                  variant="icon"
                  size="sm"
                  className="lg:hidden"
                  aria-label="Toggle navigation"
                  aria-expanded={isMobileNavOpen}
                  onClick={() => setIsMobileNavOpen((prev) => !prev)}
                >
                  <svg
                    aria-hidden="true"
                    focusable="false"
                    viewBox="0 0 24 24"
                    className="h-4 w-4"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                  </svg>
                </Button>
                <div>
                  <p className="text-xs uppercase tracking-[0.12em] text-[var(--aegis-muted)]">Aegis Platform</p>
                  <h1 className="text-base font-semibold">{title || activeItem?.label || 'Aegis'}</h1>
                  {subtitle ? <p className="text-xs text-[var(--aegis-muted)]">{subtitle}</p> : null}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {headerActions}
                <Dropdown
                  trigger={
                    <Button variant="secondary" size="sm">
                      Workspace
                      <svg
                        aria-hidden="true"
                        focusable="false"
                        viewBox="0 0 24 24"
                        className="ml-1.5 h-3 w-3"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </Button>
                  }
                  items={[
                    { label: 'API Reference', href: `${apiBaseUrl}/docs`, external: true },
                    { label: 'Backend Health Check', href: `${apiBaseUrl}/api/v1/health`, external: true },
                  ]}
                />
              </div>
            </div>
          </header>

          {isMobileNavOpen ? (
            <div className="border-b border-white/10 bg-[var(--aegis-surface)] px-4 py-3 lg:hidden">
              <nav className="grid gap-2">
                {NAV_ITEMS.map((item) => {
                  const isActive = isRouteActive(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsMobileNavOpen(false)}
                      className={joinClasses(
                        'rounded-[var(--radius-sm)] px-3 py-2 text-sm transition-all duration-150',
                        isActive
                          ? 'border border-white/15 bg-white/[0.07] text-white'
                          : 'border border-transparent text-[var(--aegis-muted)] hover:border-white/10 hover:bg-white/[0.04] hover:text-[var(--aegis-text)]'
                      )}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
          ) : null}

          <main className="flex-1 px-4 py-6 md:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
