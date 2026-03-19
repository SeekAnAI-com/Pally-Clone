import {
  Plus,
  CalendarClock,
  ListChecks,
  CheckCircle2,
  ChevronDown,
  MessageCircle,
  ArrowRight,
  HelpCircle,
  User,
  Link2,
  Puzzle,
  Zap,
  Phone,
  Headphones,
  ExternalLink,
} from 'lucide-react';

export default function Dashboard() {
  return (
    <div className="dash-home">
      <h2 className="dash-section-heading">Your Latest Activity</h2>

      <div className="dash-columns">
        {/* ── Left Column (35%) ── */}
        <div className="dash-col-left">
          {/* Today's Publishing Card */}
          <div className="dash-card">
            <h3 className="dash-card-title">Today's Publishing</h3>
            <div className="dash-publish-empty">
              <div className="dash-publish-icons">
                <span className="dash-publish-plus-icon">
                  <Plus size={24} />
                </span>
                <span className="dash-publish-schedule-icon">
                  <CalendarClock size={20} />
                </span>
              </div>
              <h4 className="dash-publish-heading">Publish your first post</h4>
              <p className="dash-publish-desc">
                Create, schedule, and publish content across all your social profiles.
              </p>
              <p className="dash-publish-desc">
                Start by composing your first post below.
              </p>
              <button className="dash-btn-outlined">Compose Post</button>
            </div>
          </div>

          {/* To Do Card */}
          <div className="dash-card">
            <h3 className="dash-card-title">To Do</h3>
            <div className="dash-todo-rows">
              <div className="dash-todo-row">
                <div className="dash-todo-left">
                  <ListChecks size={18} className="dash-todo-icon" />
                  <span className="dash-todo-count">0</span>
                </div>
                <a href="#" className="dash-todo-link">Go to Tasks</a>
              </div>
              <div className="dash-todo-row">
                <div className="dash-todo-left">
                  <CheckCircle2 size={18} className="dash-todo-icon" />
                  <span className="dash-todo-count">0</span>
                </div>
                <a href="#" className="dash-todo-link">Open Approvals</a>
              </div>
            </div>
            <button className="dash-btn-outlined dash-btn-full">Go to Inbox</button>
          </div>
        </div>

        {/* ── Right Column (65%) ── */}
        <div className="dash-col-right">
          <div className="dash-card">
            <div className="dash-card-header-row">
              <h3 className="dash-card-title">Your Recent Posts</h3>
              <button className="dash-sort-dropdown">
                <span>Highest Performing</span>
                <ChevronDown size={14} />
              </button>
            </div>

            <div className="dash-posts-placeholder">
              <div className="dash-post-preview-card">
                <span className="dash-post-badge">1</span>
                <div className="dash-post-placeholder-lines">
                  <div className="dash-placeholder-line dash-placeholder-line-long" />
                  <div className="dash-placeholder-line dash-placeholder-line-medium" />
                  <div className="dash-placeholder-line dash-placeholder-line-short" />
                </div>
                <div className="dash-post-comment-count">
                  <MessageCircle size={12} />
                  <span>0</span>
                </div>
              </div>
              <div className="dash-posts-placeholder-text">
                <p className="dash-posts-placeholder-title">
                  Easily compare your top performing posts once you have at least 3 posts per week
                </p>
                <div className="dash-posts-placeholder-divider" />
                <p className="dash-posts-placeholder-sub">
                  Want to learn more about post analytics?{' '}
                  <a href="#" className="dash-link">Read our guide</a>
                </p>
              </div>
            </div>

            <div className="dash-card-footer-row">
              <span className="dash-date-range">Mar 14 – Mar 20, 2026</span>
              <button className="dash-btn-outlined">Post Performance Report</button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Bottom Section: Looking for Something Else ── */}
      <div className="dash-card dash-something-else">
        <div className="dash-something-else-inner">
          <div className="dash-something-main">
            <h3 className="dash-card-title">
              <HelpCircle size={18} />
              Looking for Something Else?
            </h3>
            <div className="dash-links-grid">
              <div className="dash-link-group">
                <div className="dash-link-group-header">
                  <User size={16} />
                  <span>Your Account</span>
                </div>
                <a href="#" className="dash-link">Profile Settings</a>
                <a href="#" className="dash-link">Billing & Plans</a>
                <a href="#" className="dash-link">Notification Preferences</a>
              </div>
              <div className="dash-link-group">
                <div className="dash-link-group-header">
                  <Link2 size={16} />
                  <span>Connect Profile</span>
                </div>
                <a href="#" className="dash-link">Add Social Account</a>
                <a href="#" className="dash-link">Reconnect Profile</a>
                <a href="#" className="dash-link">Manage Connections</a>
              </div>
              <div className="dash-link-group">
                <div className="dash-link-group-header">
                  <Puzzle size={16} />
                  <span>Integrations</span>
                </div>
                <a href="#" className="dash-link">Browse Integrations</a>
                <a href="#" className="dash-link">API Access</a>
                <a href="#" className="dash-link">Webhooks</a>
                <a href="#" className="dash-link">Zapier</a>
              </div>
              <div className="dash-link-group">
                <div className="dash-link-group-header">
                  <Zap size={16} />
                  <span>Power Users</span>
                </div>
                <a href="#" className="dash-link">Keyboard Shortcuts</a>
                <a href="#" className="dash-link">Bulk Scheduling</a>
                <a href="#" className="dash-link">RSS Auto-Publish</a>
              </div>
            </div>
          </div>

          <div className="dash-help-aside">
            <h4 className="dash-help-title">Need Help?</h4>
            <a href="tel:+18005551234" className="dash-help-item">
              <Phone size={14} />
              <span>1-800-555-1234</span>
            </a>
            <a href="#" className="dash-help-item">
              <Headphones size={14} />
              <span>Contact Support</span>
            </a>
            <a href="#" className="dash-help-item">
              <ExternalLink size={14} />
              <span>@PallySupport</span>
            </a>
            <button className="dash-help-ask-btn">
              <ArrowRight size={14} />
              Ask a Question
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
