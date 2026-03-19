import { insforge } from '../lib/insforge';
import type { ScheduledPost, SocialAccount } from '../types';

export async function createScheduledPost(params: {
  userId: string;
  content: string;
  mediaUrl: string;
  mediaName: string;
  mediaType: string;
  platform: SocialAccount['platform'];
  accountHandle: string;
  scheduledAt: string;
  workspaceId?: string;
}): Promise<{ data: ScheduledPost | null; error: string | null }> {
  const row: Record<string, unknown> = {
    user_id: params.userId,
    content: params.content,
    media_url: params.mediaUrl,
    media_name: params.mediaName,
    media_type: params.mediaType,
    platform: params.platform,
    account_handle: params.accountHandle,
    scheduled_at: params.scheduledAt,
    status: 'scheduled',
  };
  if (params.workspaceId) {
    row.workspace_id = params.workspaceId;
  }

  const { data, error } = await insforge.database
    .from('posts')
    .insert([row])
    .select();

  if (error) {
    return { data: null, error: error.message };
  }

  const post = data?.[0] as ScheduledPost | undefined;
  if (!post) {
    return { data: null, error: 'Failed to create post record.' };
  }

  // Create a scheduled job in the InsForge job queue
  const { error: jobError } = await insforge.database
    .from('scheduled_jobs')
    .insert([
      {
        post_id: post.id,
        user_id: params.userId,
        execute_at: params.scheduledAt,
        job_type: 'publish_post',
        payload: JSON.stringify({
          post_id: post.id,
          platform: params.platform,
          account_handle: params.accountHandle,
        }),
        status: 'pending',
      },
    ]);

  if (jobError) {
    return { data: post, error: `Post saved but job scheduling failed: ${jobError.message}` };
  }

  return { data: post, error: null };
}

export async function fetchScheduledPosts(
  userId: string,
  weekStart: string,
  weekEnd: string,
  workspaceId?: string,
): Promise<{ data: ScheduledPost[] | null; error: string | null }> {
  let query = insforge.database
    .from('posts')
    .select()
    .gte('scheduled_at', weekStart)
    .lte('scheduled_at', weekEnd)
    .order('scheduled_at', { ascending: true });

  if (workspaceId) {
    query = query.eq('workspace_id', workspaceId);
  } else {
    query = query.eq('user_id', userId);
  }

  const { data, error } = await query;

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as ScheduledPost[], error: null };
}

export async function updateScheduledPost(
  postId: string,
  updates: Partial<Pick<ScheduledPost, 'content' | 'scheduled_at' | 'platform' | 'account_handle'>>,
): Promise<{ data: ScheduledPost | null; error: string | null }> {
  const { data, error } = await insforge.database
    .from('posts')
    .update(updates)
    .eq('id', postId)
    .select();

  if (error) return { data: null, error: error.message };
  return { data: data?.[0] as ScheduledPost ?? null, error: null };
}

export async function deleteScheduledPost(
  postId: string,
): Promise<{ error: string | null }> {
  // Remove the scheduled job first
  const { error: jobError } = await insforge.database
    .from('scheduled_jobs')
    .delete()
    .eq('post_id', postId);

  if (jobError) {
    return { error: `Failed to remove scheduled job: ${jobError.message}` };
  }

  const { error } = await insforge.database
    .from('posts')
    .delete()
    .eq('id', postId);

  if (error) {
    return { error: error.message };
  }

  return { error: null };
}
