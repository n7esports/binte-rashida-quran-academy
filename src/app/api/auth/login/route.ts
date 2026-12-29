import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { COOKIE_NAME, signSession } from '@/lib/auth';

const loginSchema = z.object({
  loginId: z.string().trim().min(1, 'Login ID is required'),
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

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please enter both Login ID and password.' }, { status: 400 });
  }

  const { loginId, password, role } = parsed.data;

  const expectedId =
    role === 'admin'
      ? process.env.ADMIN_LOGIN_ID || 'binterashidaonlinequrantutor@gmail.com'
      : process.env.PARENT_LOGIN_ID || 'parent@binterashidaacademy.com';

  const expectedPassword =
    role === 'admin'
      ? process.env.ADMIN_PASSWORD || 'BRQA-Admin-2026'
      : process.env.PARENT_PASSWORD || 'BRQA-Parent-2026';

  if (loginId.toLowerCase() !== expectedId.toLowerCase() || password !== expectedPassword) {
    return NextResponse.json({ error: 'Invalid Login ID or password.' }, { status: 401 });
  }

  const token = signSession({
    role,
    loginId,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  });

  const res = NextResponse.json({ authenticated: true, role, loginId });
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
