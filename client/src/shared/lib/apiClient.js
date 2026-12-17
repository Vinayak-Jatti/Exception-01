const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
const DEFAULT_TIMEOUT_MS = 25_000;

function createApiError(message, status, code = 'API_ERROR') {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

/**
 * Performs an envelope-validated JSON API request (`{ data, error, meta }`)
 * with credentials included for httpOnly session cookies.
 */
export async function apiRequest(path, options = {}) {
  const { signal, timeoutMs = DEFAULT_TIMEOUT_MS, headers = {}, baseUrl = API_BASE_URL, ...rest } = options;

  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const combinedSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;

  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...rest,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...headers,
      },
      signal: combinedSignal,
    });
  } catch (err) {
    if (signal?.aborted) {
      throw err;
    }
    if (err.name === 'TimeoutError' || timeoutSignal.aborted) {
      throw createApiError(
        'Request timed out waiting for the server. Please try again.',
        408,
        'TIMEOUT'
      );
    }
    throw createApiError(
      'Unable to reach the API server. Confirm the backend is running on port 5000.',
      0,
      'NETWORK_ERROR'
    );
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/') && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('dm:unauthorized'));
    }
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
