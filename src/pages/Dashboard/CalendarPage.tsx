import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from '@hello-pangea/dnd';
import {
  ChevronLeft,
  ChevronRight,
  Image,
  Film,
  Loader2,
  X,
  Clock,
  AlertCircle,
  Trash2,
  GripVertical,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { fetchMediaAssets } from '../../services/storage';
import {
  createScheduledPost,
  fetchScheduledPosts,
  deleteScheduledPost,
  updateScheduledPost,
} from '../../services/posts';
import { useRealtimePosts } from '../../hooks/useRealtimePosts';
import type { MediaAsset, ScheduledPost, SocialAccount } from '../../types';

/* ── helpers ─────────────────────────────────────────── */

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const PLATFORMS: SocialAccount['platform'][] = [
  'instagram',
  'twitter',
  'facebook',
  'linkedin',
  'tiktok',
];

function startOfWeek(d: Date): Date {
  const day = d.getDay();
  const diff = d.getDate() - day;
  const s = new Date(d);
  s.setDate(diff);
  s.setHours(0, 0, 0, 0);
  return s;
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function fmtDate(d: Date): string {
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function fmtHour(h: number): string {
  if (h === 0) return '12 AM';
  if (h < 12) return `${h} AM`;
  if (h === 12) return '12 PM';
  return `${h - 12} PM`;
}

function pad2(n: number): string {
  return n.toString().padStart(2, '0');
}

function isVideo(t: string): boolean {
  return t.startsWith('video/');
}

function slotId(dayIdx: number, hour: number): string {
  return `slot-${dayIdx}-${hour}`;
}

function parseSlotId(id: string): { dayIdx: number; hour: number } | null {
  const m = id.match(/^slot-(\d+)-(\d+)$/);
  if (!m) return null;
  return { dayIdx: Number(m[1]), hour: Number(m[2]) };
}

/* ── component ───────────────────────────────────────── */

export default function CalendarPage() {
  const { user, refreshSession } = useAuth();
  const { currentWorkspace } = useWorkspace();

  // Week navigation
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart.getTime()],
  );
  const weekEnd = useMemo(() => {
    const e = addDays(weekStart, 6);
    e.setHours(23, 59, 59, 999);
    return e;
  }, [weekStart.getTime()]);

  // Media library
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [assetsLoading, setAssetsLoading] = useState(true);

  // Scheduled posts
  const [posts, setPosts] = useState<ScheduledPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);

  // Compose modal
  const [modal, setModal] = useState<{
    asset: MediaAsset | null;
    dayIdx: number;
    hour: number;
  } | null>(null);
  const [caption, setCaption] = useState('');
  const [platform, setPlatform] = useState<SocialAccount['platform']>('instagram');
  const [accountHandle, setAccountHandle] = useState('');
  const [scheduleHour, setScheduleHour] = useState(9);
  const [scheduleMinute, setScheduleMinute] = useState(0);
  const [saving, setSaving] = useState(false);

  // Errors & per-post loading
  const [error, setError] = useState<string | null>(null);
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);

  /* ── real-time posts subscription ─────────────────── */

  const handleRealtimeInsert = useCallback(
    (post: ScheduledPost) => {
      // Only add if it falls within the current week view
      const d = new Date(post.scheduled_at);
      if (d >= weekStart && d <= weekEnd) {
        setPosts((prev) => {
          if (prev.some((p) => p.id === post.id)) return prev;
          return [...prev, post];
        });
      }
    },
    [weekStart, weekEnd],
  );

  const handleRealtimeUpdate = useCallback(
    (post: ScheduledPost) => {
      setPosts((prev) => {
        const exists = prev.some((p) => p.id === post.id);
        const d = new Date(post.scheduled_at);
        const inWeek = d >= weekStart && d <= weekEnd;

        if (exists && inWeek) {
          return prev.map((p) => (p.id === post.id ? post : p));
        } else if (exists && !inWeek) {
          // Moved out of this week
          return prev.filter((p) => p.id !== post.id);
        } else if (!exists && inWeek) {
          // Moved into this week
          return [...prev, post];
        }
        return prev;
      });
    },
    [weekStart, weekEnd],
  );

  const handleRealtimeDelete = useCallback((postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  }, []);

  useRealtimePosts({
    workspaceId: currentWorkspace?.id ?? null,
    onInsert: handleRealtimeInsert,
    onUpdate: handleRealtimeUpdate,
    onDelete: handleRealtimeDelete,
  });

  /* ── data loading ────────────────────────────────── */

  useEffect(() => {
    loadAssets();
  }, []);

  useEffect(() => {
    if (user) {
      loadPosts();
    } else {
      setPostsLoading(false);
    }
  }, [user?.id, weekStart.getTime(), currentWorkspace?.id]);

  async function loadAssets() {
    setAssetsLoading(true);
    try {
      await refreshSession();
      const { data, error: e } = await fetchMediaAssets();
      if (e) setError(e);
      else setAssets(data ?? []);
    } catch {
      setError('Failed to load media assets.');
    } finally {
      setAssetsLoading(false);
    }
  }

  async function loadPosts() {
    if (!user) return;
    setPostsLoading(true);
    try {
      await refreshSession();
      const { data, error: e } = await fetchScheduledPosts(
        user.id,
        weekStart.toISOString(),
        weekEnd.toISOString(),
        currentWorkspace?.id,
      );
      if (e) setError(e);
      else setPosts(data ?? []);
    } catch {
      setError('Failed to load scheduled posts.');
    } finally {
      setPostsLoading(false);
    }
  }

  /* ── posts indexed by slot ───────────────────────── */

  const postsBySlot = useMemo(() => {
    const map: Record<string, ScheduledPost[]> = {};
    for (const p of posts) {
      const d = new Date(p.scheduled_at);
      const dayIdx = d.getDay();
      // check if this day falls within the current week
      const weekDay = weekDays[dayIdx];
      if (
        weekDay &&
        d.getFullYear() === weekDay.getFullYear() &&
        d.getMonth() === weekDay.getMonth() &&
        d.getDate() === weekDay.getDate()
      ) {
        const key = slotId(dayIdx, d.getHours());
        if (!map[key]) map[key] = [];
        map[key].push(p);
      }
    }
    return map;
  }, [posts, weekStart.getTime()]);

  /* ── drag & drop ─────────────────────────────────── */

  async function onDragEnd(result: DropResult) {
    const { source, destination, draggableId } = result;
    if (!destination) return;

    // Handle drag from media library to calendar slot
    if (source.droppableId === 'media-library') {
      const slot = parseSlotId(destination.droppableId);
      if (!slot) return;

      const asset = assets.find((a) => a.id === draggableId);
      if (!asset) return;

      // Open compose modal
      setCaption('');
      setPlatform('instagram');
      setAccountHandle('');
      setScheduleHour(slot.hour);
      setScheduleMinute(0);
      setModal({ asset, dayIdx: slot.dayIdx, hour: slot.hour });
      return;
    }

    // Handle drag of existing post card to a new slot (reschedule)
    if (source.droppableId.startsWith('slot-') && destination.droppableId.startsWith('slot-')) {
      const destSlot = parseSlotId(destination.droppableId);
      if (!destSlot) return;

      const post = posts.find((p) => p.id === draggableId);
      if (!post) return;

      const oldDate = new Date(post.scheduled_at);
      const newDate = new Date(weekDays[destSlot.dayIdx]);
      newDate.setHours(destSlot.hour, oldDate.getMinutes(), 0, 0);

      // Optimistic update
      const updatedPost = { ...post, scheduled_at: newDate.toISOString() };
      setPosts((prev) => prev.map((p) => (p.id === post.id ? updatedPost : p)));

      try {
        await refreshSession();
        const { error: e } = await updateScheduledPost(post.id, {
          scheduled_at: newDate.toISOString(),
        });
        if (e) {
          setError(e);
          // Revert on error
          setPosts((prev) => prev.map((p) => (p.id === post.id ? post : p)));
        }
      } catch {
        setPosts((prev) => prev.map((p) => (p.id === post.id ? post : p)));
        setError('Failed to reschedule post.');
      }
    }
  }

  /* ── click on calendar cell ─────────────────────── */

  function handleCellClick(dayIdx: number, hour: number) {
    setCaption('');
    setPlatform('instagram');
    setAccountHandle('');
    setScheduleHour(hour);
    setScheduleMinute(0);
    setModal({ asset: null, dayIdx, hour });
  }

  /* ── save post ───────────────────────────────────── */

  async function handleSave() {
    if (!modal || !user) return;
    if (!accountHandle.trim()) {
      setError('Please enter an account handle.');
      return;
    }

    setSaving(true);
    setError(null);

    const targetDate = new Date(weekDays[modal.dayIdx]);
    targetDate.setHours(scheduleHour, scheduleMinute, 0, 0);

    try {
      await refreshSession();
      const { data, error: e } = await createScheduledPost({
        userId: user.id,
        content: caption,
        mediaUrl: modal.asset?.storage_url ?? '',
        mediaName: modal.asset?.file_name ?? '',
        mediaType: modal.asset?.file_type ?? '',
        platform,
        accountHandle: accountHandle.trim(),
        scheduledAt: targetDate.toISOString(),
        workspaceId: currentWorkspace?.id,
      });

      if (e) {
        setError(e);
      }

      if (data) {
        setPosts((prev) => [...prev, data]);
        setModal(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save post.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePost(postId: string) {
    setDeletingPostId(postId);
    try {
      await refreshSession();
      const { error: e } = await deleteScheduledPost(postId);
      if (e) setError(e);
      else setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch {
      setError('Failed to delete post.');
    } finally {
      setDeletingPostId(null);
    }
  }

  /* ── week navigation ─────────────────────────────── */

  function prevWeek() {
    setWeekStart((w) => addDays(w, -7));
  }
  function nextWeek() {
    setWeekStart((w) => addDays(w, 7));
  }
  function goToday() {
    setWeekStart(startOfWeek(new Date()));
  }

  /* ── render ──────────────────────────────────────── */

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="scheduler">
        {/* Header */}
        <div className="scheduler-header">
          <div>
            <h1>Content Calendar</h1>
            <p>
              {fmtDate(weekDays[0])} – {fmtDate(weekDays[6])}
              {currentWorkspace && (
                <span className="scheduler-workspace-badge">
                  {currentWorkspace.name}
                </span>
              )}
            </p>
          </div>
          <div className="scheduler-nav">
            <button className="btn btn-ghost" onClick={prevWeek}>
              <ChevronLeft size={18} />
            </button>
            <button className="btn btn-ghost" onClick={goToday}>
              Today
            </button>
            <button className="btn btn-ghost" onClick={nextWeek}>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {error && (
          <div className="media-error">
            <AlertCircle size={16} />
            <span>{error}</span>
            <button className="media-error-dismiss" onClick={() => setError(null)}>
              <X size={14} />
            </button>
          </div>
        )}

        <div className="scheduler-body">
          {/* ── Media Library Panel ── */}
          <div className="scheduler-media-panel">
            <h3 className="scheduler-media-title">Media Library</h3>
            {assetsLoading ? (
              <div className="scheduler-media-loading">
                <Loader2 size={24} className="spin" />
              </div>
            ) : assets.length === 0 ? (
              <p className="scheduler-media-empty">
                No media uploaded yet. Go to Media Library to upload assets.
              </p>
            ) : (
              <Droppable droppableId="media-library" isDropDisabled>
                {(provided) => (
                  <div
                    className="scheduler-media-grid"
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                  >
                    {assets.map((asset, index) => (
                      <Draggable
                        key={asset.id}
                        draggableId={asset.id}
                        index={index}
                      >
                        {(dragProvided, snapshot) => (
                          <div
                            ref={dragProvided.innerRef}
                            {...dragProvided.draggableProps}
                            {...dragProvided.dragHandleProps}
                            className={`scheduler-media-item${
                              snapshot.isDragging ? ' dragging' : ''
                            }`}
                          >
                            <div className="scheduler-media-thumb">
                              {isVideo(asset.file_type) ? (
                                <video
                                  src={asset.storage_url}
                                  muted
                                  preload="metadata"
                                />
                              ) : (
                                <img
                                  src={asset.storage_url}
                                  alt={asset.file_name}
                                  loading="lazy"
                                />
                              )}
                              <span className="scheduler-media-badge">
                                {isVideo(asset.file_type) ? (
                                  <Film size={10} />
                                ) : (
                                  <Image size={10} />
                                )}
                              </span>
                            </div>
                            <span className="scheduler-media-name">
                              {asset.file_name}
                            </span>
                            <GripVertical
                              size={14}
                              className="scheduler-media-grip"
                            />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            )}
          </div>

          {/* ── Calendar Grid ── */}
          <div className="scheduler-calendar">
            {/* Day headers */}
            <div className="scheduler-day-headers">
              <div className="scheduler-time-gutter" />
              {weekDays.map((d, i) => {
                const isToday =
                  d.toDateString() === new Date().toDateString();
                return (
                  <div
                    key={i}
                    className={`scheduler-day-header${isToday ? ' today' : ''}`}
                  >
                    <span className="scheduler-day-name">
                      {DAY_NAMES[d.getDay()]}
                    </span>
                    <span className="scheduler-day-date">{d.getDate()}</span>
                  </div>
                );
              })}
            </div>

            {/* Time grid */}
            <div className="scheduler-grid-scroll">
              {postsLoading && (
                <div className="scheduler-grid-loading">
                  <Loader2 size={20} className="spin" />
                </div>
              )}
              {HOURS.map((hour) => (
                <div key={hour} className="scheduler-row">
                  <div className="scheduler-time-gutter">
                    <span className="scheduler-time-label">
                      {fmtHour(hour)}
                    </span>
                  </div>
                  {weekDays.map((_, dayIdx) => {
                    const sid = slotId(dayIdx, hour);
                    const slotPosts = postsBySlot[sid] || [];

                    return (
                      <Droppable key={sid} droppableId={sid}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.droppableProps}
                            className={`scheduler-cell${
                              snapshot.isDraggingOver ? ' drag-over' : ''
                            }`}
                            onClick={() => handleCellClick(dayIdx, hour)}
                          >
                            {slotPosts.map((p, pIdx) => (
                              <Draggable
                                key={p.id}
                                draggableId={p.id}
                                index={pIdx}
                              >
                                {(postDragProvided) => (
                                  <div
                                    ref={postDragProvided.innerRef}
                                    {...postDragProvided.draggableProps}
                                    {...postDragProvided.dragHandleProps}
                                    className={`scheduler-post-card platform-${p.platform}`}
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <div className="scheduler-post-thumb">
                                      {isVideo(p.media_type) ? (
                                        <video
                                          src={p.media_url}
                                          muted
                                          preload="metadata"
                                        />
                                      ) : (
                                        <img
                                          src={p.media_url}
                                          alt={p.media_name}
                                        />
                                      )}
                                    </div>
                                    <div className="scheduler-post-info">
                                      <span className="scheduler-post-platform">
                                        {p.platform}
                                      </span>
                                      <span className="scheduler-post-caption">
                                        {p.content || p.media_name}
                                      </span>
                                      <span className="scheduler-post-time">
                                        <Clock size={10} />
                                        {new Date(p.scheduled_at).toLocaleTimeString(
                                          undefined,
                                          {
                                            hour: 'numeric',
                                            minute: '2-digit',
                                          },
                                        )}
                                      </span>
                                    </div>
                                    <button
                                      className="scheduler-post-delete"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeletePost(p.id);
                                      }}
                                      disabled={deletingPostId === p.id}
                                      title="Remove post"
                                    >
                                      {deletingPostId === p.id ? (
                                        <Loader2 size={12} className="spin" />
                                      ) : (
                                        <Trash2 size={12} />
                                      )}
                                    </button>
                                  </div>
                                )}
                              </Draggable>
                            ))}
                            {provided.placeholder}
                          </div>
                        )}
                      </Droppable>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Compose Modal ── */}
        {modal && (
          <div className="compose-backdrop" onClick={() => setModal(null)}>
            <div
              className="compose-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="compose-header">
                <h2>Schedule Post</h2>
                <button className="btn-icon" onClick={() => setModal(null)}>
                  <X size={18} />
                </button>
              </div>

              <div className="compose-body">
                {/* Preview */}
                {modal.asset && (
                  <div className="compose-preview">
                    {isVideo(modal.asset.file_type) ? (
                      <video
                        src={modal.asset.storage_url}
                        controls
                        muted
                        preload="metadata"
                      />
                    ) : (
                      <img
                        src={modal.asset.storage_url}
                        alt={modal.asset.file_name}
                      />
                    )}
                  </div>
                )}

                {/* Caption */}
                <div className="form-field">
                  <label>Caption</label>
                  <textarea
                    className="compose-caption"
                    rows={3}
                    placeholder="Write your caption..."
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                  />
                </div>

                {/* Platform */}
                <div className="form-field">
                  <label>Platform</label>
                  <select
                    className="compose-select"
                    value={platform}
                    onChange={(e) =>
                      setPlatform(e.target.value as SocialAccount['platform'])
                    }
                  >
                    {PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p.charAt(0).toUpperCase() + p.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Account */}
                <div className="form-field">
                  <label>Account Handle</label>
                  <input
                    className="compose-input"
                    type="text"
                    placeholder="@yourhandle"
                    value={accountHandle}
                    onChange={(e) => setAccountHandle(e.target.value)}
                  />
                </div>

                {/* Schedule time */}
                <div className="form-field">
                  <label>
                    Scheduled for {fmtDate(weekDays[modal.dayIdx])}
                  </label>
                  <div className="compose-time-row">
                    <select
                      className="compose-select"
                      value={scheduleHour}
                      onChange={(e) => setScheduleHour(Number(e.target.value))}
                    >
                      {HOURS.map((h) => (
                        <option key={h} value={h}>
                          {fmtHour(h)}
                        </option>
                      ))}
                    </select>
                    <span>:</span>
                    <select
                      className="compose-select"
                      value={scheduleMinute}
                      onChange={(e) =>
                        setScheduleMinute(Number(e.target.value))
                      }
                    >
                      {[0, 15, 30, 45].map((m) => (
                        <option key={m} value={m}>
                          {pad2(m)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="compose-footer">
                <button
                  className="btn btn-ghost"
                  onClick={() => setModal(null)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <Loader2 size={16} className="spin" /> Saving…
                    </>
                  ) : (
                    'Schedule Post'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DragDropContext>
  );
}
