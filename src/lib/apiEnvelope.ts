import type { ApiResponse } from '../shared/types';

/**
 * Validates that an HTTP API payload conforms to the standard PILLION JSON envelope
 * (`{ success: true, data: T }`) and guarantees `data` is never `undefined`.
 *
 * This prevents non-JSON responses (such as HTML fallback pages or empty 204/304 bodies)
 * from passing through Axios with a 2xx status and returning `undefined` to TanStack Query v5.
 */
export function validateApiEnvelope<T = unknown>(
  payload: unknown,
  fallbackError = 'Unexpected response from server. Please try again.',
): ApiResponse<T> {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error(fallbackError);
  }

  const record = payload as Record<string, unknown>;

  if (record.success === false) {
    const message =
      (typeof record.error === 'string' && record.error) ||
      (typeof record.message === 'string' && record.message) ||
      fallbackError;
    throw new Error(message);
  }

  if (record.success !== true || !('data' in record) || record.data === undefined) {
    throw new Error(fallbackError);
  }

  return record as unknown as ApiResponse<T>;
}

/**
 * Extracts `data` from a validated API envelope and guarantees it is not undefined.
 */
export function extractApiData<T>(
  payload: unknown,
  fallbackError = 'Unable to load requested data. Please try again.',
): T {
  const envelope = validateApiEnvelope<T>(payload, fallbackError);
  return envelope.data;
}

/**
 * Determines whether TanStack Query should retry a failed request.
 * Never retries deterministic 4xx client errors (400, 401, 403, 404, 409, 422);
 * allows up to 2 retries for transient network or 5xx/proxy errors.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) return false;
  const status = (error as { response?: { status?: number } } | null)?.response?.status;
  if (typeof status === 'number' && status >= 400 && status < 500 && status !== 408 && status !== 429) {
    return false;
  }
  return true;
}
