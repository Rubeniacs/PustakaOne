import QRCode from 'qrcode';
import { isSupabaseConfigured, supabase } from './supabaseClient';

const QRIS_API_URL =
  (import.meta.env.VITE_QRIS_API_URL as string | undefined)?.trim().replace(/\/+$/, '') || '';

export interface QrisOrderSession {
  orderId: string;
  gatewayOrderId: string;
  gateway: 'midtrans' | 'xendit' | 'emvco_sandbox';
  amount: number;
  qrString: string;
  qrDataUrl: string;
  expiresAt: string;
  isLiveGateway: boolean;
}

export interface QrisStatusResult {
  status: 'pending' | 'paid' | 'expired' | 'failed';
  paidAt?: string;
}

/**
 * Computes standard EMVCo CRC-16/CCITT-FALSE checksum for QRIS payloads.
 */
function computeCrc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j += 1) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function tlv(tag: string, value: string): string {
  return `${tag}${String(value.length).padStart(2, '0')}${value}`;
}

/**
 * Generates a valid standard EMVCo dynamic QRIS string when running without a live
 * Midtrans/Xendit server configured yet.
 */
function buildEmvcoSandboxQrisString(orderId: string, amount: number): string {
  const merchantAccount =
    tlv('00', 'ID.CO.QRIS.WWW') +
    tlv('01', '936009143000000123') +
    tlv('02', 'ID2026PUSTAKAONE') +
    tlv('03', 'UMI');

  const additionalData = tlv('05', orderId.slice(0, 25));

  const body =
    tlv('00', '01') +
    tlv('01', '12') + // Dynamic QRIS
    tlv('26', merchantAccount) +
    tlv('52', '5942') + // Book Stores MCC
    tlv('53', '360') + // IDR
    tlv('54', String(amount)) +
    tlv('58', 'ID') +
    tlv('59', 'PUSTAKAONE ESCROW') +
    tlv('60', 'PALEMBANG') +
    tlv('61', '30662') +
    tlv('62', additionalData) +
    '6304';

  return `${body}${computeCrc16Ccitt(body)}`;
}

export async function renderQrisDataUrl(qrString: string): Promise<string> {
  return QRCode.toDataURL(qrString, {
    width: 320,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#141413',
      light: '#FFFFFF',
    },
  });
}

export function isLiveQrisConfigured(): boolean {
  return Boolean(QRIS_API_URL);
}

/**
 * Creates a real QRIS payment order via the configured Midtrans/Xendit backend
 * (or generates a valid EMVCo QRIS sandbox payload when backend URL is not yet set).
 */
export async function createQrisOrder(
  amount: number,
  userId?: string | null
): Promise<QrisOrderSession> {
  if (QRIS_API_URL) {
    let authToken = '';
    if (isSupabaseConfigured() && supabase) {
      const { data } = await supabase.auth.getSession();
      authToken = data.session?.access_token || '';
    }

    const endpoint = QRIS_API_URL.includes('supabase.co/functions')
      ? `${QRIS_API_URL}/qris-topup`
      : `${QRIS_API_URL}/api/v1/wallet/topup/qris`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: JSON.stringify({ amount, userId }),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      throw new Error(
        `Gagal membuat tagihan QRIS (${response.status}): ${errBody || 'Server tidak merespons'}`
      );
    }

    const payload = (await response.json()) as {
      orderId: string;
      gatewayOrderId: string;
      gateway: 'midtrans' | 'xendit';
      amount: number;
      qrString: string;
      expiresAt: string;
    };

    const qrDataUrl = await renderQrisDataUrl(payload.qrString);

    return {
      orderId: payload.orderId,
      gatewayOrderId: payload.gatewayOrderId,
      gateway: payload.gateway,
      amount: payload.amount,
      qrString: payload.qrString,
      qrDataUrl,
      expiresAt: payload.expiresAt,
      isLiveGateway: true,
    };
  }

  // Fallback EMVCo QRIS payload (scannable matrix, ready for instant testing before server deploy)
  const gatewayOrderId = `PST-QRIS-${Date.now()}`;
  const qrString = buildEmvcoSandboxQrisString(gatewayOrderId, amount);
  const qrDataUrl = await renderQrisDataUrl(qrString);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  return {
    orderId: gatewayOrderId,
    gatewayOrderId,
    gateway: 'emvco_sandbox',
    amount,
    qrString,
    qrDataUrl,
    expiresAt,
    isLiveGateway: false,
  };
}

/**
 * Checks whether a live Midtrans/Xendit QRIS payment has been settled via webhook.
 */
export async function checkQrisOrderStatus(
  gatewayOrderId: string
): Promise<QrisStatusResult> {
  if (isSupabaseConfigured() && supabase) {
    const { data } = await supabase
      .from('payment_orders')
      .select('status, paid_at')
      .eq('gateway_order_id', gatewayOrderId)
      .maybeSingle<{ status: QrisStatusResult['status']; paid_at?: string | null }>();

    if (data) {
      return {
        status: data.status,
        paidAt: data.paid_at ?? undefined,
      };
    }
  }

  if (QRIS_API_URL && !QRIS_API_URL.includes('supabase.co/functions')) {
    try {
      const res = await fetch(
        `${QRIS_API_URL}/api/v1/wallet/topup/qris/${encodeURIComponent(gatewayOrderId)}`
      );
      if (res.ok) {
        return (await res.json()) as QrisStatusResult;
      }
    } catch {
      // Ignore transient network errors during polling
    }
  }

  return { status: 'pending' };
}
