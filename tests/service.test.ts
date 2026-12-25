// The stand-in keeps the limits of the real service that the practice site can run into.
import { beforeEach, describe, expect, it } from 'vitest';
import { Service } from './helpers/service';

// Invented people.
const ADA = 11, BEN = 12, TESS = 1;
const code = 'DSP2.00000000.AAAA';
const MINUTE = 60_000, DAY = 24 * 60 * MINUTE;

let service: Service;
let now = 0;
beforeEach(async () => {
  now = Date.UTC(2026, 0, 1);
  service = new Service();
  service.now = () => now;
  for (const [id, group, username] of [[ADA, 'student', 'ada1'], [BEN, 'student', 'ben1'], [TESS, 'teacher', 'tess']] as const)
    await service.add({ id, group, name: username, username, classes: [] }, 'correct horse');
});

const ask = (route: string, cookies: string[] = [], body?: unknown) => {
  const [method = '', path = ''] = route.split(' ');
  return service.handle(
    new Request(service.practiceOrigin + path, {
      method,
      headers: { Cookie: cookies.map((line) => line.split(';')[0]).join('; ') },
      ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }),
    }),
  );
};
const save = (cookies: string[], baseRevision: number, progress = code) =>
  ask('PUT /api/progress', cookies, { account: ADA, baseRevision, progress, updatedAt: 1 });
const status = async (response: Promise<Response>) => (await response).status;

describe('the stand-in service', () => {
  it('ends the family of the old session at a new sign-in on the same browser', async () => {
    const old = service.open(ADA);
    const { keyOf } = await import('../src/key');
    const key = await keyOf('ben1', 'correct horse');
    expect(await status(ask('POST /api/session', old.cookies, { username: 'ben1', key }))).toBe(200);
    expect(await status(ask('GET /api/me', old.cookies))).toBe(401);
  });

  it('takes 60 saves of one account in 10 minutes', async () => {
    const { cookies } = service.open(ADA);
    for (let n = 0; n < 60; n++) expect(await status(save(cookies, n))).toBe(200);
    expect(await status(save(cookies, 60))).toBe(429);
    now += 10 * MINUTE + 1;
    expect(await status(save(cookies, 60))).toBe(200);
  });

  it('takes no body over 64 KB', async () => {
    const { cookies } = service.open(ADA);
    expect(await status(save(cookies, 0, `DSP2.00000000.${'A'.repeat(64 * 1024)}`))).toBe(413);
  });

  it('ends sessions after 180 days, those of teachers after 30', async () => {
    const student = service.open(ADA), teacher = service.open(TESS);
    now += 31 * DAY;
    expect(await status(ask('GET /api/me', student.cookies))).toBe(200);
    expect(await status(ask('GET /api/me', teacher.cookies))).toBe(401);
    now += 150 * DAY;
    expect(await status(ask('GET /api/me', student.cookies))).toBe(401);
  });

  it('keeps a ticket for a minute and the value of a sign-out for 10', async () => {
    const ticket = service.ticket(ADA, 'x'.repeat(43));
    const { cookies } = service.open(ADA);
    const v = service.signOutValue(ADA);
    now += 10 * MINUTE + 1;
    expect(service.ticketLives(ticket)).toBe(false);
    expect(await status(ask('POST /api/signout', cookies, { v }))).toBe(409);
  });

  it('can answer 5xx, for all routes or for one', async () => {
    const { cookies } = service.open(ADA);
    service.failing = 'PUT /api/progress';
    expect(await status(ask('GET /api/me', cookies))).toBe(200);
    expect(await status(save(cookies, 0))).toBe(503);
    service.failing = true;
    expect(await status(ask('GET /api/me', cookies))).toBe(503);
  });
});
