import { apiRequest } from '../../shared/lib/apiClient.js';

export function fetchInventory(params = {}, signal) {
  const searchParams = new URLSearchParams();
  if (params.severity) searchParams.set('severity', params.severity);
  if (params.search) searchParams.set('search', params.search);

  const query = searchParams.toString();
  return apiRequest(`/inventory${query ? `?${query}` : ''}`, { signal });
}
