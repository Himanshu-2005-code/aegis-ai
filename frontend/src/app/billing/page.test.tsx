import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getCurrentUser } from '../../lib/api/auth';
import { createCreditOrder, listCreditPackages, listCreditTransactions, verifyCreditPayment } from '../../lib/api/billing';
import { loadRazorpayCheckoutScript } from '../../lib/razorpay/loadCheckoutScript';
import type { ApiCreateOrderResponse, ApiCreditPackage, ApiCreditTransaction } from '../../lib/api/types';
import BillingPage from './page';

vi.mock('next/navigation', () => ({
  usePathname: () => '/billing',
}));

vi.mock('../../lib/api/auth', () => ({
  getCurrentUser: vi.fn().mockRejectedValue(new Error('not authenticated')),
  githubLoginUrl: () => 'http://localhost:8000/api/v1/auth/github/login',
}));

vi.mock('../../lib/api/billing', () => ({
  listCreditPackages: vi.fn(),
  createCreditOrder: vi.fn(),
  verifyCreditPayment: vi.fn(),
  listCreditTransactions: vi.fn(),
}));

vi.mock('../../lib/razorpay/loadCheckoutScript', () => ({
  loadRazorpayCheckoutScript: vi.fn(),
}));

const mockedGetCurrentUser = vi.mocked(getCurrentUser);
const mockedListCreditPackages = vi.mocked(listCreditPackages);
const mockedCreateCreditOrder = vi.mocked(createCreditOrder);
const mockedVerifyCreditPayment = vi.mocked(verifyCreditPayment);
const mockedListCreditTransactions = vi.mocked(listCreditTransactions);
const mockedLoadCheckoutScript = vi.mocked(loadRazorpayCheckoutScript);

function makePackage(overrides: Partial<ApiCreditPackage> = {}): ApiCreditPackage {
  return { id: 'starter', label: 'Starter', credits: 500, amount_paise: 50_000, ...overrides };
}

function makeOrder(overrides: Partial<ApiCreateOrderResponse> = {}): ApiCreateOrderResponse {
  return {
    id: 1,
    package_id: 'starter',
    credits: 500,
    amount_paise: 50_000,
    currency: 'INR',
    razorpay_order_id: 'order_abc123',
    razorpay_key_id: 'rzp_test_key',
    status: 'created',
    created_at: '2026-01-01T00:00:00Z',
    paid_at: null,
    ...overrides,
  };
}

function makeTransaction(overrides: Partial<ApiCreditTransaction> = {}): ApiCreditTransaction {
  return {
    id: 1,
    amount: 500,
    reason: 'purchase',
    reference: 'razorpay:pay_1',
    balance_after: 500,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('BillingPage', () => {
  let razorpayInstances: Array<{ options: Record<string, unknown>; open: ReturnType<typeof vi.fn> }>;

  beforeEach(() => {
    mockedGetCurrentUser.mockReset();
    mockedGetCurrentUser.mockRejectedValue(new Error('not authenticated'));
    mockedListCreditPackages.mockReset();
    mockedCreateCreditOrder.mockReset();
    mockedVerifyCreditPayment.mockReset();
    mockedListCreditTransactions.mockReset();
    mockedListCreditTransactions.mockResolvedValue([]);
    mockedLoadCheckoutScript.mockReset();
    mockedLoadCheckoutScript.mockResolvedValue(undefined);

    razorpayInstances = [];
    (window as unknown as { Razorpay: unknown }).Razorpay = vi.fn().mockImplementation(function (options: Record<string, unknown>) {
      const instance = { options, open: vi.fn() };
      razorpayInstances.push(instance);
      return instance;
    });
  });

  it('shows the real packages from the backend', async () => {
    mockedListCreditPackages.mockResolvedValueOnce([makePackage()]);

    render(<BillingPage />);

    await waitFor(() => expect(screen.getByText('Starter')).toBeInTheDocument());
    expect(screen.getByText('500 credits')).toBeInTheDocument();
    expect(screen.getByText('₹500')).toBeInTheDocument();
  });

  it('shows an honest error banner when packages fail to load', async () => {
    mockedListCreditPackages.mockRejectedValueOnce(new Error('network error'));

    render(<BillingPage />);

    await waitFor(() =>
      expect(screen.getByText('Unable to load credit packages from the backend. Try again in a moment.')).toBeInTheDocument(),
    );
  });

  it('opens Razorpay checkout with the real order details after clicking Buy', async () => {
    mockedListCreditPackages.mockResolvedValueOnce([makePackage()]);
    mockedCreateCreditOrder.mockResolvedValueOnce(makeOrder());

    render(<BillingPage />);

    await waitFor(() => expect(screen.getByText('Starter')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Buy' }));

    await waitFor(() => expect(razorpayInstances).toHaveLength(1));
    expect(razorpayInstances[0].options).toMatchObject({
      key: 'rzp_test_key',
      amount: 50_000,
      currency: 'INR',
      order_id: 'order_abc123',
    });
    expect(razorpayInstances[0].open).toHaveBeenCalledTimes(1);
  });

  it('verifies the payment and shows a success message once checkout completes', async () => {
    mockedListCreditPackages.mockResolvedValueOnce([makePackage()]);
    mockedCreateCreditOrder.mockResolvedValueOnce(makeOrder());
    mockedVerifyCreditPayment.mockResolvedValueOnce({
      id: 1,
      package_id: 'starter',
      credits: 500,
      amount_paise: 50_000,
      currency: 'INR',
      razorpay_order_id: 'order_abc123',
      status: 'paid',
      created_at: '2026-01-01T00:00:00Z',
      paid_at: '2026-01-01T00:05:00Z',
    });

    render(<BillingPage />);

    await waitFor(() => expect(screen.getByText('Starter')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Buy' }));
    await waitFor(() => expect(razorpayInstances).toHaveLength(1));

    const handler = razorpayInstances[0].options.handler as (response: unknown) => void;
    handler({ razorpay_order_id: 'order_abc123', razorpay_payment_id: 'pay_1', razorpay_signature: 'sig' });

    await waitFor(() =>
      expect(screen.getByText('500 credits added to your account. Reloading...')).toBeInTheDocument(),
    );
    expect(mockedVerifyCreditPayment).toHaveBeenCalledWith({
      razorpay_order_id: 'order_abc123',
      razorpay_payment_id: 'pay_1',
      razorpay_signature: 'sig',
    });
  });

  it('shows a login prompt when starting checkout 401s', async () => {
    mockedListCreditPackages.mockResolvedValueOnce([makePackage()]);
    mockedCreateCreditOrder.mockRejectedValueOnce({ isAxiosError: true, response: { status: 401 } });

    render(<BillingPage />);

    await waitFor(() => expect(screen.getByText('Starter')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Buy' }));

    await waitFor(() => expect(screen.getByText('Log in with GitHub to buy credits.')).toBeInTheDocument());
  });

  it('shows a configuration message when billing is not set up on the server', async () => {
    mockedListCreditPackages.mockResolvedValueOnce([makePackage()]);
    mockedCreateCreditOrder.mockRejectedValueOnce({ isAxiosError: true, response: { status: 503 } });

    render(<BillingPage />);

    await waitFor(() => expect(screen.getByText('Starter')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Buy' }));

    await waitFor(() => expect(screen.getByText('Billing is not configured on this server yet.')).toBeInTheDocument());
  });

  it('shows the real transaction history from the backend', async () => {
    mockedListCreditPackages.mockResolvedValueOnce([makePackage()]);
    mockedListCreditTransactions.mockResolvedValueOnce([
      makeTransaction({ id: 1, amount: 500, reason: 'purchase' }),
      makeTransaction({ id: 2, amount: -10, reason: 'analysis_run', reference: 'pull_request:1' }),
    ]);

    render(<BillingPage />);

    await waitFor(() => expect(screen.getByText('Purchase')).toBeInTheDocument());
    expect(screen.getByText('+500')).toBeInTheDocument();
    expect(screen.getByText('Analysis run')).toBeInTheDocument();
    expect(screen.getByText('-10')).toBeInTheDocument();
  });

  it('shows an empty state for a logged-out visitor with no transaction history', async () => {
    mockedListCreditPackages.mockResolvedValueOnce([makePackage()]);

    render(<BillingPage />);

    await waitFor(() => expect(screen.getByText('Log in with GitHub to see your credit history.')).toBeInTheDocument());
  });

  it('shows an empty state for a logged-in user with no transactions yet', async () => {
    mockedGetCurrentUser.mockReset();
    // AuthStatus (rendered inside Shell) also calls getCurrentUser() on its
    // own mount, independently of BillingPage's own call - a persistent
    // value covers both, where a *Once value would only satisfy the first.
    mockedGetCurrentUser.mockResolvedValue({
      id: 1,
      username: 'octocat',
      email: 'octocat@example.com',
      avatar_url: null,
      credits_balance: 0,
      created_at: '2026-01-01T00:00:00Z',
    });
    mockedListCreditPackages.mockResolvedValueOnce([makePackage()]);

    render(<BillingPage />);

    await waitFor(() => expect(screen.getByText('No credit activity yet.')).toBeInTheDocument());
  });
});
