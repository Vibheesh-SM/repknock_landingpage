import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { defineSecret } from 'firebase-functions/params';

const resendApiKey = defineSecret('RESEND_API_KEY');

/**
 * Automatically sends a confirmation email via Resend when a new
 * waitlist document is created in Cloud Firestore (`waitlist/{emailId}`).
 */
export const sendWaitlistConfirmation = onDocumentCreated(
  {
    document: 'waitlist/{emailId}',
    secrets: [resendApiKey],
  },
  async (event) => {
    const data = event.data?.data();
    if (!data?.email) return;

    const email = String(data.email).trim().toLowerCase();
    const username = data.username ? String(data.username).trim() : '';
    const platform = data.platform === 'IOS' ? 'IOS' : 'ANDROID';
    const displayCallsign = username ? `@${username.toUpperCase()}` : 'FIGHTER';

    const html = `
      <div style="background:#040405;padding:32px 16px;font-family:sans-serif;">
        <div style="background:#0B0C10;border:2px solid #FF4500;max-width:520px;margin:0 auto;padding:32px;color:#F4F4F5;">
          <p style="color:#FF4500;font-size:14px;font-weight:800;letter-spacing:0.18em;margin:0 0 20px;">REPKNOCK</p>
          <h1 style="font-size:24px;margin:0 0 16px;">You are on the beta waitlist.</h1>
          <p style="color:#D4D4D8;font-size:15px;line-height:1.6;">Hey ${displayCallsign}, we reserved your spot for the RepKnock 1v1 push-up battle beta (${platform}).</p>
          <p style="color:#71717A;font-size:12px;margin-top:24px;">RepKnock Arena • On-device AI pose estimation • Zero cloud video storage</p>
        </div>
      </div>
    `;
    const text = `REPKNOCK — BETA WAITLIST CONFIRMED\n\nHey ${displayCallsign}, we reserved your spot for the RepKnock 1v1 push-up battle beta (${platform}).`;

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey.value()}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `waitlist-${email}`,
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL ?? 'RepKnock <beta@repknock.com>',
        to: [email],
        subject: 'You are on the RepKnock beta waitlist',
        html,
        text,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Resend API error (${res.status}): ${errText}`);
    }
  }
);
