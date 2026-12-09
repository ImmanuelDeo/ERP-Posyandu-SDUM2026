import test from 'node:test';
import assert from 'node:assert/strict';
import { accountIdentifier, authenticate, LOGIN_ERROR } from '../src/services/cloudLogin.js';
const credentials = { role: 'admin', username: 'orangtua01', password: 'test-only-not-real' };
function mock(options = {}) {
  const calls = [];
  const client = {
    auth: {
      async signInWithPassword(payload) { calls.push(['auth', payload]); return { error: options.badPassword ? {} : null }; },
      async getUser() { calls.push(['user']); return { data: { user: options.missingUser ? null : { id: 'test-uuid', email_confirmed_at: null } } }; },
      async signOut() { calls.push(['logout']); return {}; },
    },
    async rpc(name) { calls.push([name]); return { data: name === 'is_verified' ? !options.unapproved : !!options.admin, error: options.rpcError ? {} : null }; },
    from(table) { calls.push([table]); return { select(columns) { calls.push(['select', columns]); return { async limit() { return { data: options.unlinked ? [] : [{ id: 'test-child' }], error: options.queryError ? {} : null }; } }; } }; },
  };
  return { client, calls };
}
test('internal identifier canonicalizes every plain username', () => {
  assert.equal(accountIdentifier(' ADMINPOSYANDU '), 'adminposyandu@accounts.posyandupintar.invalid');
  assert.equal(accountIdentifier('admin@posyanduarca.com'), 'admin@posyanduarca.com');
  assert.equal(accountIdentifier('orangtua01'), 'orangtua01@accounts.posyandupintar.invalid');
  for (const name of ['', 'ab', 'a'.repeat(33), 'école', '.abc', 'a b', null]) assert.throws(() => accountIdentifier(name));
});
test('admin credentials verified by Supabase, operator approval plus private role required', async () => {
  const { client, calls } = mock({ admin: true });
  await authenticate(client, { ...credentials, role: 'admin', username: 'adminposyandu' });
  assert.equal(calls[0][1].email, 'adminposyandu@accounts.posyandupintar.invalid');
  assert.deepEqual(calls.map(c => c[0]), ['auth', 'user', 'is_verified', 'is_admin']);
});
test('parent password path rejected before Auth or table access', async () => {
  const { client, calls } = mock();
  await assert.rejects(authenticate(client, { ...credentials, role: 'parent' }));
  assert.deepEqual(calls, []);
});
test('bad credentials never query patients', async () => {
  for (const [input, options] of [[{ ...credentials, password: '' }, {}], [{ ...credentials, role: 'owner' }, {}], [{ ...credentials, username: 'invalid @identifier' }, {}], [credentials, { badPassword: true }]]) {
    const { client, calls } = mock(options);
    await assert.rejects(authenticate(client, input));
    assert.ok(!calls.some(c => c[0] === 'children'));
  }
});
test('unapproved, missing user, wrong role, missing link and RPC/query failures sign out', async () => {
  for (const options of [{ unapproved: true }, { missingUser: true }, { admin: false }, { rpcError: true }]) {
    const { client, calls } = mock(options);
    await assert.rejects(authenticate(client, credentials), { message: LOGIN_ERROR });
    assert.equal(calls.at(-1)[0], 'logout');
  }
});
