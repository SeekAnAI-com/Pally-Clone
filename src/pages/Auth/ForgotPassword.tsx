import { Link } from 'react-router-dom';

export default function ForgotPassword() {
  return (
    <div className="auth-form-container">
      <h1>Reset your password</h1>
      <p>Enter your email and we'll send you a reset link.</p>

      <form className="auth-form" onSubmit={(e) => e.preventDefault()}>
        <div className="form-field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" placeholder="you@example.com" />
        </div>

        <button type="submit" className="btn btn-primary btn-full">
          Send reset link
        </button>
      </form>

      <p className="auth-footer">
        Remember your password?{' '}
        <Link to="/login" className="auth-link">
          Back to login
        </Link>
      </p>
    </div>
  );
}
