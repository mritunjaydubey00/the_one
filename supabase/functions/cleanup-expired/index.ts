// Supabase Edge Function: cleanup-expired
// Triggered by pg_cron (daily). Marks expired cards, and after a 7-day grace
// period deletes their R2 objects. Cards with legal_hold=true are skipped.
// Compliance: legalCompliance.md — expiry/cleanup and legal hold.

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { S3Client, DeleteObjectCommand } from 'https://esm.sh/@aws-sdk/client-s3@3';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${Deno.env.get('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: Deno.env.get('R2_ACCESS_KEY_ID')!,
    secretAccessKey: Deno.env.get('R2_SECRET_ACCESS_KEY')!,
  },
});

const BUCKET = Deno.env.get('R2_BUCKET_NAME')!;
const GRACE_DAYS = 7;

serve(async (req) => {
  try {
    const now = new Date();
    const graceCutoff = new Date(now.getTime() - GRACE_DAYS * 24 * 60 * 60 * 1000);

    // 1. Find cards expired but not yet deleted and not on legal hold
    const { data: expiredCards, error } = await supabase
      .from('cards')
      .select('id, pages_json, legal_hold, deleted_at, expires_at')
      .lt('expires_at', now.toISOString())
      .is('deleted_at', null)
      .eq('legal_hold', false);

    if (error) throw error;

    let deletedCount = 0;
    for (const card of expiredCards || []) {
      // Only delete R2 objects after grace period
      if (card.expires_at && new Date(card.expires_at) > graceCutoff) continue;

      // Collect R2 keys from pages_json
      const pages = card.pages_json || {};
      const keys: string[] = [];
      for (const p of Object.values(pages)) {
        if ((p as any)?.photoKey) keys.push((p as any).photoKey);
      }
      if (pages.music_track_id) keys.push(`audio/${pages.music_track_id}.mp3`);

      for (const key of keys) {
        try {
          await r2.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
        } catch (e) {
          console.error('R2 delete failed for', key, e);
        }
      }

      await supabase
        .from('cards')
        .update({ deleted_at: now.toISOString() })
        .eq('id', card.id);
      deletedCount++;
    }

    return new Response(JSON.stringify({ ok: true, deleted: deletedCount }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), { status: 500 });
  }
});
