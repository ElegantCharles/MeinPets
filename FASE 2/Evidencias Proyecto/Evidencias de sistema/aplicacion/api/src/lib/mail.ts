import { env } from '../config/env';

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

export function mailConfigured(): boolean {
  return Boolean(env.mail.brevoApiKey && env.mail.from);
}

export async function sendMail(message: MailMessage): Promise<void> {
  if (!mailConfigured()) {
    if (env.isProduction) {
      throw new Error('El envío de correos no está configurado');
    }
    console.log(`[correo de desarrollo] Para: ${message.to} · ${message.subject}\n${message.text}`);
    return;
  }

  const response = await fetch(BREVO_URL, {
    method: 'POST',
    headers: {
      'api-key': env.mail.brevoApiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { email: env.mail.from, name: env.mail.fromName },
      to: [{ email: message.to }],
      subject: message.subject,
      textContent: message.text,
    }),
  });

  if (!response.ok) {
    throw new Error(`El proveedor de correo respondió ${response.status}`);
  }
}
