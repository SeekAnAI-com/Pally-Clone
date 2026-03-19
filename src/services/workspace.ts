import { insforge } from '../lib/insforge';
import type { Workspace, WorkspaceMember, WorkspaceInvite, WorkspaceRole } from '../types';

export async function createWorkspace(
  name: string,
  ownerId: string,
): Promise<{ data: Workspace | null; error: string | null }> {
  // Use SECURITY DEFINER function to atomically create workspace + owner member
  const { data, error } = await insforge.database.rpc('create_workspace_with_owner', {
    ws_name: name,
    ws_owner_id: ownerId,
  });

  if (error) return { data: null, error: error.message };

  const row = data?.[0] as { ws_id: string; ws_created_at: string } | undefined;
  if (!row) return { data: null, error: 'Failed to create workspace.' };

  return {
    data: {
      id: row.ws_id,
      name,
      owner_id: ownerId,
      created_at: row.ws_created_at,
    },
    error: null,
  };
}

export async function fetchUserWorkspaces(
  userId: string,
): Promise<{ data: Workspace[] | null; error: string | null }> {
  // Get workspace IDs where user is a member
  const { data: memberships, error: memberError } = await insforge.database
    .from('workspace_members')
    .select()
    .eq('user_id', userId);

  if (memberError) return { data: null, error: memberError.message };
  if (!memberships?.length) return { data: [], error: null };

  const workspaceIds = (memberships as WorkspaceMember[]).map((m) => m.workspace_id);

  const { data, error } = await insforge.database
    .from('workspaces')
    .select()
    .in('id', workspaceIds)
    .order('created_at', { ascending: false });

  if (error) return { data: null, error: error.message };
  return { data: data as Workspace[], error: null };
}

export async function fetchWorkspaceMembers(
  workspaceId: string,
): Promise<{ data: WorkspaceMember[] | null; error: string | null }> {
  const { data, error } = await insforge.database.rpc('get_workspace_members', {
    p_workspace_id: workspaceId,
  });

  if (error) return { data: null, error: error.message };
  return { data: data as WorkspaceMember[], error: null };
}

export async function inviteToWorkspace(
  workspaceId: string,
  email: string,
  role: WorkspaceRole,
  invitedBy: string,
): Promise<{ data: WorkspaceInvite | null; error: string | null }> {
  const { data, error } = await insforge.database
    .from('workspace_invites')
    .insert([
      {
        workspace_id: workspaceId,
        email,
        role,
        invited_by: invitedBy,
        status: 'pending',
      },
    ])
    .select();

  if (error) return { data: null, error: error.message };
  return { data: data?.[0] as WorkspaceInvite ?? null, error: null };
}

export async function fetchPendingInvites(
  email: string,
): Promise<{ data: WorkspaceInvite[] | null; error: string | null }> {
  const { data, error } = await insforge.database
    .from('workspace_invites')
    .select()
    .eq('email', email)
    .eq('status', 'pending');

  if (error) return { data: null, error: error.message };

  // Fetch workspace names for each invite
  if (data?.length) {
    const invites = data as WorkspaceInvite[];
    const wsIds = [...new Set(invites.map((i) => i.workspace_id))];
    const { data: workspaces } = await insforge.database
      .from('workspaces')
      .select()
      .in('id', wsIds);

    const wsMap = new Map((workspaces as Workspace[] ?? []).map((w) => [w.id, w.name]));
    for (const invite of invites) {
      invite.workspace_name = wsMap.get(invite.workspace_id) ?? 'Unknown';
    }
    return { data: invites, error: null };
  }

  return { data: data as WorkspaceInvite[], error: null };
}

export async function acceptInvite(
  inviteId: string,
  userId: string,
): Promise<{ error: string | null }> {
  const { error } = await insforge.database.rpc('accept_workspace_invite', {
    p_invite_id: inviteId,
    p_user_id: userId,
  });

  if (error) return { error: error.message };
  return { error: null };
}

export async function declineInvite(
  inviteId: string,
): Promise<{ error: string | null }> {
  const { error } = await insforge.database
    .from('workspace_invites')
    .update({ status: 'declined' })
    .eq('id', inviteId);

  if (error) return { error: error.message };
  return { error: null };
}

export async function removeMember(
  memberId: string,
): Promise<{ error: string | null }> {
  const { error } = await insforge.database
    .from('workspace_members')
    .delete()
    .eq('id', memberId);

  if (error) return { error: error.message };
  return { error: null };
}

export async function updateMemberRole(
  memberId: string,
  role: WorkspaceRole,
): Promise<{ error: string | null }> {
  const { error } = await insforge.database
    .from('workspace_members')
    .update({ role })
    .eq('id', memberId);

  if (error) return { error: error.message };
  return { error: null };
}

export async function deleteWorkspace(
  workspaceId: string,
): Promise<{ error: string | null }> {
  // Delete members first
  await insforge.database
    .from('workspace_members')
    .delete()
    .eq('workspace_id', workspaceId);

  // Delete invites
  await insforge.database
    .from('workspace_invites')
    .delete()
    .eq('workspace_id', workspaceId);

  const { error } = await insforge.database
    .from('workspaces')
    .delete()
    .eq('id', workspaceId);

  if (error) return { error: error.message };
  return { error: null };
}
