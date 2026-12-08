export const LOGIN_ERROR = 'Username atau password salah, atau akses belum diberikan. Hubungi kader.';
export const INTERNAL_AUTH_DOMAIN = 'accounts.posyandupintar.invalid';
export function accountIdentifier(username) {
  const name = typeof username === 'string' ? username.trim().toLowerCase() : '';
  if (name === 'adminposyandu') return 'admin@posyandu.com';
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(name) && name.length <= 254) return name;
  if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(name)) throw new Error(LOGIN_ERROR);
  return `${name}@${INTERNAL_AUTH_DOMAIN}`;
}
// Public routing identifier only. Supabase verifies passwords; PostgreSQL grants access.
export async function authenticate(client, { role, username, password }) {
  if (role !== 'admin' || typeof password !== 'string' || !password || password.length > 128) throw new Error(LOGIN_ERROR);
  const email = accountIdentifier(username);
  const signed = await client.auth.signInWithPassword({ email, password });
  if (signed.error) throw new Error(LOGIN_ERROR);
  try {
    const { data, error } = await client.auth.getUser();
    if (error || !data.user?.id) throw new Error(LOGIN_ERROR);
    const approved = await client.rpc('is_verified');
    if (approved.error || approved.data !== true) throw new Error(LOGIN_ERROR);
    const admin = await client.rpc('is_admin');
    if (admin.error || typeof admin.data !== 'boolean' || admin.data !== (role === 'admin')) throw new Error(LOGIN_ERROR);
  } catch {
    await client.auth.signOut({ scope: 'local' });
    throw new Error(LOGIN_ERROR);
  }
}
