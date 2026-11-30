import { beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ signInWithPassword: vi.fn(), signUp: vi.fn() }));
vi.mock('../lib/supabaseClient.js', () => ({ supabase: { auth } }));
import { signIn, signUp } from './authService.js';

describe('professor demo login', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    auth.signInWithPassword.mockResolvedValue({ error: null });
  });

  it('authenticates the demo through Supabase using the username alias', async () => {
    await signIn(' Admin ', '1234');
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'professor@smart-home-demo.example.com', password: 'NOVA-professor-demo:1234',
    });
  });

  it('does not substitute a correct password for a wrong demo password', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { message: 'Invalid login credentials' } });
    await expect(signIn('admin', 'wrong')).rejects.toThrow('Invalid login credentials');
    expect(auth.signInWithPassword).toHaveBeenCalledWith(expect.objectContaining({ password: 'NOVA-professor-demo:wrong' }));
  });

  it('preserves ordinary email login', async () => {
    await signIn(' student@example.com ', 'my-password');
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'student@example.com', password: 'my-password' });
  });

  it('preserves ordinary signup and its confirmation requirement', async () => {
    auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
    expect(await signUp('student@example.com', 'my-password')).toBe(true);
    expect(auth.signUp).toHaveBeenCalledWith({ email: 'student@example.com', password: 'my-password' });
  });
});
