const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
const DEFAULT_TIMEOUT_MS = 10_000;

function createApiError(message, status, code = 'API_ERROR') {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

/**
 * Performs an envelope-validated JSON API request (`{ data, error, meta }`).
 * Never returns null; throws an operational Error on non-2xx or non-JSON responses.
 */
export async function apiRequest(path, options = {}) {
  const { signal, timeoutMs = DEFAULT_TIMEOUT_MS, headers = {}, baseUrl = API_BASE_URL, ...rest } = options;

  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const combinedSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;

  const response = await fetch(`${baseUrl}${path}`, {
    ...rest,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...headers,
    },
    signal: combinedSignal,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message = payload?.error?.message || `Request failed (${response.status})`;
    throw createApiError(message, response.status, payload?.error?.code);
  }

  if (!payload || typeof payload !== 'object' || !('data' in payload)) {
    throw createApiError(
      'API returned an invalid response. Please restart the Vite client server (npm run dev).',
      response.status,
      'INVALID_ENVELOPE'
    );
  }

  return payload;
}
