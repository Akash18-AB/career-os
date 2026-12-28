import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkHealth } from './health';

afterEach(() => vi.unstubAllGlobals());

describe('checkHealth', () => {
  it('reports online for an UP backend', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"status":"UP"}')));
    expect(await checkHealth()).toBe('online');
  });

  it('reports offline when a backend returns an error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 503 })));
    expect(await checkHealth()).toBe('offline');
  });

  it('reports offline for malformed data', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"status":"UNKNOWN"}')));
    expect(await checkHealth()).toBe('offline');
  });

  it('reports offline when network is unavailable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')));
    expect(await checkHealth()).toBe('offline');
  });
});
