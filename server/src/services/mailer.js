import nodemailer from 'nodemailer';
import { Resend } from 'resend';

function buildOtpHtml(code, purposeLabel) {
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; border: 1px solid #E2E0E6; border-radius: 16px;">
      <h2 style="color: #18171D; margin: 0 0 8px;">Creators.app</h2>
      <p style="color: #5F5F69; margin: 0 0 24px;">${purposeLabel}</p>
      <div style="font-size: 32px; font-weight: 600; letter-spacing: 8px; color: #18171D; background: #F5F6F9; padding: 16px 24px; border-radius: 12px; text-align: center;">
        ${code}
      </div>
      <p style="color: #5F5F69; font-size: 13px; margin: 24px 0 0;">This code expires in 10 minutes.</p>
    </div>
  `;
}

export async function sendEmail({ to, subject, text, html, previewValue }) {
  const provider = (process.env.EMAIL_PROVIDER || 'console').toLowerCase();

  if (provider === 'nodemailer' && process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });
    await transporter.sendMail({
      from: `Creators.app <${process.env.GMAIL_USER}>`,
      to,
      subject,
      text,
      html,
    });
    return { delivered: true, provider: 'nodemailer' };
  }

  if (provider === 'resend' && process.env.RESEND_API_KEY) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: process.env.RESEND_FROM || 'Creators.app <onboarding@resend.dev>',
      to,
      subject,
      html,
    });
    return { delivered: true, provider: 'resend' };
  }

  console.log(`[MAILER:${provider}] To=${to} | Subject="${subject}" | Preview=${previewValue || text}`);
  return { delivered: false, provider: 'console', devPreview: previewValue };
}

export async function sendOtpEmail(to, code) {
  return sendEmail({
    to,
    subject: `${code} is your Creators.app verification code`,
    text: `Your Creators.app 6-digit verification code is ${code}. It expires in 10 minutes.`,
    html: buildOtpHtml(code, 'Use this 6-digit code to verify your Creators.app account.'),
    previewValue: code,
  });
}

export async function sendPasswordResetEmail(to, resetUrl, code) {
  return sendEmail({
    to,
    subject: 'Reset your Creators.app password',
    text: `Reset your password using this link: ${resetUrl} (or code: ${code}).`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; border: 1px solid #E2E0E6; border-radius: 16px;">
        <h2 style="color: #18171D; margin: 0 0 8px;">Reset your password</h2>
        <p style="color: #5F5F69; margin: 0 0 24px;">Click below to choose a new password for your Creators.app account.</p>
        <a href="${resetUrl}" style="display: inline-block; background: #18171D; color: #FFFFFF; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: 600;">Reset Password</a>
        <p style="color: #5F5F69; font-size: 13px; margin: 24px 0 0;">If you didn't request this, you can safely ignore this email.</p>
      </div>
    `,
    previewValue: resetUrl,
  });
}
