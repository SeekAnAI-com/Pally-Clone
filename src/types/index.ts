export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  owner_id: string;
  created_at: string;
}

export type WorkspaceRole = 'owner' | 'admin' | 'editor' | 'viewer';

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  joined_at: string;
  user_name?: string;
  user_email?: string;
  user_avatar_url?: string;
}

export interface WorkspaceInvite {
  id: string;
  workspace_id: string;
  email: string;
  role: WorkspaceRole;
  invited_by: string;
  status: 'pending' | 'accepted' | 'declined';
  created_at: string;
  workspace_name?: string;
}

export interface SocialAccount {
  id: string;
  workspaceId: string;
  platform: 'instagram' | 'twitter' | 'facebook' | 'linkedin' | 'tiktok';
  handle: string;
  accessToken: string;
  connectedAt: string;
}

export interface MediaAsset {
  id: string;
  user_id: string;
  file_name: string;
  file_type: string;
  file_size: number;
  storage_url: string;
  storage_key: string;
  created_at: string;
}

export interface Post {
  id: string;
  workspaceId: string;
  content: string;
  mediaUrls: string[];
  platforms: SocialAccount['platform'][];
  status: 'draft' | 'scheduled' | 'published' | 'failed';
  scheduledAt?: string;
  publishedAt?: string;
  createdAt: string;
}

export interface ScheduledPost {
  id: string;
  user_id: string;
  workspace_id?: string;
  content: string;
  media_url: string;
  media_name: string;
  media_type: string;
  platform: SocialAccount['platform'];
  account_handle: string;
  scheduled_at: string;
  status: 'scheduled' | 'published' | 'failed';
  created_at: string;
}

export interface PresenceUser {
  userId: string;
  name: string;
  avatarUrl?: string;
  joinedAt: string;
}
