import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { onRequest } from '../../functions/api/[[path]]';

const request = (init: RequestInit = {}) =>
  new Request('https://practice.test/api/progress?x=1', init);

describe('/api/*', () => {
  it('hands the request unchanged to the accounts service, with the network address', async () => {
    const answer = new Response('from the service', { status: 409 });
    const handle = vi.fn(async (_request: Request, _address: string) => answer);
    const asked = request({ method: 'PUT', body: 'the body', headers: { 'CF-Connecting-IP': '192.0.2.7' } });

    await expect(onRequest({ request: asked, env: { HOME: { handle } } })).resolves.toBe(answer);

    expect(handle).toHaveBeenCalledTimes(1);
    expect(handle.mock.calls[0]![0]).toBe(asked);
    expect(handle.mock.calls[0]![1]).toBe('192.0.2.7');
    expect(asked.bodyUsed).toBe(false);
  });

  it('answers 503 with a JSON error where there is no binding', async () => {
    const answer = await onRequest({ request: request(), env: {} });
    expect(answer.status).toBe(503);
    expect(answer.headers.get('Content-Type')).toContain('application/json');
    expect(answer.headers.get('Cache-Control')).toBe('no-store');
    await expect(answer.json()).resolves.toMatchObject({ error: 'unavailable' });
  });

  // Previews and local runs must never reach the accounts of the class.
  it('is bound to the accounts service in production only, and to no database', () => {
    const config = readFileSync(fileURLToPath(new URL('../../wrangler.toml', import.meta.url)), 'utf8')
      .split('\n')
      .filter((line) => line.trim() && !line.startsWith('#'))
      .join('\n');
    expect(config.match(/^\[\[.*\]\]$/gm)).toEqual(['[[env.production.services]]']);
    expect(config).toContain('binding = "HOME"\nservice = "learn"\nentrypoint = "PracticeDoor"');
  });
});
