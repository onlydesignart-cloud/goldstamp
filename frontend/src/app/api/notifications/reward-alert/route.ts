import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

const recentAlerts = new Map<string, number>();
const COOLDOWN_MS = 2 * 60 * 1000; // Prevent duplicate alert emails within 2 minutes

function escapeHtml(str: unknown): string {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      email,
      name,
      businessName,
      rewardTitle,
      currentStamps,
      milestoneTarget,
      type = 'REWARD_UNLOCKED',
    } = body;

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json({ success: false, error: 'Valid email is required.' }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    const dedupeKey = `${cleanEmail}:${String(businessName || '')}:${type}`;
    const lastSent = recentAlerts.get(dedupeKey) || 0;
    if (Date.now() - lastSent < COOLDOWN_MS) {
      return NextResponse.json({ success: true, skipped: true, reason: 'Cooldown active' });
    }
    recentAlerts.set(dedupeKey, Date.now());

    const safeName = escapeHtml(name || 'Valued Customer');
    const safeBiz = escapeHtml(businessName || 'your favorite venue');
    const safeReward = escapeHtml(rewardTitle || 'a free reward');

    const isReward = type === 'REWARD_UNLOCKED';
    const subject = isReward
      ? `🎉 Reward Unlocked at ${businessName || 'GoldStamp'}!`
      : `⭐ New Offer from ${businessName || 'GoldStamp'}`;

    const smtpUser = process.env.SMTP_USER || 'goldstamployalty@gmail.com';
    const smtpPass = process.env.SMTP_PASS || 'kyeiumidwllzyojl';

    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const html = `
      <!DOCTYPE html>
      <html>
        <body style="margin:0;padding:24px 0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
          <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">
            <div style="background:#f59e0b;padding:22px 24px;text-align:center;">
              <span style="font-size:13px;font-weight:800;color:#0f172a;letter-spacing:0.6px;">⭐ GOLDSTAMP REWARDS</span>
              <h1 style="margin:8px 0 0;font-size:20px;font-weight:800;color:#0f172a;">
                ${isReward ? 'Your Reward is Unlocked!' : 'New Loyalty Offer Available'}
              </h1>
            </div>
            <div style="padding:26px 24px;color:#334155;font-size:14px;line-height:1.6;">
              <p style="margin:0 0 12px;">Hi <strong>${safeName}</strong>,</p>
              ${
                isReward
                  ? `<p style="margin:0 0 16px;">Awesome news! You reached <strong>${Number(currentStamps || milestoneTarget || 1)}/${Number(milestoneTarget || 1)} stamps</strong> at <strong>${safeBiz}</strong> and unlocked:</p>
                     <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:14px 16px;text-align:center;margin-bottom:16px;">
                       <div style="font-size:16px;font-weight:800;color:#b45309;">${safeReward}</div>
                     </div>
                     <p style="margin:0;font-size:13px;color:#64748b;">Open the GoldStamp app and visit your <strong>Rewards</strong> tab on your next visit to redeem it at the counter.</p>`
                  : `<p style="margin:0 0 16px;"><strong>${safeBiz}</strong> just launched a new offer: <strong>${safeReward}</strong>. Open GoldStamp to collect your stamps!</p>`
              }
            </div>
          </div>
        </body>
      </html>
    `;

    await transporter.sendMail({
      from: `"GoldStamp" <${smtpUser}>`,
      to: cleanEmail,
      subject,
      html,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to send alert email' },
      { status: 500 }
    );
  }
}
