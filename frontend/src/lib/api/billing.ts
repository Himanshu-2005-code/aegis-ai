import client from './client';
import type {
  ApiCreateOrderResponse,
  ApiCreditOrder,
  ApiCreditPackage,
  ApiCreditTransaction,
  RazorpayPaymentResponse,
} from './types';

export async function listCreditPackages(): Promise<ApiCreditPackage[]> {
  const response = await client.get<ApiCreditPackage[]>('/billing/packages');
  return response.data;
}

export async function listCreditTransactions(): Promise<ApiCreditTransaction[]> {
  const response = await client.get<ApiCreditTransaction[]>('/billing/transactions');
  return response.data;
}

export async function createCreditOrder(packageId: string): Promise<ApiCreateOrderResponse> {
  const response = await client.post<ApiCreateOrderResponse>('/billing/orders', { package_id: packageId });
  return response.data;
}

export async function verifyCreditPayment(payload: RazorpayPaymentResponse): Promise<ApiCreditOrder> {
  const response = await client.post<ApiCreditOrder>('/billing/verify', payload);
  return response.data;
}
