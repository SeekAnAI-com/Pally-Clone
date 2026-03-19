import { insforge } from '../lib/insforge';

export async function signUp(email: string, password: string, name: string) {
  return insforge.auth.signUp({ email, password, name });
}

export async function verifyEmail(email: string, otp: string) {
  return insforge.auth.verifyEmail({ email, otp });
}

export async function resendVerificationEmail(email: string) {
  return insforge.auth.resendVerificationEmail({ email });
}

export async function signIn(email: string, password: string) {
  return insforge.auth.signInWithPassword({ email, password });
}

export async function signInWithOAuth(provider: 'google' | 'github', redirectTo: string) {
  return insforge.auth.signInWithOAuth({ provider, redirectTo });
}

export async function signOut() {
  return insforge.auth.signOut();
}

export async function getCurrentSession() {
  return insforge.auth.getCurrentUser();
}

export async function refreshToken() {
  return insforge.auth.refreshSession();
}
