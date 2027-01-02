import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { S3Client, GetObjectCommand } from 'https://esm.sh/@aws-sdk/client-s3@3';
import { getSignedUrl } from 'https://esm.sh/@aws-sdk/s3-request-presigner@3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${Deno.env.get('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: Deno.env.get('R2_ACCESS_KEY_ID')!,
    secretAccessKey: Deno.env.get('R2_SECRET_ACCESS_KEY')!,
  },
});

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { r2Key, slug, passcode, preview } = await req.json();

    if (!r2Key) {
      return new Response(JSON.stringify({ error: 'Missing r2Key' }), { status: 400, headers: corsHeaders });
    }

    // Allow preview without slug for editor audio track selection
    if (preview && r2Key.startsWith('audio/')) {
      // Generate short-lived presigned GET URL (5 minutes)
      const command = new GetObjectCommand({
        Bucket: Deno.env.get('R2_BUCKET_NAME')!,
        Key: r2Key,
      });

      const signedUrl = await getSignedUrl(r2, command, { expiresIn: 300 });

      return new Response(JSON.stringify({ signedUrl }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Normal card access requires slug verification
    if (!slug) {
      return new Response(JSON.stringify({ error: 'Missing slug' }), { status: 400, headers: corsHeaders });
    }

    // Verify card is accessible using the secure RPC
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!
    );

    const { data } = await supabase.rpc('get_public_card', {
      p_slug: slug,
      p_passcode: passcode || null,
    });

    if (!data || data.status !== 'unlocked') {
      return new Response(JSON.stringify({ error: 'Card not accessible' }), { status: 403, headers: corsHeaders });
    }

    // Generate short-lived presigned GET URL (5 minutes)
    const command = new GetObjectCommand({
      Bucket: Deno.env.get('R2_BUCKET_NAME')!,
      Key: r2Key,
    });

    const signedUrl = await getSignedUrl(r2, command, { expiresIn: 300 });

    return new Response(JSON.stringify({ signedUrl }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: corsHeaders });
  }
});