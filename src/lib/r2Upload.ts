import { supabase } from './supabase';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

export async function uploadImageToR2(file: File, cardId?: string): Promise<string> {
  // 1. Get presigned URL from Edge Function
  const { data, error } = await supabase.functions.invoke('r2-upload-url', {
    body: { fileName: file.name, fileType: file.type, cardId },
  });

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Failed to get upload URL');
  }

  // 2. Upload directly to R2 via presigned PUT
  const res = await fetch(data.signedUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type },
    body: file,
  });

  if (!res.ok) {
    throw new Error(`R2 upload failed: ${res.status}`);
  }

  // 3. Return the R2 key — actual serving happens via presigned GET URL through Edge Function
  return data.r2Key;
}