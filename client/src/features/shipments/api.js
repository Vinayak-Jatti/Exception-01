import { apiRequest } from '../../shared/lib/apiClient.js';

export function fetchShipments(params = {}, signal) {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));
  if (params.status) searchParams.set('status', params.status);
  if (params.atRisk) searchParams.set('atRisk', params.atRisk);
  if (params.search) searchParams.set('search', params.search);

  const query = searchParams.toString();
  return apiRequest(`/shipments${query ? `?${query}` : ''}`, { signal });
}

export function fetchShipmentById(id, signal) {
  return apiRequest(`/shipments/${encodeURIComponent(id)}`, { signal });
}

export function createShipment(payload, signal) {
  return apiRequest('/shipments', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal,
  });
}
