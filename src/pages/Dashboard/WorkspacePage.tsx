import { useState, useEffect } from 'react';
import {
  Plus,
  Users,
  Mail,
  Shield,
  Crown,
  Pencil,
  Eye,
  Loader2,
  AlertCircle,
  X,
  Trash2,
  UserPlus,
  Check,
  XCircle,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  createWorkspace,
  inviteToWorkspace,
  fetchPendingInvites,
  acceptInvite,
  declineInvite,
  removeMember,
  updateMemberRole,
  deleteWorkspace,
} from '../../services/workspace';
import type { WorkspaceRole, WorkspaceInvite } from '../../types';

const ROLE_ICONS: Record<WorkspaceRole, typeof Crown> = {
  owner: Crown,
  admin: Shield,
  editor: Pencil,
  viewer: Eye,
};

const ROLE_LABELS: Record<WorkspaceRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  editor: 'Editor',
  viewer: 'Viewer',
};

export default function WorkspacePage() {
  const { user, refreshSession } = useAuth();
  const {
    workspaces,
    currentWorkspace,
    members,
    currentUserRole,
    isLoading: wsLoading,
    switchWorkspace,
    refreshWorkspaces,
    refreshMembers,
  } = useWorkspace();

  /* ── local state ─────────────────────────────────── */

  // Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  // Invite modal
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<WorkspaceRole>('editor');
  const [inviting, setInviting] = useState(false);

  // Pending invites for current user
  const [pendingInvites, setPendingInvites] = useState<WorkspaceInvite[]>([]);

  // Role editing
  const [editingMember, setEditingMember] = useState<string | null>(null);

  // Per-item loading
  const [acceptingInviteId, setAcceptingInviteId] = useState<string | null>(null);
  const [decliningInviteId, setDecliningInviteId] = useState<string | null>(null);
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);
  const [invitesLoading, setInvitesLoading] = useState(false);

  // Feedback
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Delete workspace confirmation
  const [confirmDeleteWs, setConfirmDeleteWs] = useState(false);
  const [deletingWs, setDeletingWs] = useState(false);

  /* ── load pending invites ────────────────────────── */

  useEffect(() => {
    if (user?.email) {
      setInvitesLoading(true);
      fetchPendingInvites(user.email)
        .then(({ data, error: e }) => {
          if (e) setError(e);
          else setPendingInvites(data ?? []);
        })
        .catch(() => {
          setError('Failed to load pending invites.');
        })
        .finally(() => setInvitesLoading(false));
    }
  }, [user?.email]);

  /* ── helpers ─────────────────────────────────────── */

  function showSuccess(msg: string) {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 3000);
  }

  const canManage = currentUserRole === 'owner' || currentUserRole === 'admin';
  const hasWorkspaces = workspaces.length > 0 || currentWorkspace !== null;

  /* ── handlers ────────────────────────────────────── */

  async function handleCreate() {
    if (!user || !newName.trim()) return;
    setCreating(true);
    setError(null);
    try {
      await refreshSession();
      const { data, error: e } = await createWorkspace(newName.trim(), user.id);
      if (e) {
        setError(e);
      } else if (data) {
        await refreshWorkspaces();
        switchWorkspace(data);
        setShowCreate(false);
        setNewName('');
        showSuccess('Workspace created!');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create workspace.');
    } finally {
      setCreating(false);
    }
  }

  async function handleInvite() {
    if (!currentWorkspace || !user || !inviteEmail.trim()) return;
    setInviting(true);
    setError(null);
    try {
      await refreshSession();
      const { error: e } = await inviteToWorkspace(
        currentWorkspace.id,
        inviteEmail.trim().toLowerCase(),
        inviteRole,
        user.id,
      );
      if (e) {
        setError(e);
      } else {
        setShowInvite(false);
        setInviteEmail('');
        setInviteRole('editor');
        showSuccess('Invite sent!');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send invite.');
    } finally {
      setInviting(false);
    }
  }

  async function handleAcceptInvite(inviteId: string) {
    if (!user) return;
    setError(null);
    setAcceptingInviteId(inviteId);
    try {
      await refreshSession();
      const { error: e } = await acceptInvite(inviteId, user.id);
      if (e) {
        setError(e);
      } else {
        setPendingInvites((prev) => prev.filter((i) => i.id !== inviteId));
        await refreshWorkspaces();
        showSuccess('Joined workspace!');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to accept invite.');
    } finally {
      setAcceptingInviteId(null);
    }
  }

  async function handleDeclineInvite(inviteId: string) {
    setError(null);
    setDecliningInviteId(inviteId);
    try {
      const { error: e } = await declineInvite(inviteId);
      if (e) setError(e);
      else setPendingInvites((prev) => prev.filter((i) => i.id !== inviteId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to decline invite.');
    } finally {
      setDecliningInviteId(null);
    }
  }

  async function handleRemoveMember(memberId: string) {
    setError(null);
    setRemovingMemberId(memberId);
    try {
      await refreshSession();
      const { error: e } = await removeMember(memberId);
      if (e) setError(e);
      else {
        await refreshMembers();
        showSuccess('Member removed.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove member.');
    } finally {
      setRemovingMemberId(null);
    }
  }

  async function handleUpdateRole(memberId: string, role: WorkspaceRole) {
    setError(null);
    setUpdatingRoleId(memberId);
    try {
      await refreshSession();
      const { error: e } = await updateMemberRole(memberId, role);
      if (e) {
        setError(e);
      } else {
        await refreshMembers();
        setEditingMember(null);
        showSuccess('Role updated.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update role.');
    } finally {
      setUpdatingRoleId(null);
    }
  }

  async function handleDeleteWorkspace() {
    if (!currentWorkspace) return;
    if (!confirmDeleteWs) {
      setConfirmDeleteWs(true);
      return;
    }
    setDeletingWs(true);
    setError(null);
    try {
      await refreshSession();
      const { error: e } = await deleteWorkspace(currentWorkspace.id);
      if (e) {
        setError(e);
      } else {
        setConfirmDeleteWs(false);
        await refreshWorkspaces();
        showSuccess('Workspace deleted.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete workspace.');
    } finally {
      setDeletingWs(false);
    }
  }

  /* ── render ──────────────────────────────────────── */

  if (wsLoading) {
    return (
      <div className="workspace-page">
        <div className="media-loading">
          <Loader2 size={32} className="spin" />
          <p>Loading workspaces…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="workspace-page">
      {/* ── Page Header ── */}
      <div className="workspace-header">
        <div>
          <h1>Workspaces</h1>
          <p>Manage your team workspaces and members</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={18} /> New Workspace
        </button>
      </div>

      {/* ── Feedback ── */}
      {error && (
        <div className="media-error">
          <AlertCircle size={16} />
          <span>{error}</span>
          <button className="media-error-dismiss" onClick={() => setError(null)}>
            <X size={14} />
          </button>
        </div>
      )}
      {success && (
        <div className="ws-success">
          <Check size={16} />
          <span>{success}</span>
        </div>
      )}

      {/* ── Pending Invites ── */}
      {invitesLoading && (
        <div className="ws-section" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
          <Loader2 size={16} className="spin" />
          <span>Loading invites…</span>
        </div>
      )}
      {!invitesLoading && pendingInvites.length > 0 && (
        <div className="ws-section">
          <h2><Mail size={18} /> Pending Invites</h2>
          <div className="ws-invite-list">
            {pendingInvites.map((invite) => (
              <div key={invite.id} className="ws-invite-card">
                <div className="ws-invite-info">
                  <span className="ws-invite-name">{invite.workspace_name}</span>
                  <span className="ws-invite-role">Role: {ROLE_LABELS[invite.role]}</span>
                </div>
                <div className="ws-invite-actions">
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => handleAcceptInvite(invite.id)}
                    disabled={acceptingInviteId === invite.id}
                  >
                    {acceptingInviteId === invite.id ? (
                      <><Loader2 size={14} className="spin" /> Joining…</>
                    ) : (
                      <><Check size={14} /> Accept</>
                    )}
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleDeclineInvite(invite.id)}
                    disabled={decliningInviteId === invite.id}
                  >
                    {decliningInviteId === invite.id ? (
                      <><Loader2 size={14} className="spin" /> Declining…</>
                    ) : (
                      <><XCircle size={14} /> Decline</>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Empty State (no workspaces at all) ── */}
      {!hasWorkspaces && (
        <div className="ws-empty">
          <Users size={48} />
          <h3>No workspaces yet</h3>
          <p>Create a workspace to start collaborating with your team.</p>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <Plus size={18} /> Create Workspace
          </button>
        </div>
      )}

      {/* ── Workspace List ── */}
      {hasWorkspaces && (
        <>
          <div className="ws-section">
            <h2><Users size={18} /> Your Workspaces</h2>
            <div className="ws-list">
              {workspaces.map((ws) => (
                <div
                  key={ws.id}
                  className={`ws-card${currentWorkspace?.id === ws.id ? ' active' : ''}`}
                  onClick={() => switchWorkspace(ws)}
                >
                  <div className="ws-card-avatar">
                    {ws.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="ws-card-info">
                    <span className="ws-card-name">{ws.name}</span>
                    <span className="ws-card-meta">
                      {ws.owner_id === user?.id ? 'Owner' : 'Member'}
                    </span>
                  </div>
                  {currentWorkspace?.id === ws.id && (
                    <span className="ws-card-active-badge">Active</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* ── Current Workspace Management ── */}
          {currentWorkspace && (
            <div className="ws-section">
              {/* Members header + invite button */}
              <div className="ws-section-header">
                <h2>
                  <Users size={18} /> Members of {currentWorkspace.name}
                </h2>
                {canManage && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => setShowInvite(true)}
                  >
                    <UserPlus size={16} /> Invite Member
                  </button>
                )}
              </div>

              {/* Members list */}
              {members.length === 0 ? (
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                  No members loaded yet.
                </p>
              ) : (
                <div className="ws-members-list">
                  {members.map((member) => {
                    const RoleIcon = ROLE_ICONS[member.role];
                    const isMe = member.user_id === user?.id;
                    const isOwner = member.role === 'owner';

                    return (
                      <div key={member.id} className="ws-member-row">
                        <div className="ws-member-avatar">
                          {member.user_avatar_url ? (
                            <img src={member.user_avatar_url} alt="" />
                          ) : (
                            <span>
                              {(member.user_name ?? member.user_email ?? '?')
                                .charAt(0)
                                .toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="ws-member-info">
                          <span className="ws-member-name">
                            {member.user_name ?? member.user_email ?? 'Unknown'}
                            {isMe && <span className="ws-member-you"> (you)</span>}
                          </span>
                          {member.user_email && (
                            <span className="ws-member-email">{member.user_email}</span>
                          )}
                        </div>

                        {/* Role display / edit */}
                        {editingMember === member.id && canManage && !isOwner ? (
                          <div className="ws-role-edit">
                            {(['admin', 'editor', 'viewer'] as WorkspaceRole[]).map((r) => (
                              <button
                                key={r}
                                className={`btn btn-sm${member.role === r ? ' btn-primary' : ' btn-ghost'}`}
                                onClick={() => handleUpdateRole(member.id, r)}
                                disabled={updatingRoleId === member.id}
                              >
                                {updatingRoleId === member.id && member.role !== r ? (
                                  <Loader2 size={12} className="spin" />
                                ) : null}
                                {ROLE_LABELS[r]}
                              </button>
                            ))}
                            <button
                              className="btn btn-sm btn-ghost"
                              onClick={() => setEditingMember(null)}
                              disabled={updatingRoleId === member.id}
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <div className="ws-member-role">
                            <RoleIcon size={14} />
                            <span>{ROLE_LABELS[member.role]}</span>
                            {canManage && !isOwner && !isMe && (
                              <button
                                className="btn-icon"
                                onClick={() => setEditingMember(member.id)}
                                title="Change role"
                              >
                                <ChevronDown size={14} />
                              </button>
                            )}
                          </div>
                        )}

                        {/* Remove button */}
                        {canManage && !isOwner && !isMe && editingMember !== member.id && (
                          <button
                            className="btn-icon ws-member-remove"
                            onClick={() => handleRemoveMember(member.id)}
                            disabled={removingMemberId === member.id}
                            title="Remove member"
                          >
                            {removingMemberId === member.id ? (
                              <Loader2 size={14} className="spin" />
                            ) : (
                              <Trash2 size={14} />
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Danger zone — only for owner */}
              {currentUserRole === 'owner' && (
                <div className="ws-danger-zone">
                  <h3>Danger Zone</h3>
                  <p>
                    Deleting this workspace will remove all members and invites.
                    Posts will remain but won't be associated with any workspace.
                  </p>
                  <button
                    className={`btn ${confirmDeleteWs ? 'btn-danger' : 'btn-danger-ghost'}`}
                    onClick={handleDeleteWorkspace}
                    disabled={deletingWs}
                  >
                    {deletingWs ? (
                      <Loader2 size={16} className="spin" />
                    ) : (
                      <Trash2 size={16} />
                    )}
                    {confirmDeleteWs ? 'Confirm Delete Workspace' : 'Delete Workspace'}
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ── Create Workspace Modal ── */}
      {showCreate && (
        <div className="compose-backdrop" onClick={() => setShowCreate(false)}>
          <div className="compose-modal" onClick={(e) => e.stopPropagation()}>
            <div className="compose-header">
              <h2>Create Workspace</h2>
              <button className="btn-icon" onClick={() => setShowCreate(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="compose-body">
              <div className="form-field">
                <label>Workspace Name</label>
                <input
                  className="compose-input"
                  type="text"
                  placeholder="e.g. Marketing Team"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                  autoFocus
                />
              </div>
            </div>
            <div className="compose-footer">
              <button className="btn btn-ghost" onClick={() => setShowCreate(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleCreate}
                disabled={creating || !newName.trim()}
              >
                {creating ? (
                  <><Loader2 size={16} className="spin" /> Creating…</>
                ) : (
                  'Create'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Invite Member Modal ── */}
      {showInvite && (
        <div className="compose-backdrop" onClick={() => setShowInvite(false)}>
          <div className="compose-modal" onClick={(e) => e.stopPropagation()}>
            <div className="compose-header">
              <h2>Invite Member</h2>
              <button className="btn-icon" onClick={() => setShowInvite(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="compose-body">
              <div className="form-field">
                <label>Email Address</label>
                <input
                  className="compose-input"
                  type="email"
                  placeholder="teammate@example.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleInvite()}
                  autoFocus
                />
              </div>
              <div className="form-field">
                <label>Role</label>
                <select
                  className="compose-select"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as WorkspaceRole)}
                >
                  <option value="admin">Admin — can manage members and invites</option>
                  <option value="editor">Editor — can create and edit posts</option>
                  <option value="viewer">Viewer — read-only access</option>
                </select>
              </div>
            </div>
            <div className="compose-footer">
              <button className="btn btn-ghost" onClick={() => setShowInvite(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleInvite}
                disabled={inviting || !inviteEmail.trim()}
              >
                {inviting ? (
                  <><Loader2 size={16} className="spin" /> Sending…</>
                ) : (
                  'Send Invite'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
