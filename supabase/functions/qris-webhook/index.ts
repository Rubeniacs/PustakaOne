// Supabase Edge Function (Deno): Verified QRIS Webhook (Midtrans SHA-512 / Xendit Token)
// Deploy with: supabase functions deploy qris-webhook --no-verify-jwt

// @ts-nocheck
import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.0';

async function sha512Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-512', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

serve(async (req) => {
  try {
    const body = await req.json();
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') || '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    );

    const xenditToken = req.headers.get('x-callback-token');
    if (xenditToken !== null) {
      const expected = Deno.env.get('XENDIT_WEBHOOK_TOKEN') || '';
      if (!expected || xenditToken !== expected) {
        return new Response('Unauthorized', { status: 401 });
      }
      const refId = body?.data?.reference_id || body?.qr_code?.external_id;
      const status = body?.data?.status || body?.status;
      if (refId && (status === 'SUCCEEDED' || status === 'COMPLETED')) {
        await supabase.rpc('settle_qris_order', { p_gateway_order_id: String(refId) });
      }
      return new Response(JSON.stringify({ received: true }), { status: 200 });
    }

    const serverKey = Deno.env.get('MIDTRANS_SERVER_KEY') || '';
    const { order_id, status_code, gross_amount, signature_key, transaction_status } = body;
    const expectedSig = await sha512Hex(`${order_id}${status_code}${gross_amount}${serverKey}`);
    if (expectedSig !== signature_key) {
      return new Response('Invalid signature', { status: 401 });
    }

    if (transaction_status === 'settlement' || transaction_status === 'capture') {
      await supabase.rpc('settle_qris_order', { p_gateway_order_id: String(order_id) });
    }

    return new Response(JSON.stringify({ received: true }), { status: 200 });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : String(err) }),
      { status: 500 }
    );
  }
});
