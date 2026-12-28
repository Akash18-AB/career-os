import { afterEach, describe, expect, it, vi } from 'vitest';
import { getCurrentUser, login, logout, register } from './auth';

const csrfResponse = () => new Response(
  JSON.stringify({ headerName: 'X-CSRF-TOKEN', token: 'csrf-token' }),
  { headers: { 'Content-Type': 'application/json' } },
);

afterEach(() => vi.unstubAllGlobals());

describe('authentication API', () => {
  it('registers with the CSRF token and reports duplicate accounts', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(csrfResponse())
      .mockResolvedValueOnce(new Response('', { status: 409 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(register('person@example.com', 'a sufficiently long password'))
      .rejects.toThrow('An account with this email already exists.');
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/v1/auth/register', expect.objectContaining({
      method: 'POST',
      credentials: 'same-origin',
      headers: expect.objectContaining({ 'X-CSRF-TOKEN': 'csrf-token' }),
    }));
  });

  it('logs in using the session-cookie endpoint and reports invalid credentials', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(csrfResponse())
      .mockResolvedValueOnce(new Response('', { status: 401 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(login('person@example.com', 'wrong password'))
      .rejects.toThrow('Incorrect email or password.');
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/v1/auth/login', expect.objectContaining({
      method: 'POST',
      credentials: 'same-origin',
      body: new URLSearchParams({ email: 'person@example.com', password: 'wrong password' }),
    }));
  });

  it('returns null when the current user endpoint is unauthorized', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 401 })));

    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it('logs out with a CSRF token and same-origin credentials', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(csrfResponse())
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(logout()).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/v1/auth/logout', expect.objectContaining({
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'X-CSRF-TOKEN': 'csrf-token' },
    }));
  });
});
