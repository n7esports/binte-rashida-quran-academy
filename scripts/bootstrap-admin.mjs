/**
 * One-time bootstrap script to create ONLY the single master Admin account.
 * Reads credentials strictly from environment variables (no hardcoded passwords).
 *
 * Usage:
 *   NEXT_PUBLIC_SUPABASE_URL=... \
 *   SUPABASE_SERVICE_ROLE_KEY=... \
 *   ADMIN_USER_ID=master_admin \
 *   ADMIN_PASSWORD=your-strong-password \
 *   node scripts/bootstrap-admin.mjs
 */
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const adminUserId = (process.env.ADMIN_USER_ID || '').trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD;
const adminName = process.env.ADMIN_FULL_NAME || 'Academy Administrator';

if (!url || !serviceKey || !adminUserId || !adminPassword) {
  console.error(
    'Missing required env vars: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_USER_ID, ADMIN_PASSWORD'
  );
  process.exit(1);
}

const syntheticEmail = `${adminUserId}@academy.local`;
const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: created, error: createErr } = await supabase.auth.admin.createUser({
  email: syntheticEmail,
  password: adminPassword,
  email_confirm: true,
  user_metadata: { user_id: adminUserId, role: 'admin', full_name: adminName },
});

if (createErr) {
  console.error('Failed to create master admin user:', createErr.message);
  process.exit(1);
}

const { error: profileErr } = await supabase.from('profiles').upsert({
  id: created.user.id,
  user_id: adminUserId,
  role: 'admin',
  full_name: adminName,
  status: 'active',
  is_archived: false,
});

if (profileErr) {
  console.error('Failed to insert admin profile row:', profileErr.message);
  process.exit(1);
}

console.log(`Master admin created successfully.`);
console.log(`  User ID: ${adminUserId}`);
console.log(`  Auth email (internal): ${syntheticEmail}`);
