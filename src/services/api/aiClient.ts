import { auth } from '../firebase/config';

export class ApiError extends Error {
  status: number;
  code: string;
  requestId?: string;

  constructor(message: string, status = 500, code = 'API_ERROR', requestId?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

const inFlight = new Map<string, Promise<unknown>>();

export async function apiPost<TResponse>(
  path: string,
  body: unknown,
  opts?: { dedupeKey?: string; signal?: AbortSignal }
): Promise<{ data: TResponse; model?: string; requestId?: string }> {
  const key = opts?.dedupeKey ?? `${path}:${JSON.stringify(body).slice(0, 200)}`;
  const existing = inFlight.get(key);
  if (existing) {
    return existing as Promise<{ data: TResponse; model?: string; requestId?: string }>;
  }

  const promise = (async () => {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const currentUser = auth.currentUser;
      if (currentUser) {
        const idToken = await currentUser.getIdToken();
        headers.Authorization = `Bearer ${idToken}`;
      }

      const response = await fetch(path, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: opts?.signal,
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new ApiError(
          payload?.error || `Request failed with status ${response.status}.`,
          response.status,
          payload?.code || 'API_ERROR',
          payload?.requestId
        );
      }
      return payload as { data: TResponse; model?: string; requestId?: string };
    } catch (err) {
      if (err instanceof ApiError) throw err;
      if ((err as { name?: string })?.name === 'AbortError') {
        throw new ApiError('Request was cancelled.', 499, 'ABORTED');
      }
      throw new ApiError(
        'Network error reaching the CareerBridge server. Please check your connection and retry.',
        0,
        'NETWORK_ERROR'
      );
    } finally {
      inFlight.delete(key);
    }
  })();

  inFlight.set(key, promise);
  return promise;
}

export async function fetchApiHealth(): Promise<{
  status: string;
  aiConfigured: boolean;
  model: string;
}> {
  const res = await fetch('/api/health');
  if (!res.ok) throw new Error('Health check failed');
  return res.json();
}
