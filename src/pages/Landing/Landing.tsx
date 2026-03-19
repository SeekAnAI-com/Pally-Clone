import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div className="landing-page">
      <header className="landing-header">
        <div className="landing-header-inner">
          <Link to="/" className="logo">
            Pally
          </Link>
          <nav className="landing-nav">
            <Link to="/login" className="btn btn-ghost">
              Log in
            </Link>
            <Link to="/register" className="btn btn-primary">
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      <main className="landing-hero">
        <h1>Social media scheduling, simplified.</h1>
        <p>
          Plan, schedule, and publish your social media content from one
          dashboard. Save time and grow your audience.
        </p>
        <Link to="/register" className="btn btn-primary btn-lg">
          Start for free
        </Link>
      </main>
    </div>
  );
}
