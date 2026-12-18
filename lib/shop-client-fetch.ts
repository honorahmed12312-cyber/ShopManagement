export async function shopFetch(
  expectedTenantId: string,
  input: string,
  init: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('x-expected-tenant-id', expectedTenantId);

  const response = await fetch(input, {
    ...init,
    cache: 'no-store',
    headers,
  });

  if (response.status === 409 || response.status === 401) {
    window.location.reload();
  }

  return response;
}
