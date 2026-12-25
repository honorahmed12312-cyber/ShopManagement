import { offlineAwareShopFetch } from '@/lib/offline-sync';

export async function shopFetch(
  expectedTenantId: string,
  input: string,
  init: RequestInit = {}
): Promise<Response> {
  if (typeof window !== 'undefined') {
    return offlineAwareShopFetch(expectedTenantId, input, init);
  }

  const headers = new Headers(init.headers);
  headers.set('x-expected-tenant-id', expectedTenantId);

  return fetch(input, {
    ...init,
    cache: 'no-store',
    headers,
  });
}
