import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

export const SESSION_COOKIE_NAME = 'mt_shop_session';

export type SessionRole = 'SUPER_ADMIN' | 'SHOP_OWNER';

export interface SessionPayload {
  userId: string;
  username: string;
  fullName: string;
  role: SessionRole;
  shopId: string | null;
  shopName: string | null;
}

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET || 'dev-fallback-secret-change-in-production-32chars';
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.userId || !payload.role) {
      return null;
    }
    return {
      userId: String(payload.userId),
      username: String(payload.username ?? ''),
      fullName: String(payload.fullName ?? ''),
      role: payload.role as SessionRole,
      shopId: payload.shopId ? String(payload.shopId) : null,
      shopName: payload.shopName ? String(payload.shopName) : null,
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}
