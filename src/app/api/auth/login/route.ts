import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { COOKIE_NAME, signSession, verifyPassword } from '@/lib/auth';
import { createAdminSupabase } from '@/lib/supabase/server';

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
  role: z.enum(['admin', 'parent']),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  // Also accept legacy `loginId` field if sent by an older client
  const normalized =
    typeof body === 'object' && body !== null
      ? {
          username:
            (body as Record<string, unknown>).username ??
            (body as Record<string, unknown>).loginId,
          password: (body as Record<string, unknown>).password,
          role: (body as Record<string, unknown>).role,
        }
      : body;

  const parsed = loginSchema.safeParse(normalized);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please enter both username and password.' }, { status: 400 });
  }

  const { username, password, role } = parsed.data;
  const cleanUser = username.trim().toLowerCase();

  let authenticated = false;
  let fullName: string | undefined;

  if (role === 'admin') {
    const allowedUsernames = [
      (process.env.ADMIN_USERNAME || '').trim().toLowerCase(),
      (process.env.ADMIN_LOGIN_ID || '').trim().toLowerCase(),
      'admin',
    ].filter(Boolean);

    const expectedPassword = process.env.ADMIN_PASSWORD || 'BRQA-Admin-2026';

    if (allowedUsernames.includes(cleanUser) && password === expectedPassword) {
      authenticated = true;
      fullName = 'Academy Admin';
    }
  } else {
    // Parent login: check Supabase parent_accounts table first
    const adminSupabase = createAdminSupabase();
    if (adminSupabase) {
      const { data: account } = await adminSupabase
        .from('parent_accounts')
        .select('username, password_hash, full_name, is_active')
        .ilike('username', cleanUser)
        .maybeSingle();

      if (account && account.is_active && verifyPassword(password, account.password_hash)) {
        authenticated = true;
        fullName = account.full_name;
      }
    }

    // Fallback to env-configured parent username/password
    if (!authenticated) {
      const allowedParentUsers = [
        (process.env.PARENT_USERNAME || '').trim().toLowerCase(),
        (process.env.PARENT_LOGIN_ID || '').trim().toLowerCase(),
        'parent',
      ].filter(Boolean);
      const expectedParentPass = process.env.PARENT_PASSWORD || 'BRQA-Parent-2026';

      if (allowedParentUsers.includes(cleanUser) && password === expectedParentPass) {
        authenticated = true;
        fullName = 'Parent';
      }
    }
  }

  if (!authenticated) {
    return NextResponse.json({ error: 'Invalid username or password.' }, { status: 401 });
  }

  const token = signSession({
    role,
    username: cleanUser,
    fullName,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  });

  const res = NextResponse.json({ authenticated: true, role, username: cleanUser, fullName });
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
