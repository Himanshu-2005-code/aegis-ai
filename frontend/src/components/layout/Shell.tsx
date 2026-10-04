"use client";

import React, { ReactNode, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import AuthStatus from './AuthStatus';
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
  { label: 'Billing', href: '/billing' },
];

function AegisMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 32 32" className={className} fill="none">
      <path d="M16 2 4 7v8c0 7.2 5.1 12.9 12 15 6.9-2.1 12-7.8 12-15V7L16 2Z" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 9v14M9 16h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
      <circle cx="16" cy="16" r="4" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function joinClasses(...classes: Array<string | undefined | false>): string {
  return classes.filter(Boolean).join(' ');
}

function isRouteActive(pathname: string, href: string): boolean {
  if (href === '/dashboard') {
    return pathname === '/dashboard';
  }
  // A PR detail page lives under /repositories/[id]/pulls/, but it belongs
  // to the Pull Requests section, not Repositories.
  if (pathname.includes('/pulls/')) {
    return href === '/pull-requests';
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
        <aside className="relative hidden w-72 shrink-0 border-r border-paper/10 bg-aegis-surface/95 px-5 py-6 lg:flex lg:flex-col">
          <div aria-hidden="true" className="aegis-grid pointer-events-none absolute inset-0 opacity-40" />
          <Link
            href="/"
            className="hud-frame group relative mb-8 flex items-center gap-3 border border-paper/10 bg-paper/[0.02] px-3 py-3 transition-colors hover:border-aegis-accent/40"
          >
            <AegisMark className="h-8 w-8 text-[var(--aegis-accent)] transition-transform duration-300 group-hover:rotate-12" />
            <span className="leading-none">
              <span className="hud-title block text-3xl text-[var(--aegis-text)]">Aegis</span>
              <span className="hud-label block">Tactical Review Ops</span>
            </span>
          </Link>

          <p className="hud-label relative mb-2 px-1">// Loadout</p>
          <nav className="stagger relative flex flex-col gap-1">
            {NAV_ITEMS.map((item, index) => {
              const isActive = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={joinClasses(
                    'group relative flex items-center gap-3 overflow-hidden px-3 py-2.5 text-sm font-semibold uppercase tracking-[0.06em] transition-all duration-150',
                    isActive
                      ? 'border border-aegis-accent/50 bg-gradient-to-r from-aegis-accent/20 to-transparent text-paper'
                      : 'border border-transparent text-[var(--aegis-muted)] hover:border-paper/10 hover:bg-paper/[0.04] hover:pl-4 hover:text-[var(--aegis-text)]'
                  )}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span
                    aria-hidden="true"
                    className={joinClasses(
                      'absolute inset-y-0 left-0 w-1 transition-colors',
                      isActive ? 'bg-[var(--aegis-accent)]' : 'bg-transparent group-hover:bg-paper/30'
                    )}
                  />
                  <span
                    aria-hidden="true"
                    className={joinClasses(
                      'font-mono text-[10px]',
                      isActive ? 'text-[var(--aegis-accent)]' : 'text-paper/30'
                    )}
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="relative mt-auto pt-6">
            <Card className="overflow-hidden">
              <CardContent className="space-y-3 px-4 py-4">
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-aegis-radar/40">
                    <span className="absolute inset-[30%] rounded-full border border-aegis-radar/30" />
                    <span className="animate-radar absolute inset-0 bg-[conic-gradient(from_0deg,rgba(125,255,106,0.55),transparent_30%)]" />
                  </span>
                  <div>
                    <CardTitle className="text-sm">System Status</CardTitle>
                    <CardDescription className="mt-0 text-xs">
                      <span className="inline-flex items-center gap-2 font-mono uppercase tracking-[0.14em] text-[var(--aegis-radar)]">
                        <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--aegis-radar)] motion-reduce:animate-none" />
                        Online
                      </span>
                    </CardDescription>
                  </div>
                </div>
                <p className="hud-label">Zone: {activeItem?.label || 'Landing'}</p>
              </CardContent>
            </Card>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-paper/10 bg-aegis-surface/80 px-4 py-3 backdrop-blur md:px-6 lg:px-8">
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-aegis-accent/70 via-aegis-accent2/30 to-transparent" />
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
              <div className="flex min-w-0 items-center gap-3">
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
                <div className="min-w-0">
                  <p className="hud-label">
                    <span className="text-[var(--aegis-accent)]">&#9650;</span> Aegis Command
                  </p>
                  <h1 className="hud-title text-2xl">{title || activeItem?.label || 'Aegis'}</h1>
                  {subtitle ? <p className="hidden text-xs text-[var(--aegis-muted)] sm:block">{subtitle}</p> : null}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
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
                <AuthStatus />
              </div>
            </div>
          </header>

          {isMobileNavOpen ? (
            <div className="animate-rise border-b border-paper/10 bg-[var(--aegis-surface)] px-4 py-3 lg:hidden">
              <nav className="grid gap-2">
                {NAV_ITEMS.map((item) => {
                  const isActive = isRouteActive(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsMobileNavOpen(false)}
                      className={joinClasses(
                        'px-3 py-2 text-sm font-semibold uppercase tracking-[0.06em] transition-all duration-150',
                        isActive
                          ? 'border border-aegis-accent/50 bg-gradient-to-r from-aegis-accent/20 to-transparent text-paper'
                          : 'border border-transparent text-[var(--aegis-muted)] hover:border-paper/10 hover:bg-paper/[0.04] hover:text-[var(--aegis-text)]'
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

          <main className="animate-rise flex-1 px-4 py-6 md:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
