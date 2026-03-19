import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signUp, verifyEmail, resendVerificationEmail, signInWithOAuth } from '../../services/auth';
import { useAuth } from '../../context/AuthContext';
import { checkRateLimit, AUTH_RATE_LIMIT } from '../../utils/rateLimiter';

type Step = 'register' | 'verify';

export default function Register() {
  const navigate = useNavigate();
  const { refreshSession } = useAuth();

  const [step, setStep] = useState<Step>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(false);

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    const { allowed, retryAfterMs } = checkRateLimit('register', AUTH_RATE_LIMIT);
    if (!allowed) {
      const seconds = Math.ceil(retryAfterMs / 1000);
      setError(`Too many attempts. Please try again in ${seconds}s.`);
      return;
    }

    setLoading(true);
    try {
      const { data, error: signUpError } = await signUp(email, password, name);
      if (signUpError) {
        setError(signUpError.message || 'Registration failed.');
        return;
      }

      if (data?.requireEmailVerification) {
        setStep('verify');
      } else if (data?.accessToken) {
        await refreshSession();
        navigate('/onboarding');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { error: verifyError } = await verifyEmail(email, otp);
      if (verifyError) {
        setError(verifyError.statusCode === 400 ? 'Invalid or expired code.' : verifyError.message);
        return;
      }
      await refreshSession();
      navigate('/onboarding');
    } catch {
      setError('Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown) return;
    try {
      await resendVerificationEmail(email);
      setResendCooldown(true);
      setTimeout(() => setResendCooldown(false), 30000);
    } catch {
      setError('Failed to resend code.');
    }
  };

  const handleOAuth = async (provider: 'google' | 'github') => {
    try {
      await signInWithOAuth(provider, `${window.location.origin}/onboarding`);
    } catch {
      setError(`Failed to sign in with ${provider}.`);
    }
  };

  if (step === 'verify') {
    return (
      <div className="auth-form-container">
        <h1>Verify your email</h1>
        <p>We sent a 6-digit code to <strong>{email}</strong>. Enter it below to continue.</p>

        {error && <div className="auth-error">{error}</div>}

        <form className="auth-form" onSubmit={handleVerify}>
          <div className="form-field">
            <label htmlFor="otp">Verification code</label>
            <input
              id="otp"
              type="text"
              inputMode="numeric"
              placeholder="123456"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              autoFocus
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading || otp.length !== 6}>
            {loading ? 'Verifying...' : 'Verify & continue'}
          </button>
        </form>

        <p className="auth-footer">
          Didn't receive the code?{' '}
          <button
            type="button"
            className="auth-link-btn"
            onClick={handleResend}
            disabled={resendCooldown}
          >
            {resendCooldown ? 'Resent! Check your inbox' : 'Resend code'}
          </button>
        </p>
      </div>
    );
  }

  return (
    <div className="auth-form-container">
      <h1>Create your account</h1>
      <p>Get started with Pally for free.</p>

      {error && <div className="auth-error">{error}</div>}

      <div className="oauth-buttons">
        <button type="button" className="btn btn-oauth" onClick={() => handleOAuth('google')}>
          <svg width="18" height="18" viewBox="0 0 18 18"><path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 01-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/><path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z" fill="#34A853"/><path d="M3.964 10.706A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.038l3.007-2.332z" fill="#FBBC05"/><path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.962L3.964 7.294C4.672 5.166 6.656 3.58 9 3.58z" fill="#EA4335"/></svg>
          Continue with Google
        </button>
        <button type="button" className="btn btn-oauth" onClick={() => handleOAuth('github')}>
          <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>
          Continue with GitHub
        </button>
      </div>

      <div className="auth-divider">
        <span>or</span>
      </div>

      <form className="auth-form" onSubmit={handleRegister}>
        <div className="form-field">
          <label htmlFor="name">Full name</label>
          <input
            id="name"
            type="text"
            placeholder="Jane Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />
          <span className="form-hint">At least 6 characters</span>
        </div>

        <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
          {loading ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="auth-footer">
        Already have an account?{' '}
        <Link to="/login" className="auth-link">
          Log in
        </Link>
      </p>
    </div>
  );
}
