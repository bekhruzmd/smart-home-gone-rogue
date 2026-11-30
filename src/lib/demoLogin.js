// Public classroom demo account, with ordinary user permissions (not an admin role).
// Supabase requires an email and a longer password; the form accepts admin / 1234.
export const PROFESSOR_DEMO_EMAIL = 'professor@smart-home-demo.example.com';

export function signInCredentials(login, password) {
  if (login.trim().toLowerCase() === 'admin') {
    return { email: PROFESSOR_DEMO_EMAIL, password: `NOVA-professor-demo:${password}` };
  }
  return { email: login.trim(), password };
}
