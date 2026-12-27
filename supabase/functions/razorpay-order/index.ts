import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }

    const { cardId, addons } = await req.json();

    // Verify card ownership
    const { data: card } = await supabase
      .from('cards')
      .select('id, owner_id')
      .eq('id', cardId)
      .single();

    if (!card || card.owner_id !== user.id) {
      return new Response(JSON.stringify({ error: 'Card not found' }), { status: 404, headers: corsHeaders });
    }

    // Look up prices server-side from addon_catalog
    const { data: catalog } = await supabase
      .from('addon_catalog')
      .select('code, price_paise, is_bundle, included_codes')
      .in('code', addons)
      .eq('active', true);

    if (!catalog || catalog.length === 0) {
      return new Response(JSON.stringify({ error: 'Invalid addons' }), { status: 400, headers: corsHeaders });
    }

    // Calculate total — expand bundle if selected
    let totalPaise = 0;
    const resolvedAddons: string[] = [];
    for (const item of catalog) {
      if (item.is_bundle) {
        // Bundle includes all codes
        for (const code of item.included_codes) {
          if (!resolvedAddons.includes(code)) resolvedAddons.push(code);
        }
        totalPaise += item.price_paise;
      } else {
        if (!resolvedAddons.includes(item.code)) resolvedAddons.push(item.code);
        totalPaise += item.price_paise;
      }
    }

    // Create Razorpay order
    const razorpayKey = Deno.env.get('RAZORPAY_KEY_ID')!;
    const razorpaySecret = Deno.env.get('RAZORPAY_KEY_SECRET')!;
    const auth = btoa(`${razorpayKey}:${razorpaySecret}`);

    const orderRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: totalPaise,
        currency: 'INR',
        receipt: `card_${cardId.slice(0, 8)}_${Date.now()}`,
        notes: { card_id: cardId, addons: resolvedAddons.join(',') },
      }),
    });

    const order = await orderRes.json();
    if (!order.id) {
      return new Response(JSON.stringify({ error: 'Razorpay order creation failed', details: order }), { status: 500, headers: corsHeaders });
    }

    // Store payment record
    await supabase.from('payments').insert({
      card_id: cardId,
      owner_id: user.id,
      razorpay_order_id: order.id,
      requested_addons: resolvedAddons,
      amount_paise: totalPaise,
      status: 'created',
    });

    return new Response(JSON.stringify({
      orderId: order.id,
      amount: totalPaise,
      currency: 'INR',
      keyId: razorpayKey,
      addons: resolvedAddons,
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: corsHeaders });
  }
});