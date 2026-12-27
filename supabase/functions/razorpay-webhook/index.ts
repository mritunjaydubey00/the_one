import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
};

serve(async (req) => {
  try {
    const body = await req.text();
    const signature = req.headers.get('x-razorpay-signature') || '';

    // Verify HMAC SHA256
    const secret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET')!;
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(body));
    const expectedSig = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');

    if (expectedSig !== signature) {
      return new Response(JSON.stringify({ error: 'Invalid signature' }), { status: 400 });
    }

    const event = JSON.parse(body);
    if (event.event !== 'payment.captured') {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    const payment = event.payload.payment.entity;
    const orderId = payment.order_id;
    const paymentId = payment.id;

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Find payment record
    const { data: paymentRecord } = await supabase
      .from('payments')
      .select('id, card_id, requested_addons, status')
      .eq('razorpay_order_id', orderId)
      .single();

    if (!paymentRecord) {
      return new Response(JSON.stringify({ error: 'Payment not found' }), { status: 404 });
    }

    // Idempotency: skip if already paid
    if (paymentRecord.status === 'paid') {
      return new Response(JSON.stringify({ ok: true, already: true }), { status: 200 });
    }

    // Update payment record
    await supabase.from('payments').update({
      razorpay_payment_id: paymentId,
      status: 'paid',
      updated_at: new Date().toISOString(),
    }).eq('id', paymentRecord.id);

    // Unlock card: set status=paid, unlocked_addons, expires_at
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days default

    // Check if extend_1yr addon is included
    const hasExtend = paymentRecord.requested_addons.includes('extend_1yr');
    const finalExpiry = hasExtend
      ? new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000)
      : expiresAt;

    await supabase.from('cards').update({
      status: 'paid',
      unlocked_addons: paymentRecord.requested_addons,
      published_at: now.toISOString(),
      expires_at: finalExpiry.toISOString(),
    }).eq('id', paymentRecord.card_id);

    return new Response(JSON.stringify({ ok: true }), { status: 200 });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
});