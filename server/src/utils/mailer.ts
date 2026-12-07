import nodemailer from 'nodemailer';
import { env } from '../config/env';

export interface EmailPayload {
  to: string;
  toName: string;
  fromUserName: string;
  alertTime: Date;
  mapsLink: string | null;
  message: string | null;
  isDemo: boolean;
}

export type NotificationResult = {
  delivered: boolean;
  status: 'ACCEPTED_BY_SMTP' | 'SIMULATED' | 'FAILED';
  smtpResponse: string | null;
  errorMessage: string | null;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEmailHtml(payload: EmailPayload): string {
  const timeStr = escapeHtml(payload.alertTime.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }));
  const safeToName = escapeHtml(payload.toName);
  const safeFromName = escapeHtml(payload.fromUserName);
  const safeMapsLink = payload.mapsLink ? escapeHtml(payload.mapsLink) : null;

  const locationSection = safeMapsLink
    ? `<p>📍 <strong>Live Location:</strong> <a href="${safeMapsLink}" style="color:#1d4ed8">${safeMapsLink}</a></p>
       <p style="color:#6b7280;font-size:12px">⚠ Location is a one-time snapshot from the moment of SOS. It is not continuously tracked.</p>`
    : `<p>📍 <strong>Location:</strong> Not available (location permission was not granted or device was unavailable).</p>`;

  const demoWarning = payload.isDemo
    ? `<div style="background:#fef3c7;border:1px solid #fbbf24;border-radius:8px;padding:12px;margin:16px 0">
         <strong>⚠ DEMO MODE ALERT</strong><br>
         This is a simulated alert from a college SEPM project prototype. No real emergency has occurred.
         This notification was sent for safe testing purposes only.
       </div>`
    : '';

  const customMessage = payload.message
    ? `<p><strong>Message:</strong> ${escapeHtml(payload.message)}</p>`
    : '';

  return `<!DOCTYPE html>
<html>
<body style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#1e293b">
  <div style="background:#ef4444;border-radius:12px;padding:20px;text-align:center;margin-bottom:24px">
    <h1 style="color:white;margin:0;font-size:28px">🚨 EMERGENCY ALERT</h1>
    <p style="color:#fecaca;margin:8px 0 0">Smart Emergency SOS System</p>
  </div>
  ${demoWarning}
  <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:20px;margin-bottom:20px">
    <p>Dear ${safeToName},</p>
    <p><strong>${safeFromName}</strong> has triggered an emergency SOS alert.</p>
    <p>🕐 <strong>Alert Time:</strong> ${timeStr}</p>
    ${locationSection}
    ${customMessage}
  </div>
  <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:12px">
    <p style="margin:0;font-size:12px;color:#1e40af">
      ⚠ This notification was sent automatically by Smart Emergency SOS, a college project prototype.
      It is not a certified emergency service. In a real emergency, contact official emergency services immediately.
    </p>
  </div>
  <p style="font-size:11px;color:#94a3b8;margin-top:16px">
    Accepted by SMTP server does NOT guarantee this email was read. This system records delivery to the SMTP relay only.
  </p>
</body>
</html>`;
}

/**
 * Sends (or simulates) a single emergency notification email.
 * - In Demo Mode: logs simulated result without connecting to SMTP.
 * - In Live Mode: attempts real SMTP delivery using configured credentials.
 *   Records 'ACCEPTED_BY_SMTP' only — this means the SMTP server accepted the message,
 *   NOT that the recipient opened or read it.
 */
export async function sendNotificationEmail(payload: EmailPayload): Promise<NotificationResult> {
  if (payload.isDemo) {
    // Demo Mode: safe simulation — no network call, no real email
    return {
      delivered: false,
      status: 'SIMULATED',
      smtpResponse: '[DEMO] No email sent — Demo Mode is active.',
      errorMessage: null,
    };
  }

  if (!env.smtp.host || !env.smtp.user || !env.smtp.pass) {
    return {
      delivered: false,
      status: 'FAILED',
      smtpResponse: null,
      errorMessage: 'SMTP credentials are not configured. Enable Demo Mode or configure SMTP.',
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });

    const info = await transporter.sendMail({
      from: env.smtp.from,
      to: `"${payload.toName}" <${payload.to}>`,
      subject: `🚨 Emergency SOS Alert from ${payload.fromUserName}`,
      html: buildEmailHtml(payload),
    });

    return {
      delivered: true,
      status: 'ACCEPTED_BY_SMTP',
      smtpResponse: info.messageId ?? 'Accepted',
      errorMessage: null,
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'SMTP delivery failed';
    // Log internally but never expose SMTP credentials or full stack in the response
    console.error('[Mailer] SMTP error (details withheld from client):', msg);
    return {
      delivered: false,
      status: 'FAILED',
      smtpResponse: null,
      errorMessage: 'Email delivery attempt failed. Check SMTP configuration.',
    };
  }
}
