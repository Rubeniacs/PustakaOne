import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const app = express();
app.use(express.json());

// Basic CORS for Capacitor Android WebView & Web origins
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-callback-token');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const QRIS_PROVIDER = (process.env.QRIS_PROVIDER || 'midtrans').toLowerCase();
const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY || '';
const MIDTRANS_IS_PRODUCTION = process.env.MIDTRANS_IS_PRODUCTION === 'true';
const XENDIT_API_KEY = process.env.XENDIT_API_KEY || '';
const XENDIT_WEBHOOK_TOKEN = process.env.XENDIT_WEBHOOK_TOKEN || '';

const supabaseAdmin =
  SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
    : null;

// In-memory order status cache for quick status polling when Supabase isn't connected yet
const memoryOrders = new Map<
  string,
  { status: 'pending' | 'paid' | 'expired' | 'failed'; amount: number; paidAt?: string }
>();

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'pustakaone-qris-gateway',
    provider: QRIS_PROVIDER,
    supabaseConnected: Boolean(supabaseAdmin),
  });
});

/**
 * POST /api/v1/wallet/topup/qris
 * Creates a real dynamic QRIS charge via Midtrans Core API or Xendit QRIS API.
 */
app.post('/api/v1/wallet/topup/qris', async (req, res) => {
  try {
    const amount = Number(req.body?.amount);
    const userId = typeof req.body?.userId === 'string' ? req.body.userId : null;

    if (!Number.isFinite(amount) || amount < 10000 || amount > 2000000) {
      res.status(400).json({ error: 'Nominal top-up QRIS harus antara Rp 10.000 - Rp 2.000.000.' });
      return;
    }

    const gatewayOrderId = `PST-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    let qrString = '';
    let rawResponse: unknown = {};

    if (QRIS_PROVIDER === 'xendit') {
      if (!XENDIT_API_KEY) {
        res.status(500).json({ error: 'XENDIT_API_KEY belum dikonfigurasi di server.' });
        return;
      }
      const xenditRes = await fetch('https://api.xendit.co/qr_codes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-version': '2022-07-31',
          Authorization: `Basic ${Buffer.from(`${XENDIT_API_KEY}:`).toString('base64')}`,
        },
        body: JSON.stringify({
          reference_id: gatewayOrderId,
          type: 'DYNAMIC',
          currency: 'IDR',
          amount,
          expires_at: expiresAt,
        }),
      });
      rawResponse = await xenditRes.json();
      if (!xenditRes.ok) {
        res.status(502).json({ error: 'Xendit QRIS API error', details: rawResponse });
        return;
      }
      qrString = (rawResponse as { qr_string?: string }).qr_string || '';
    } else {
      if (!MIDTRANS_SERVER_KEY) {
        res.status(500).json({ error: 'MIDTRANS_SERVER_KEY belum dikonfigurasi di server.' });
        return;
      }
      const midtransBase = MIDTRANS_IS_PRODUCTION
        ? 'https://api.midtrans.com'
        : 'https://api.sandbox.midtrans.com';

      const midtransRes = await fetch(`${midtransBase}/v2/charge`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Basic ${Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString('base64')}`,
        },
        body: JSON.stringify({
          payment_type: 'qris',
          transaction_details: {
            order_id: gatewayOrderId,
            gross_amount: amount,
          },
          qris: {
            acquirer: 'gopay',
          },
          custom_expiry: {
            expiry_duration: 15,
            unit: 'minute',
          },
        }),
      });
      rawResponse = await midtransRes.json();
      if (!midtransRes.ok) {
        res.status(502).json({ error: 'Midtrans Core API error', details: rawResponse });
        return;
      }
      qrString = (rawResponse as { qr_string?: string }).qr_string || '';
    }

    memoryOrders.set(gatewayOrderId, { status: 'pending', amount });

    if (supabaseAdmin && userId) {
      await supabaseAdmin.from('payment_orders').insert({
        user_id: userId,
        gateway: QRIS_PROVIDER === 'xendit' ? 'xendit' : 'midtrans',
        gateway_order_id: gatewayOrderId,
        amount,
        qr_string: qrString,
        status: 'pending',
        expires_at: expiresAt,
        raw_response: rawResponse as Record<string, unknown>,
      });
    }

    res.json({
      orderId: gatewayOrderId,
      gatewayOrderId,
      gateway: QRIS_PROVIDER === 'xendit' ? 'xendit' : 'midtrans',
      amount,
      qrString,
      expiresAt,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Internal server error',
    });
  }
});

/**
 * GET /api/v1/wallet/topup/qris/:gatewayOrderId
 */
app.get('/api/v1/wallet/topup/qris/:gatewayOrderId', async (req, res) => {
  const { gatewayOrderId } = req.params;
  if (supabaseAdmin) {
    const { data } = await supabaseAdmin
      .from('payment_orders')
      .select('status, paid_at')
      .eq('gateway_order_id', gatewayOrderId)
      .maybeSingle<{ status: string; paid_at: string | null }>();
    if (data) {
      res.json({ status: data.status, paidAt: data.paid_at ?? undefined });
      return;
    }
  }
  const cached = memoryOrders.get(gatewayOrderId);
  res.json(cached ? { status: cached.status, paidAt: cached.paidAt } : { status: 'pending' });
});

/**
 * POST /api/v1/webhooks/qris
 * Verifies Midtrans SHA-512 signature or Xendit x-callback-token and atomically settles escrow balance.
 */
app.post('/api/v1/webhooks/qris', async (req, res) => {
  try {
    // Case 1: Xendit QRIS Webhook
    const xenditToken = req.header('x-callback-token');
    if (xenditToken !== undefined) {
      if (!XENDIT_WEBHOOK_TOKEN || xenditToken !== XENDIT_WEBHOOK_TOKEN) {
        res.status(401).json({ error: 'Invalid Xendit callback token' });
        return;
      }
      const refId = req.body?.data?.reference_id || req.body?.qr_code?.external_id;
      const status = req.body?.data?.status || req.body?.status;
      if (refId && (status === 'SUCCEEDED' || status === 'COMPLETED')) {
        await settleOrder(String(refId));
      }
      res.json({ received: true });
      return;
    }

    // Case 2: Midtrans QRIS Webhook
    const { order_id, status_code, gross_amount, signature_key, transaction_status } =
      req.body || {};

    if (!order_id || !signature_key || !MIDTRANS_SERVER_KEY) {
      res.status(400).json({ error: 'Invalid Midtrans webhook payload' });
      return;
    }

    const expectedSig = crypto
      .createHash('sha512')
      .update(`${order_id}${status_code}${gross_amount}${MIDTRANS_SERVER_KEY}`)
      .digest('hex');

    if (expectedSig !== signature_key) {
      res.status(401).json({ error: 'Invalid Midtrans SHA-512 signature' });
      return;
    }

    if (transaction_status === 'settlement' || transaction_status === 'capture') {
      await settleOrder(String(order_id));
    } else if (transaction_status === 'expire' || transaction_status === 'cancel') {
      const existing = memoryOrders.get(String(order_id));
      if (existing) existing.status = 'expired';
      if (supabaseAdmin) {
        await supabaseAdmin
          .from('payment_orders')
          .update({ status: 'expired' })
          .eq('gateway_order_id', String(order_id));
      }
    }

    res.json({ received: true });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Webhook processing error',
    });
  }
});

async function settleOrder(gatewayOrderId: string): Promise<void> {
  const existing = memoryOrders.get(gatewayOrderId);
  if (existing) {
    existing.status = 'paid';
    existing.paidAt = new Date().toISOString();
  }
  if (supabaseAdmin) {
    await supabaseAdmin.rpc('settle_qris_order', {
      p_gateway_order_id: gatewayOrderId,
    });
  }
}

const PORT = Number(process.env.PORT || 4000);
app.listen(PORT, () => {
  console.log(`[PustakaOne QRIS Server] Running on http://localhost:${PORT} (${QRIS_PROVIDER})`);
});
