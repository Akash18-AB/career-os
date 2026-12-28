export type Health = 'checking' | 'online' | 'offline';

export async function checkHealth(signal?: AbortSignal): Promise<Health> {
  try {
    const response = await fetch('/actuator/health', {
      signal,
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!response.ok) return 'offline';
    const payload: unknown = await response.json();
    return typeof payload === 'object' && payload !== null &&
      'status' in payload && payload.status === 'UP' ? 'online' : 'offline';
  } catch {
    return 'offline';
  }
}
