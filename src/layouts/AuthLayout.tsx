import { Outlet, Link } from 'react-router-dom';

export default function AuthLayout() {
  return (
    <div className="auth-layout">
      <div className="auth-layout-sidebar">
        <Link to="/" className="logo">
          Pally
        </Link>
        <p className="auth-tagline">
          Schedule smarter. Grow faster.
        </p>
      </div>
      <div className="auth-layout-main">
        <Outlet />
      </div>
    </div>
  );
}
