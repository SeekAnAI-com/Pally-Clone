import { Outlet, NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  PenSquare,
  BarChart3,
  Image,
  Settings,
  Users,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  Bell,
  MessageSquare,
  Link2,
  Plus,
  UserPlus,
  Search,
  MessagesSquare,
  HelpCircle,
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { usePresence } from '../hooks/usePresence';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/dashboard/calendar', icon: CalendarDays, label: 'Calendar' },
  { to: '/dashboard/compose', icon: PenSquare, label: 'Compose' },
  { to: '/dashboard/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/dashboard/media', icon: Image, label: 'Media Library' },
  { to: '/dashboard/workspace', icon: Users, label: 'Workspace' },
  { to: '/dashboard/settings', icon: Settings, label: 'Settings' },
];

const rightBarIcons = [
  { icon: Bell, label: 'Notifications' },
  { icon: MessageSquare, label: 'Messages' },
  { icon: Link2, label: 'Links' },
  { icon: Plus, label: 'Add' },
  { icon: UserPlus, label: 'People' },
  { icon: Search, label: 'Search' },
  { icon: MessagesSquare, label: 'Chat' },
  { icon: HelpCircle, label: 'Help' },
];

export default function DashboardLayout() {
  const { user } = useAuth();
  const { workspaces, currentWorkspace, switchWorkspace } = useWorkspace();
  const location = useLocation();

  const isCalendarPage = location.pathname === '/dashboard/calendar';

  const { onlineUsers } = usePresence({
    workspaceId: currentWorkspace?.id ?? null,
    userId: user?.id ?? null,
    userName: user?.name ?? user?.email ?? '',
    userAvatarUrl: user?.avatarUrl,
  });

  // Workspace dropdown
  const [wsDropdownOpen, setWsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setWsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter out current user from presence display
  const otherOnlineUsers = onlineUsers.filter((u) => u.userId !== user?.id);

  const firstName = user?.name?.split(' ')[0] ?? user?.email?.split('@')[0] ?? 'User';

  return (
    <div className="dashboard-layout">
      {/* ── Left Sidebar ── */}
      <aside className="dashboard-sidebar">
        <div className="sidebar-logo">Pally</div>

        {/* Workspace Switcher */}
        {workspaces.length > 0 && (
          <div className="ws-switcher" ref={dropdownRef}>
            <button
              className="ws-switcher-btn"
              onClick={() => setWsDropdownOpen(!wsDropdownOpen)}
            >
              <span className="ws-switcher-icon">
                <FolderOpen size={16} />
              </span>
              <span className="ws-switcher-name">
                {currentWorkspace?.name ?? 'Select workspace'}
              </span>
              <ChevronDown size={14} />
            </button>
            {wsDropdownOpen && (
              <div className="ws-switcher-dropdown">
                {workspaces.map((ws) => (
                  <button
                    key={ws.id}
                    className={`ws-switcher-option${ws.id === currentWorkspace?.id ? ' active' : ''}`}
                    onClick={() => {
                      switchWorkspace(ws);
                      setWsDropdownOpen(false);
                    }}
                  >
                    <span className="ws-switcher-option-avatar">
                      {ws.name.charAt(0).toUpperCase()}
                    </span>
                    {ws.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <nav className="sidebar-nav">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/dashboard'}
              className={({ isActive }) =>
                `sidebar-link${isActive ? ' active' : ''}`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Bottom account row */}
        <div className="sidebar-bottom">
          <button className="sidebar-account-btn">
            <span className="sidebar-account-avatar">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} />
              ) : (
                <span>{(user?.name ?? 'U').charAt(0).toUpperCase()}</span>
              )}
            </span>
            <span className="sidebar-account-text">Account &amp; settings</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </aside>

      {/* ── Main Content Area ── */}
      <main className="dashboard-main">
        {/* Top bar */}
        <div className="dashboard-topbar">
          <div className="topbar-left">
            <h1 className="topbar-greeting">Welcome, {firstName}</h1>
          </div>
          <div className="topbar-right">
            {/* Presence Avatars */}
            {isCalendarPage && otherOnlineUsers.length > 0 && (
              <div className="presence-bar">
                <span className="presence-label">
                  {otherOnlineUsers.length} online
                </span>
                <div className="presence-avatars">
                  {otherOnlineUsers.slice(0, 5).map((u) => (
                    <div
                      key={u.userId}
                      className="presence-avatar"
                      title={u.name}
                    >
                      {u.avatarUrl ? (
                        <img src={u.avatarUrl} alt={u.name} />
                      ) : (
                        <span>{u.name.charAt(0).toUpperCase()}</span>
                      )}
                      <span className="presence-dot" />
                    </div>
                  ))}
                  {otherOnlineUsers.length > 5 && (
                    <div className="presence-avatar presence-more">
                      +{otherOnlineUsers.length - 5}
                    </div>
                  )}
                </div>
              </div>
            )}

            <span className="topbar-trial-text">30 days left in trial</span>
            <button className="topbar-cta-btn">Start Free Trial</button>
            <button className="topbar-compose-btn" title="New post">
              <PenSquare size={18} />
            </button>
          </div>
        </div>

        <Outlet />
      </main>

      {/* ── Right Icon Bar ── */}
      <aside className="dashboard-right-bar">
        {rightBarIcons.map(({ icon: Icon, label }) => (
          <button key={label} className="right-bar-icon-btn" title={label}>
            <Icon size={18} />
          </button>
        ))}
      </aside>
    </div>
  );
}
