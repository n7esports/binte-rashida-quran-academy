import emailjs from '@emailjs/browser';

export interface EmailJsResult {
  ok: boolean;
  error?: string;
}

export function getEmailJsConfig() {
  return {
    serviceId: process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID || 'service_er01ztv',
    templateId: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID || '',
    publicKey: process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY || 'BliE9hNNs1ci-dqSq',
  };
}

export async function sendEmailJsNotification(
  params: Record<string, string | number>
): Promise<EmailJsResult> {
  const { serviceId, templateId, publicKey } = getEmailJsConfig();

  if (!serviceId || !templateId || !publicKey) {
    return {
      ok: false,
      error:
        'EmailJS is not fully configured. Set NEXT_PUBLIC_EMAILJS_SERVICE_ID, NEXT_PUBLIC_EMAILJS_TEMPLATE_ID, and NEXT_PUBLIC_EMAILJS_PUBLIC_KEY in Vercel.',
    };
  }

  try {
    await emailjs.send(serviceId, templateId, params, { publicKey });
    return { ok: true };
  } catch (err: unknown) {
    const status =
      typeof err === 'object' && err !== null && 'status' in err
        ? (err as { status?: number }).status
        : undefined;
    const text =
      typeof err === 'object' && err !== null && 'text' in err
        ? (err as { text?: string }).text
        : String(err);

    if (status === 404) {
      return {
        ok: false,
        error: `EmailJS 404: Service ID (${serviceId}), Template ID (${templateId}), or Public Key was not found in your EmailJS dashboard. Double-check that the template is saved and matches this account.`,
      };
    }

    return { ok: false, error: `EmailJS error (${status ?? 'unknown'}): ${text}` };
  }
}
