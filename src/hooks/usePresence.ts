import { useEffect, useRef, useState, useCallback } from 'react';
import { insforge } from '../lib/insforge';
import type { PresenceUser } from '../types';

interface UsePresenceOptions {
  workspaceId: string | null;
  userId: string | null;
  userName: string;
  userAvatarUrl?: string;
}

export function usePresence({
  workspaceId,
  userId,
  userName,
  userAvatarUrl,
}: UsePresenceOptions) {
  const [onlineUsers, setOnlineUsers] = useState<PresenceUser[]>([]);
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const publishPresence = useCallback(
    async (channel: string, event: string) => {
      if (!userId) return;
      try {
        await insforge.realtime.publish(channel, event, {
          userId,
          name: userName,
          avatarUrl: userAvatarUrl ?? '',
          joinedAt: new Date().toISOString(),
        });
      } catch {
        // silent
      }
    },
    [userId, userName, userAvatarUrl],
  );

  useEffect(() => {
    if (!workspaceId || !userId) return;

    const channel = `presence:${workspaceId}`;
    let mounted = true;
    let staleCheckInterval: ReturnType<typeof setInterval> | null = null;

    const handleJoin = (payload: any) => {
      if (!mounted) return;
      const user = payload as PresenceUser;
      if (!user?.userId) return;
      setOnlineUsers((prev) => {
        if (prev.some((u) => u.userId === user.userId)) {
          return prev.map((u) =>
            u.userId === user.userId ? { ...u, joinedAt: user.joinedAt } : u,
          );
        }
        return [...prev, user];
      });
    };

    const handleHeartbeat = (payload: any) => {
      if (!mounted) return;
      const user = payload as PresenceUser;
      if (!user?.userId) return;
      setOnlineUsers((prev) => {
        if (prev.some((u) => u.userId === user.userId)) {
          return prev.map((u) =>
            u.userId === user.userId ? { ...u, joinedAt: user.joinedAt } : u,
          );
        }
        return [...prev, user];
      });
    };

    const handleLeave = (payload: any) => {
      if (!mounted) return;
      const leftUserId = payload?.userId as string;
      if (leftUserId) {
        setOnlineUsers((prev) => prev.filter((u) => u.userId !== leftUserId));
      }
    };

    async function setup() {
      try {
        await insforge.realtime.connect();
        await insforge.realtime.subscribe(channel);

        if (!mounted) return;

        // Announce join
        await publishPresence(channel, 'user_joined');

        insforge.realtime.on('user_joined', handleJoin);
        insforge.realtime.on('user_heartbeat', handleHeartbeat);
        insforge.realtime.on('user_left', handleLeave);

        // Heartbeat every 30s
        heartbeatRef.current = setInterval(() => {
          publishPresence(channel, 'user_heartbeat');
        }, 30_000);

        // Clean stale users every 60s (no heartbeat for >90s)
        staleCheckInterval = setInterval(() => {
          if (!mounted) return;
          const cutoff = Date.now() - 90_000;
          setOnlineUsers((prev) =>
            prev.filter((u) => new Date(u.joinedAt).getTime() > cutoff),
          );
        }, 60_000);
      } catch (err) {
        console.error('[Presence] Failed to setup:', err);
      }
    }

    setup();

    return () => {
      mounted = false;
      if (heartbeatRef.current) {
        clearInterval(heartbeatRef.current);
        heartbeatRef.current = null;
      }
      if (staleCheckInterval) {
        clearInterval(staleCheckInterval);
      }
      // Announce leave
      publishPresence(channel, 'user_left');
      insforge.realtime.off('user_joined', handleJoin);
      insforge.realtime.off('user_heartbeat', handleHeartbeat);
      insforge.realtime.off('user_left', handleLeave);
      insforge.realtime.unsubscribe(channel);
      setOnlineUsers([]);
    };
  }, [workspaceId, userId, publishPresence]);

  return { onlineUsers };
}
