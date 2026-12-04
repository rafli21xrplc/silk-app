import { createHmac } from 'node:crypto';
import { createAuthMiddleware, getSessionFromCtx } from 'better-auth/api';
import { symmetricDecrypt } from 'better-auth/crypto';

type AuthMiddlewareContext = Parameters<Parameters<typeof createAuthMiddleware>[0]>[0];

/**
 * Kode TOTP RFC 6238 (SHA-1, 30 detik, 6 digit) dengan kunci = rahasia Better Auth apa adanya
 * (sama dengan `createOTP(secret)` di plugin twoFactor; totpURI berisi base32 dari kunci ini).
 */
export function currentTotp(rawSecret: string, now = Date.now()): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(now / 1000 / 30)));
  const h = createHmac('sha1', Buffer.from(rawSecret, 'utf8')).update(counter).digest();
  const offset = h[h.length - 1]! & 0x0f;
  return String((h.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

/**
 * Kode TOTP tetap untuk pengujian (`AUTH_TEST_TOTP_CODE`, mis. 123456). MATI bila variabel kosong.
 *
 * Saat aktif, hook `before` pada `/two-factor/verify-totp` mengganti kode uji dengan kode TOTP yang sah
 * saat ini dari rahasia pengguna, lalu alur Better Auth berjalan seperti biasa (penguncian, sesi, audit).
 * Kode asli dari aplikasi autentikator tetap diterima. Jangan isi di produksi sungguhan.
 */
export async function substituteTestTotpCode(
  ctx: AuthMiddlewareContext,
  testCode: string | undefined,
): Promise<{ context: { body: Record<string, unknown> } } | undefined> {
  if (!testCode || ctx.path !== '/two-factor/verify-totp') return;
  const body = (ctx.body ?? {}) as Record<string, unknown>;
  if (typeof body.code !== 'string' || body.code.replace(/\s/g, '') !== testCode) return;

  const userId = await resolveUserId(ctx);
  if (!userId) return;
  const row = await ctx.context.adapter.findOne<{ secret: string }>({
    model: 'twoFactor',
    where: [{ field: 'userId', value: userId }],
  });
  if (!row) return;
  const secret = await symmetricDecrypt({ key: ctx.context.secretConfig, data: row.secret });
  // Rahasia impor (`base32:...`) tidak dipakai SILK; biarkan alur normal yang menilai.
  if (secret.startsWith('base32:')) return;
  return { context: { body: { ...body, code: currentTotp(secret) } } };
}

/** Pengguna dari sesi (aktivasi 2FA) atau dari cookie `two_factor` (langkah 2 login). */
async function resolveUserId(ctx: AuthMiddlewareContext): Promise<string | null> {
  const session = await getSessionFromCtx(ctx);
  if (session) return session.user.id;
  const cookie = ctx.context.createAuthCookie('two_factor');
  const identifier = await ctx.getSignedCookie(cookie.name, ctx.context.secret);
  if (!identifier) return null;
  const verification = await ctx.context.internalAdapter.findVerificationValue(identifier);
  return verification?.value ?? null;
}
