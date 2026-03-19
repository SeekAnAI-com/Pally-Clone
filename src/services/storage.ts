import { insforge } from '../lib/insforge';
import type { MediaAsset } from '../types';

const BUCKET = 'media-library';
const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB

export async function uploadMediaFiles(
  files: File[],
  userId: string,
): Promise<{ assets: MediaAsset[]; errors: string[] }> {
  const assets: MediaAsset[] = [];
  const errors: string[] = [];

  for (const file of files) {
    if (file.size > MAX_FILE_SIZE) {
      errors.push(`${file.name} exceeds the 100 MB limit (${(file.size / (1024 * 1024)).toFixed(0)} MB).`);
      continue;
    }

    const timestamp = Date.now();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `${userId}/${timestamp}-${safeName}`;

    const { data: uploadData, error: uploadError } = await insforge.storage
      .from(BUCKET)
      .upload(key, file);

    if (uploadError || !uploadData) {
      errors.push(`Failed to upload ${file.name}: ${uploadError?.message ?? 'Unknown error'}`);
      continue;
    }

    const { data: dbData, error: dbError } = await insforge.database
      .from('media')
      .insert([
        {
          user_id: userId,
          file_name: file.name,
          file_type: file.type,
          file_size: file.size,
          storage_url: uploadData.url,
          storage_key: uploadData.key,
        },
      ])
      .select();

    if (dbError || !dbData?.[0]) {
      errors.push(`Failed to save metadata for ${file.name}: ${dbError?.message ?? 'Unknown error'}`);
      continue;
    }

    assets.push(dbData[0] as MediaAsset);
  }

  return { assets, errors };
}

export async function renameMediaAsset(
  id: string,
  newName: string,
): Promise<{ data: MediaAsset | null; error: string | null }> {
  const { data, error } = await insforge.database
    .from('media')
    .update({ file_name: newName })
    .eq('id', id)
    .select();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data?.[0] as MediaAsset) ?? null, error: null };
}

export async function deleteMediaAsset(
  id: string,
  storageKey: string,
): Promise<{ error: string | null }> {
  const { error: storageError } = await insforge.storage
    .from(BUCKET)
    .remove(storageKey);

  if (storageError) {
    return { error: `Failed to delete file: ${storageError.message}` };
  }

  const { error: dbError } = await insforge.database
    .from('media')
    .delete()
    .eq('id', id);

  if (dbError) {
    return { error: `File deleted but failed to remove record: ${dbError.message}` };
  }

  return { error: null };
}

export async function fetchMediaAssets(): Promise<{
  data: MediaAsset[] | null;
  error: string | null;
}> {
  const { data, error } = await insforge.database
    .from('media')
    .select()
    .order('created_at', { ascending: false });

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as MediaAsset[], error: null };
}
