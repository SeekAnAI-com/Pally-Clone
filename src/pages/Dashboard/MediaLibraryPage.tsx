import { useState, useEffect, useRef } from 'react';
import {
  Upload,
  Image,
  Film,
  AlertCircle,
  Loader2,
  FileUp,
  X,
  Trash2,
  Pencil,
  Check,
  Download,
  Copy,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  uploadMediaFiles,
  fetchMediaAssets,
  deleteMediaAsset,
  renameMediaAsset,
} from '../../services/storage';
import type { MediaAsset } from '../../types';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function isVideo(fileType: string): boolean {
  return fileType.startsWith('video/');
}

const ACCEPTED_TYPES = 'image/*,video/*';

export default function MediaLibraryPage() {
  const { user, refreshSession } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);

  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Detail panel
  const [selected, setSelected] = useState<MediaAsset | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadAssets();
  }, []);

  useEffect(() => {
    if (isRenaming && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [isRenaming]);

  async function loadAssets() {
    setIsLoading(true);
    setError(null);

    try {
      await refreshSession();
      const { data, error: fetchError } = await fetchMediaAssets();
      if (fetchError) {
        setError(fetchError);
      } else {
        setAssets(data ?? []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load media.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files?.length) return;

    setIsUploading(true);
    setError(null);

    try {
      await refreshSession();

      if (!user) {
        setError('You must be logged in to upload files. Please sign in again.');
        return;
      }

      const { assets: newAssets, errors } = await uploadMediaFiles(
        Array.from(files),
        user.id,
      );

      if (errors.length > 0) {
        setError(errors.join('. '));
      }

      if (newAssets.length > 0) {
        setAssets((prev) => [...newAssets, ...prev]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  function openDetail(asset: MediaAsset) {
    setSelected(asset);
    setIsRenaming(false);
    setConfirmDelete(false);
    setCopied(false);
  }

  function closeDetail() {
    setSelected(null);
    setIsRenaming(false);
    setConfirmDelete(false);
    setCopied(false);
  }

  function startRename() {
    if (!selected) return;
    setRenameValue(selected.file_name);
    setIsRenaming(true);
  }

  async function submitRename() {
    if (!selected || !renameValue.trim() || renameValue === selected.file_name) {
      setIsRenaming(false);
      return;
    }

    setIsSaving(true);
    try {
      await refreshSession();
      const { data, error: renameError } = await renameMediaAsset(selected.id, renameValue.trim());
      if (renameError) {
        setError(renameError);
      } else if (data) {
        setAssets((prev) => prev.map((a) => (a.id === data.id ? data : a)));
        setSelected(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rename failed.');
    } finally {
      setIsSaving(false);
      setIsRenaming(false);
    }
  }

  async function handleDelete() {
    if (!selected) return;

    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }

    setIsDeleting(true);
    try {
      await refreshSession();
      const { error: deleteError } = await deleteMediaAsset(selected.id, selected.storage_key);
      if (deleteError) {
        setError(deleteError);
      } else {
        setAssets((prev) => prev.filter((a) => a.id !== selected.id));
        closeDetail();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setIsDeleting(false);
      setConfirmDelete(false);
    }
  }

  async function copyUrl() {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(selected.storage_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Failed to copy URL.');
    }
  }

  return (
    <div className="media-library">
      <div className="media-library-header">
        <div>
          <h1>Media Library</h1>
          <p>{assets.length} asset{assets.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
        >
          {isUploading ? (
            <>
              <Loader2 size={18} className="spin" />
              Uploading…
            </>
          ) : (
            <>
              <Upload size={18} />
              Upload
            </>
          )}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          multiple
          onChange={handleFileChange}
          hidden
        />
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

      {isLoading ? (
        <div className="media-loading">
          <Loader2 size={32} className="spin" />
          <p>Loading media…</p>
        </div>
      ) : assets.length === 0 ? (
        <div className="media-empty">
          <FileUp size={48} />
          <h3>No media yet</h3>
          <p>Upload images and videos to get started.</p>
          <button
            className="btn btn-primary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={18} />
            Upload files
          </button>
        </div>
      ) : (
        <div className="media-grid">
          {assets.map((asset) => (
            <div
              key={asset.id}
              className={`media-card${selected?.id === asset.id ? ' selected' : ''}`}
              onClick={() => openDetail(asset)}
            >
              <div className="media-thumb">
                {isVideo(asset.file_type) ? (
                  <video src={asset.storage_url} muted preload="metadata" />
                ) : (
                  <img src={asset.storage_url} alt={asset.file_name} loading="lazy" />
                )}
                <span className="media-badge">
                  {isVideo(asset.file_type) ? (
                    <Film size={12} />
                  ) : (
                    <Image size={12} />
                  )}
                </span>
              </div>
              <div className="media-info">
                <span className="media-name" title={asset.file_name}>
                  {asset.file_name}
                </span>
                <span className="media-size">{formatFileSize(asset.file_size)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail side panel */}
      {selected && (
        <div className="media-detail-backdrop" onClick={closeDetail}>
          <div className="media-detail-panel" onClick={(e) => e.stopPropagation()}>
            <div className="media-detail-header">
              <h2>Details</h2>
              <button className="btn-icon" onClick={closeDetail}>
                <X size={18} />
              </button>
            </div>

            <div className="media-detail-preview">
              {isVideo(selected.file_type) ? (
                <video src={selected.storage_url} controls muted preload="metadata" />
              ) : (
                <img src={selected.storage_url} alt={selected.file_name} />
              )}
            </div>

            <div className="media-detail-meta">
              <div className="media-detail-field">
                <label>File name</label>
                {isRenaming ? (
                  <div className="media-rename-row">
                    <input
                      ref={renameInputRef}
                      className="media-rename-input"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') submitRename();
                        if (e.key === 'Escape') setIsRenaming(false);
                      }}
                      disabled={isSaving}
                    />
                    <button className="btn-icon" onClick={submitRename} disabled={isSaving}>
                      {isSaving ? <Loader2 size={14} className="spin" /> : <Check size={14} />}
                    </button>
                    <button className="btn-icon" onClick={() => setIsRenaming(false)} disabled={isSaving}>
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="media-detail-value-row">
                    <span className="media-detail-value" title={selected.file_name}>
                      {selected.file_name}
                    </span>
                    <button className="btn-icon" onClick={startRename} title="Rename">
                      <Pencil size={14} />
                    </button>
                  </div>
                )}
              </div>

              <div className="media-detail-field">
                <label>Type</label>
                <span className="media-detail-value">{selected.file_type}</span>
              </div>

              <div className="media-detail-field">
                <label>Size</label>
                <span className="media-detail-value">{formatFileSize(selected.file_size)}</span>
              </div>

              <div className="media-detail-field">
                <label>Uploaded</label>
                <span className="media-detail-value">{formatDate(selected.created_at)}</span>
              </div>

              <div className="media-detail-field">
                <label>URL</label>
                <div className="media-detail-value-row">
                  <span className="media-detail-value media-url-value" title={selected.storage_url}>
                    {selected.storage_url}
                  </span>
                  <button className="btn-icon" onClick={copyUrl} title="Copy URL">
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
            </div>

            <div className="media-detail-actions">
              <a
                className="btn btn-ghost media-detail-btn"
                href={selected.storage_url}
                target="_blank"
                rel="noopener noreferrer"
                download
              >
                <Download size={16} />
                Download
              </a>
              <button
                className={`btn media-detail-btn ${confirmDelete ? 'btn-danger' : 'btn-danger-ghost'}`}
                onClick={handleDelete}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <Loader2 size={16} className="spin" />
                ) : (
                  <Trash2 size={16} />
                )}
                {confirmDelete ? 'Confirm delete' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isUploading && (
        <div className="media-upload-overlay">
          <Loader2 size={40} className="spin" />
          <p>Uploading files…</p>
        </div>
      )}
    </div>
  );
}
