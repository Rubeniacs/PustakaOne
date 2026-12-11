// Supabase Edge Function (Deno): Create Dynamic QRIS via Midtrans Core API or Xendit QRIS
// Deploy with: supabase functions deploy qris-topup

// @ts-nocheck
import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { amount, userId } = await req.json();
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount < 10000 || numericAmount > 2000000) {
      return new Response(
        JSON.stringify({ error: 'Nominal top-up QRIS harus antara Rp 10.000 - Rp 2.000.000.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const provider = (Deno.env.get('QRIS_PROVIDER') || 'midtrans').toLowerCase();
    const gatewayOrderId = `PST-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    let qrString = '';
    let rawResponse: Record<string, unknown> = {};

    if (provider === 'xendit') {
      const apiKey = Deno.env.get('XENDIT_API_KEY') || '';
      const res = await fetch('https://api.xendit.co/qr_codes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-version': '2022-07-31',
          Authorization: `Basic ${btoa(`${apiKey}:`)}`,
        },
        body: JSON.stringify({
          reference_id: gatewayOrderId,
          type: 'DYNAMIC',
          currency: 'IDR',
          amount: numericAmount,
          expires_at: expiresAt,
        }),
      });
      rawResponse = await res.json();
      if (!res.ok) throw new Error(JSON.stringify(rawResponse));
      qrString = String(rawResponse.qr_string || '');
    } else {
      const serverKey = Deno.env.get('MIDTRANS_SERVER_KEY') || '';
      const isProd = Deno.env.get('MIDTRANS_IS_PRODUCTION') === 'true';
      const base = isProd ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com';

      const res = await fetch(`${base}/v2/charge`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Basic ${btoa(`${serverKey}:`)}`,
        },
        body: JSON.stringify({
          payment_type: 'qris',
          transaction_details: {
            order_id: gatewayOrderId,
            gross_amount: numericAmount,
          },
          qris: { acquirer: 'gopay' },
          custom_expiry: { expiry_duration: 15, unit: 'minute' },
        }),
      });
      rawResponse = await res.json();
      if (!res.ok) throw new Error(JSON.stringify(rawResponse));
      qrString = String(rawResponse.qr_string || '');
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') || '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    );

    if (userId) {
      await supabase.from('payment_orders').insert({
        user_id: userId,
        gateway: provider === 'xendit' ? 'xendit' : 'midtrans',
        gateway_order_id: gatewayOrderId,
        amount: numericAmount,
        qr_string: qrString,
        status: 'pending',
        expires_at: expiresAt,
        raw_response: rawResponse,
      });
    }

    return new Response(
      JSON.stringify({
        orderId: gatewayOrderId,
        gatewayOrderId,
        gateway: provider === 'xendit' ? 'xendit' : 'midtrans',
        amount: numericAmount,
        qrString,
        expiresAt,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
