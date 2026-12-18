"use client";

import axios from 'axios';
import React, { useEffect, useState } from 'react';

import Shell from '../../components/layout/Shell';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import LoadingState from '../../components/ui/LoadingState';
import { getCurrentUser } from '../../lib/api/auth';
import { createCreditOrder, listCreditPackages, listCreditTransactions, verifyCreditPayment } from '../../lib/api/billing';
import { loadRazorpayCheckoutScript } from '../../lib/razorpay/loadCheckoutScript';
import type { ApiCreditPackage, ApiCreditTransaction, RazorpayPaymentResponse } from '../../lib/api/types';

type PurchaseState = 'idle' | 'starting' | 'awaiting-payment' | 'verifying' | 'success' | 'error';

type RazorpayCheckoutInstance = { open: () => void };
type RazorpayConstructor = new (options: Record<string, unknown>) => RazorpayCheckoutInstance;

const TRANSACTION_REASON_LABELS: Record<string, string> = {
  signup_grant: 'Free sign-up credits',
  purchase: 'Purchase',
  analysis_run: 'Analysis run',
  analysis_refund: 'Refund',
};

function formatRupees(amountPaise: number): string {
  return `₹${(amountPaise / 100).toLocaleString('en-IN')}`;
}

function formatSignedAmount(amount: number): string {
  return amount > 0 ? `+${amount}` : `${amount}`;
}

export default function BillingPage() {
  const [packages, setPackages] = useState<ApiCreditPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activePackageId, setActivePackageId] = useState<string | null>(null);
  const [purchaseState, setPurchaseState] = useState<PurchaseState>('idle');
  const [purchaseMessage, setPurchaseMessage] = useState('');
  const [transactions, setTransactions] = useState<ApiCreditTransaction[]>([]);
  const [transactionsLoading, setTransactionsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    listCreditPackages()
      .then((fetchedPackages) => {
        if (isMounted) setPackages(fetchedPackages);
      })
      .catch(() => {
        if (isMounted) setLoadError('Unable to load credit packages from the backend. Try again in a moment.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    getCurrentUser()
      .then(() => {
        if (isMounted) setIsLoggedIn(true);
      })
      .catch(() => {
        if (isMounted) setIsLoggedIn(false);
      });

    listCreditTransactions()
      .then((fetchedTransactions) => {
        if (isMounted) setTransactions(fetchedTransactions);
      })
      .catch(() => {
        // Not logged in, or the backend is unreachable - either way there
        // is no history to show, which the empty state already covers.
      })
      .finally(() => {
        if (isMounted) setTransactionsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleBuy(pkg: ApiCreditPackage) {
    setActivePackageId(pkg.id);
    setPurchaseState('starting');
    setPurchaseMessage('');

    try {
      const order = await createCreditOrder(pkg.id);
      await loadRazorpayCheckoutScript();
      setPurchaseState('awaiting-payment');

      const Razorpay = (window as unknown as { Razorpay: RazorpayConstructor }).Razorpay;
      const checkout = new Razorpay({
        key: order.razorpay_key_id,
        amount: order.amount_paise,
        currency: order.currency,
        order_id: order.razorpay_order_id,
        name: 'Aegis AI',
        description: `${order.credits} credits`,
        handler: (response: RazorpayPaymentResponse) => {
          void (async () => {
            setPurchaseState('verifying');
            try {
              await verifyCreditPayment(response);
              setPurchaseState('success');
              setPurchaseMessage(`${order.credits} credits added to your account. Reloading...`);
              window.setTimeout(() => window.location.reload(), 1200);
            } catch {
              setPurchaseState('error');
              setPurchaseMessage(
                'Payment went through, but confirming it with Aegis failed. It will still be credited automatically once our systems catch up - contact support if it is not there in a few minutes.'
              );
            }
          })();
        },
        modal: {
          ondismiss: () => {
            setPurchaseState('idle');
          },
        },
      });
      checkout.open();
    } catch (err) {
      setPurchaseState('error');
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        setPurchaseMessage('Log in with GitHub to buy credits.');
      } else if (axios.isAxiosError(err) && err.response?.status === 503) {
        setPurchaseMessage('Billing is not configured on this server yet.');
      } else {
        setPurchaseMessage('Unable to start checkout. Please try again in a moment.');
      }
    }
  }

  return (
    <Shell title="Billing" subtitle="Buy credits to run analyses - there is no free tier">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle>Credit Packages</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? (
                <LoadingState label="Loading packages" />
              ) : loadError ? (
                <p className="text-sm text-[var(--aegis-muted)]">{loadError}</p>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {packages.map((pkg) => {
                    const isActive = activePackageId === pkg.id;
                    const isBusy = isActive && (purchaseState === 'starting' || purchaseState === 'awaiting-payment' || purchaseState === 'verifying');
                    return (
                      <div key={pkg.id} className="flex flex-col gap-3 rounded-md border border-paper/10 bg-paper/[0.02] p-4">
                        <div>
                          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[var(--aegis-text)]">{pkg.label}</p>
                          <p className="mt-1 text-2xl font-semibold text-[var(--aegis-text)]">{formatRupees(pkg.amount_paise)}</p>
                        </div>
                        <Badge tone="info">{pkg.credits.toLocaleString('en-IN')} credits</Badge>
                        <Button onClick={() => handleBuy(pkg)} disabled={isBusy}>
                          {isBusy ? 'Processing...' : 'Buy'}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}

              {purchaseMessage ? (
                <p
                  className={`text-sm ${purchaseState === 'error' ? 'text-red-300' : 'text-[var(--aegis-muted)]'}`}
                  role={purchaseState === 'error' ? 'alert' : undefined}
                >
                  {purchaseMessage}
                </p>
              ) : null}

              {!isLoggedIn ? (
                <p className="text-sm text-[var(--aegis-muted)]">You will be asked to log in with GitHub before checkout opens.</p>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-6 xl:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>How credits work</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-[var(--aegis-muted)]">
              <p>Each analysis run spends a fixed number of credits. There is no free tier - every run, rule-engine or AI, requires a positive balance.</p>
              <p>Payments are processed by Razorpay. Aegis never sees or stores your card details.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {transactionsLoading ? (
                <LoadingState label="Loading activity" />
              ) : transactions.length === 0 ? (
                <p className="text-sm text-[var(--aegis-muted)]">
                  {isLoggedIn ? 'No credit activity yet.' : 'Log in with GitHub to see your credit history.'}
                </p>
              ) : (
                <ul className="space-y-2">
                  {transactions.map((transaction) => (
                    <li
                      key={transaction.id}
                      className="flex items-center justify-between gap-3 rounded-md border border-paper/10 bg-paper/[0.02] px-3 py-2 text-sm"
                    >
                      <div>
                        <p className="text-[var(--aegis-text)]">{TRANSACTION_REASON_LABELS[transaction.reason] ?? transaction.reason}</p>
                        <p className="text-xs text-[var(--aegis-muted)]">{new Date(transaction.created_at).toLocaleString()}</p>
                      </div>
                      <span className={transaction.amount > 0 ? 'text-[var(--aegis-radar)]' : 'text-[var(--aegis-muted)]'}>
                        {formatSignedAmount(transaction.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </Shell>
  );
}
