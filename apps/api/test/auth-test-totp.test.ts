import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { currentTotp } from '../src/auth/test-totp';
import { resetEnvCacheForTests } from '../src/lib/env';
import { createUser, getApp, ORIGIN, PASSWORD, resetDb, totp } from './helpers';
import request from 'supertest';

/** Base32 (RFC 4648) tanpa padding, seperti parameter `secret` di totpURI. */
function base32(raw: string): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const b of Buffer.from(raw, 'utf8')) bits += b.toString(2).padStart(8, '0');
  let out = '';
  for (let i = 0; i < bits.length; i += 5) out += alphabet[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)];
  return out;
}

describe('currentTotp', () => {
  it('sama dengan TOTP dari base32 rahasia (kode aplikasi autentikator)', () => {
    const raw = 'rahasia-uji-0123456789';
    const now = Date.UTC(2026, 11, 4, 8, 0, 0);
    expect(currentTotp(raw, now)).toBe(totp(base32(raw), now));
    expect(currentTotp(raw, now)).toMatch(/^\d{6}$/);
  });
});

describe('AUTH_TEST_TOTP_CODE: kode 2FA tetap untuk pengujian', () => {
  let email = '';

  beforeAll(async () => {
    await resetDb();
    const staff = await createUser({ role: 'moderator', mfa: true });
    email = staff.email;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetEnvCacheForTests();
  });

  async function loginStepTwo(code: string) {
    const agent = request.agent(getApp());
    const first = await agent.post('/v1/auth/sign-in/email').set('Origin', ORIGIN).send({ email, password: PASSWORD });
    expect(first.body.twoFactorRedirect).toBe(true);
    return agent.post('/v1/auth/two-factor/verify-totp').set('Origin', ORIGIN).send({ code });
  }

  it('mati bila variabel kosong: 123456 ditolak', async () => {
    vi.stubEnv('AUTH_TEST_TOTP_CODE', '');
    resetEnvCacheForTests();
    expect((await loginStepTwo('123456')).status).toBe(401);
  });

  it('aktif: 123456 menyelesaikan login 2FA', async () => {
    vi.stubEnv('AUTH_TEST_TOTP_CODE', '123456');
    resetEnvCacheForTests();
    const res = await loginStepTwo('123 456');
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it('aktif: kode lain yang salah tetap ditolak', async () => {
    vi.stubEnv('AUTH_TEST_TOTP_CODE', '123456');
    resetEnvCacheForTests();
    expect((await loginStepTwo('654321')).status).toBe(401);
  });
});
