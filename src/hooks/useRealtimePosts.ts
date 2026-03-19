import { useEffect, useRef } from 'react';
import { insforge } from '../lib/insforge';
import type { ScheduledPost } from '../types';

interface UseRealtimePostsOptions {
  workspaceId: string | null;
  onInsert: (post: ScheduledPost) => void;
  onUpdate: (post: ScheduledPost) => void;
  onDelete: (postId: string) => void;
}

export function useRealtimePosts({
  workspaceId,
  onInsert,
  onUpdate,
  onDelete,
}: UseRealtimePostsOptions) {
  const callbacksRef = useRef({ onInsert, onUpdate, onDelete });
  callbacksRef.current = { onInsert, onUpdate, onDelete };

  useEffect(() => {
    if (!workspaceId) return;

    const channel = `workspace:${workspaceId}:posts`;
    let mounted = true;

    const handleInsert = (payload: any) => {
      if (!mounted) return;
      const post = payload as ScheduledPost;
      if (post?.id) {
        callbacksRef.current.onInsert(post);
      }
    };

    const handleUpdate = (payload: any) => {
      if (!mounted) return;
      const post = payload as ScheduledPost;
      if (post?.id) {
        callbacksRef.current.onUpdate(post);
      }
    };

    const handleDelete = (payload: any) => {
      if (!mounted) return;
      const postId = payload?.id as string;
      if (postId) {
        callbacksRef.current.onDelete(postId);
      }
    };

    async function setup() {
      try {
        await insforge.realtime.connect();
        await insforge.realtime.subscribe(channel);

        if (!mounted) return;

        insforge.realtime.on('INSERT_post', handleInsert);
        insforge.realtime.on('UPDATE_post', handleUpdate);
        insforge.realtime.on('DELETE_post', handleDelete);
      } catch (err) {
        console.error('[Realtime] Failed to subscribe to posts channel:', err);
      }
    }

    setup();

    return () => {
      mounted = false;
      insforge.realtime.off('INSERT_post', handleInsert);
      insforge.realtime.off('UPDATE_post', handleUpdate);
      insforge.realtime.off('DELETE_post', handleDelete);
      insforge.realtime.unsubscribe(channel);
    };
  }, [workspaceId]);
}
