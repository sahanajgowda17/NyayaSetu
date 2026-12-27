/**
 * Zero-dependency transactional email adapter for password-reset links.
 * Sends via an env-configured HTTPS email API (e.g., Resend / Brevo) when set.
 * Never logs raw reset tokens or email addresses in production.
 */
export async function sendPasswordResetEmail(
  recipientEmail: string,
  resetToken: string
): Promise<{ delivered: boolean; mode: 'api' | 'unconfigured' }> {
  const apiUrl = process.env.EMAIL_API_URL?.trim();
  const apiKey = process.env.EMAIL_API_KEY?.trim();
  const fromAddress = process.env.EMAIL_FROM?.trim();
  const appBase = process.env.PUBLIC_APP_URL?.trim()?.replace(/\/$/, '') ?? '';

  if (!apiUrl || !apiKey || !fromAddress) {
    return { delivered: false, mode: 'unconfigured' };
  }

  const resetLink = appBase
    ? `${appBase}/vault?resetToken=${encodeURIComponent(resetToken)}`
    : `Token: ${resetToken}`;

  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      from: fromAddress,
      to: [recipientEmail],
      subject: 'NyayaSetu Password Reset Request',
      text: `You requested a password reset for your NyayaSetu account.\n\nUse this single-use link/token (expires in 30 minutes):\n${resetLink}\n\nIf you did not request this, ignore this email.`,
    }),
  });

  if (!res.ok) {
    throw new Error(`Email API delivery failed with HTTP ${res.status}`);
  }
  return { delivered: true, mode: 'api' };
}
