import { fireEvent, render, screen } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import Shell from './Shell';

vi.mock('next/navigation', () => ({
  usePathname: vi.fn(),
}));

const mockedUsePathname = vi.mocked(usePathname);

describe('Shell', () => {
  beforeEach(() => {
    mockedUsePathname.mockReset();
  });

  it('marks the Dashboard nav item active only on an exact /dashboard match', () => {
    mockedUsePathname.mockReturnValue('/dashboard');
    render(
      <Shell>
        <p>content</p>
      </Shell>,
    );

    expect(screen.getByRole('link', { name: /Overview \/ Dashboard/ })).toHaveAttribute('aria-current', 'page');
  });

  it('marks a PR detail route (/repositories/1/pulls/42) as the Pull Requests section, not Repositories', () => {
    mockedUsePathname.mockReturnValue('/repositories/1/pulls/42');
    render(
      <Shell>
        <p>content</p>
      </Shell>,
    );

    expect(screen.getByRole('link', { name: /Pull Requests/ })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: /^Repositories/ })).not.toHaveAttribute('aria-current');
  });

  it('marks Repositories active for a plain repository detail route', () => {
    mockedUsePathname.mockReturnValue('/repositories/1');
    render(
      <Shell>
        <p>content</p>
      </Shell>,
    );

    expect(screen.getByRole('link', { name: /^Repositories/ })).toHaveAttribute('aria-current', 'page');
  });

  it('falls back to the active nav item\'s label when no title prop is given', () => {
    mockedUsePathname.mockReturnValue('/repositories');
    render(
      <Shell>
        <p>content</p>
      </Shell>,
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Repositories');
  });

  it('prefers an explicit title prop over the derived nav label', () => {
    mockedUsePathname.mockReturnValue('/repositories');
    render(
      <Shell title="Custom Title">
        <p>content</p>
      </Shell>,
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Custom Title');
  });

  it('renders the page content', () => {
    mockedUsePathname.mockReturnValue('/dashboard');
    render(
      <Shell>
        <p>unique page content</p>
      </Shell>,
    );

    expect(screen.getByText('unique page content')).toBeInTheDocument();
  });

  it('toggles the mobile nav open and closed', () => {
    mockedUsePathname.mockReturnValue('/dashboard');
    render(
      <Shell>
        <p>content</p>
      </Shell>,
    );

    const toggle = screen.getByLabelText('Toggle navigation');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes the mobile nav after clicking one of its links', () => {
    mockedUsePathname.mockReturnValue('/dashboard');
    render(
      <Shell>
        <p>content</p>
      </Shell>,
    );

    fireEvent.click(screen.getByLabelText('Toggle navigation'));
    expect(screen.getByLabelText('Toggle navigation')).toHaveAttribute('aria-expanded', 'true');

    // Two links share the same accessible name now (desktop nav + the
    // revealed mobile nav) - the mobile one is the second.
    const repositoriesLinks = screen.getAllByRole('link', { name: /^Repositories/ });
    fireEvent.click(repositoriesLinks[repositoriesLinks.length - 1]);

    expect(screen.getByLabelText('Toggle navigation')).toHaveAttribute('aria-expanded', 'false');
  });
});
