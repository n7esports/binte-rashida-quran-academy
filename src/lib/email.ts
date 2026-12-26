import { Resend } from 'resend';
import nodemailer from 'nodemailer';

interface EmailPayload {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
}

export async function sendEmail(payload: EmailPayload): Promise<{ sent: boolean; provider: string }> {
  const from =
    process.env.EMAIL_FROM || 'Binte Rashida Quran Academy <noreply@binterashidaacademy.com>';

  if (process.env.RESEND_API_KEY) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      await resend.emails.send({
        from,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      });
      return { sent: true, provider: 'resend' };
    } catch (error) {
      console.error('[email:resend] Failed to send email:', error);
    }
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 465),
        secure: process.env.SMTP_SECURE !== 'false',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      await transporter.sendMail({
        from,
        to: Array.isArray(payload.to) ? payload.to.join(', ') : payload.to,
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      });
      return { sent: true, provider: 'smtp' };
    } catch (error) {
      console.error('[email:smtp] Failed to send email:', error);
    }
  }

  // Graceful no-op in local dev when email provider keys are not configured
  console.info('[email:preview]', { to: payload.to, subject: payload.subject });
  return { sent: false, provider: 'none' };
}

export function buildTrialConfirmationEmail(params: {
  referenceCode: string;
  parentName: string;
  studentName: string;
  programTitle: string;
  weeklyFrequency: number;
  preferredDays: string[];
  timeWindow: string;
  adhdSupport: boolean;
}) {
  const subject = `3-Day Free Trial Request Received — ${params.referenceCode}`;
  const text = [
    `Assalam o Alaikum ${params.parentName},`,
    ``,
    `Thank you for booking a 3-Day Free Trial with Binte Rashida Quran Academy.`,
    `Reference Code: ${params.referenceCode}`,
    `Student: ${params.studentName}`,
    `Program: ${params.programTitle}`,
    `Schedule: ${params.weeklyFrequency} classes/week (${params.preferredDays.join(', ')})`,
    `Preferred Time: ${params.timeWindow}`,
    params.adhdSupport ? `Specialised Support: ADHD / individual pacing requested` : '',
    ``,
    `We will confirm your trial session shortly via WhatsApp or email.`,
    `JazakAllah Khair,`,
    `Binte Rashida Quran Academy`,
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; color: #27403A; max-width: 560px; margin: 0 auto; background: #FAFDF8; border: 1px solid #B1D3B9; border-radius: 16px; padding: 28px;">
      <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.12em; color: #4B7268; margin: 0 0 8px;">Binte Rashida Quran Academy</p>
      <h2 style="font-family: Georgia, serif; font-size: 26px; margin: 0 0 12px; color: #27403A;">Trial Request Confirmed</h2>
      <p style="line-height: 1.6; margin: 0 0 16px;">Assalam o Alaikum ${params.parentName}, thank you for requesting your 3 Days Free Trial. Here is your summary:</p>
      <div style="background: #E6F2DD; border-radius: 12px; padding: 16px; margin-bottom: 18px;">
        <p style="margin: 4px 0;"><strong>Reference Code:</strong> ${params.referenceCode}</p>
        <p style="margin: 4px 0;"><strong>Student:</strong> ${params.studentName}</p>
        <p style="margin: 4px 0;"><strong>Program:</strong> ${params.programTitle}</p>
        <p style="margin: 4px 0;"><strong>Schedule:</strong> ${params.weeklyFrequency} classes/week (${params.preferredDays.join(', ')})</p>
        <p style="margin: 4px 0;"><strong>Time Window:</strong> ${params.timeWindow}</p>
        ${params.adhdSupport ? `<p style="margin: 4px 0;"><strong>Specialised Support:</strong> ADHD / individual pacing requested</p>` : ''}
      </div>
      <p style="line-height: 1.6; font-size: 14px; color: #4B7268;">We will reach out shortly via WhatsApp or email to confirm your exact session timings.</p>
    </div>
  `;

  return { subject, text, html };
}

export function buildAbsenceAlertEmail(params: {
  studentName: string;
  classDate: string;
}) {
  const subject = `Attendance Alert: Missed Class for ${params.studentName}`;
  const text = `Assalam o Alaikum,\n\nWe wanted to let you know that ${params.studentName} missed the scheduled Quran class on ${params.classDate}. Please reply on WhatsApp if you would like to reschedule.\n\nJazakAllah Khair,\nBinte Rashida Quran Academy`;
  const html = `
    <div style="font-family: Inter, Arial, sans-serif; color: #27403A; max-width: 560px; margin: 0 auto; background: #FAFDF8; border: 1px solid #B1D3B9; border-radius: 16px; padding: 28px;">
      <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.12em; color: #4B7268; margin: 0 0 8px;">Attendance Alert</p>
      <h2 style="font-family: Georgia, serif; font-size: 24px; margin: 0 0 12px;">Missed Class Notification</h2>
      <p style="line-height: 1.6;">Assalam o Alaikum,</p>
      <p style="line-height: 1.6;">${params.studentName} was marked <strong>absent</strong> for the scheduled class on <strong>${params.classDate}</strong>. Please contact us on WhatsApp if you would like to arrange a makeup lesson or adjust the schedule.</p>
      <p style="font-size: 13px; color: #4B7268; margin-top: 20px;">JazakAllah Khair — Binte Rashida Quran Academy</p>
    </div>
  `;
  return { subject, text, html };
}
