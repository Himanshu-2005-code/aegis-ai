import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import Button from './Button';
import Dropdown from './Dropdown';

describe('Dropdown', () => {
  it('is closed by default and opens when the trigger is clicked', () => {
    render(<Dropdown trigger="Menu" items={[{ label: 'Item one' }]} />);

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));

    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('toggles closed when the trigger is clicked again', () => {
    render(<Dropdown trigger="Menu" items={[{ label: 'Item one' }]} />);

    const trigger = screen.getByRole('button', { name: 'Menu' });
    fireEvent.click(trigger);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.click(trigger);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('closes when clicking outside the dropdown', () => {
    render(
      <div>
        <Dropdown trigger="Menu" items={[{ label: 'Item one' }]} />
        <button>Outside</button>
      </div>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole('button', { name: 'Outside' }));

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('closes on Escape', () => {
    render(<Dropdown trigger="Menu" items={[{ label: 'Item one' }]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('calls onSelect and closes the menu when a plain item is clicked', () => {
    const onSelect = vi.fn();
    render(<Dropdown trigger="Menu" items={[{ label: 'Do the thing', onSelect }]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Do the thing' }));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('renders an external link item with target=_blank and an indicator', () => {
    render(
      <Dropdown
        trigger="Menu"
        items={[{ label: 'Open in GitHub', href: 'https://github.com/octocat/hello-world', external: true }]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));

    const link = screen.getByRole('menuitem', { name: /Open in GitHub/ });
    expect(link).toHaveAttribute('href', 'https://github.com/octocat/hello-world');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('renders a disabled item that cannot be activated', () => {
    const onSelect = vi.fn();
    render(<Dropdown trigger="Menu" items={[{ label: 'Unavailable', onSelect, disabled: true }]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));

    const item = screen.getByRole('menuitem', { name: 'Unavailable' });
    expect(item).toBeDisabled();
    fireEvent.click(item);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('wraps a non-button trigger (e.g. an icon span) in its own focusable button', () => {
    render(<Dropdown trigger={<span aria-label="actions-icon">⋯</span>} items={[{ label: 'Item one' }]} />);

    // The trigger text/icon is wrapped in a real <button>, not left as a
    // bare unfocusable span.
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('clones toggle props onto a <Button>-shaped trigger instead of double-nesting buttons', () => {
    render(<Dropdown trigger={<Button>Workspace</Button>} items={[{ label: 'Item one' }]} />);

    // Exactly one button in the DOM for the trigger - not a <button> wrapping
    // another <button>, which would be invalid HTML.
    expect(screen.getAllByRole('button', { name: 'Workspace' })).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Workspace' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });
});
