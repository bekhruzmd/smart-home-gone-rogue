// Run locally with an authenticated Supabase CLI. Never bundle admin keys into the app.
import { execFileSync } from 'node:child_process';
import { loadEnv } from 'vite';
import { createClient } from '@supabase/supabase-js';
import { signInCredentials } from '../src/lib/demoLogin.js';

async function setup() {
  const env = loadEnv('development', process.cwd());
  const url = env.VITE_SUPABASE_URL;
  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  const client = createClient(url, env.VITE_SUPABASE_ANON_KEY, options);
  const credentials = signInCredentials('admin', '1234');
  let result = await client.auth.signInWithPassword(credentials);
  if (result.error) {
    if (result.error.code !== 'invalid_credentials') throw result.error;
    const projectRef = new URL(url).hostname.split('.')[0];
    const keys = JSON.parse(execFileSync('supabase', [
      'projects', 'api-keys', `--remote=${projectRef}`, '--reveal', '--output', 'json',
    ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }));
    const key = keys.find((item) => item.name === 'service_role')?.api_key;
    if (!key) throw new Error('No service-role key available through the Supabase CLI.');
    const admin = createClient(url, key, options);
    const { error } = await admin.auth.admin.createUser({
      ...credentials, email_confirm: true, user_metadata: { display_name: 'Professor Demo' },
    });
    if (error) throw error;
    result = await client.auth.signInWithPassword(credentials);
    if (result.error) throw result.error;
    console.log('Created confirmed professor demo account.');
  }
  const { data: homeId, error } = await client.rpc('create_demo_home');
  if (error) throw error;
  const { data: rooms, error: roomsError } = await client.from('rooms').select('id').eq('home_id', homeId);
  if (roomsError) throw roomsError;
  if (rooms.length !== 4) throw new Error('Expected four demo rooms.');
  await client.auth.signOut();
  const rejected = await client.auth.signInWithPassword(signInCredentials('admin', 'wrong'));
  if (!rejected.error) throw new Error('Wrong demo password unexpectedly accepted.');
  console.log('Verified admin / 1234, four saved rooms, and rejection of an incorrect password.');
}

setup().catch((error) => {
  // Avoid logging CLI output or objects that could contain credentials.
  console.error(error.status ? `Supabase setup failed (${error.status}): ${error.message}` : 'Demo setup failed. Check network access and Supabase CLI authentication.');
  process.exitCode = 1;
});
