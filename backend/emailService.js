/**
 * Fitwise — Nodemailer Gmail SMTP Lead Delivery Service
 * 
 * Automatically delivers customer lead notifications directly to the gym's configured
 * email inbox using Nodemailer with Gmail SMTP (or custom SMTP).
 * 
 * Server-side only: ensures all SMTP credentials remain strictly confidential.
 * Stateless zero-storage: all lead notifications are dispatched directly in-memory without persistent storage.
 */

const nodemailer = require('nodemailer');
const { getGymConfig } = require('./gymConfig');

// In-memory deduplication cache: avoids spamming the gym on accidental rapid repeat submissions
// Key: normalized email + phone
// Value: timestamp of last sent email
const recentLeadsCache = new Map();
const DEDUPLICATION_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Sanitizes user input string to prevent HTML injection in emails
 * @param {string} str
 * @returns {string}
 */
function sanitizeInput(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/[<>]/g, '')
    .trim();
}

/**
 * Checks whether a duplicate lead was dispatched within the deduplication window
 * @param {string} email
 * @param {string} phone
 * @returns {boolean}
 */
function isDuplicateLead(email, phone) {
  const normalizedEmail = (email || '').trim().toLowerCase();
  const normalizedPhone = (phone || '').replace(/\D/g, '');
  if (!normalizedEmail && !normalizedPhone) return false;

  const key = `${normalizedEmail}_${normalizedPhone}`;
  const now = Date.now();

  // Periodically clean up entries older than deduplication window
  for (const [k, timestamp] of recentLeadsCache.entries()) {
    if (now - timestamp > DEDUPLICATION_WINDOW_MS) {
      recentLeadsCache.delete(k);
    }
  }

  if (recentLeadsCache.has(key)) {
    const lastSent = recentLeadsCache.get(key);
    if (now - lastSent < DEDUPLICATION_WINDOW_MS) {
      return true;
    }
  }

  recentLeadsCache.set(key, now);
  return false;
}

/**
 * Validates whether SMTP credentials are fully configured in the environment
 * @returns {boolean}
 */
function hasSmtpConfig() {
  const user = process.env.SMTP_USER ? process.env.SMTP_USER.trim() : '';
  const pass = process.env.SMTP_PASS ? process.env.SMTP_PASS.trim() : '';
  return Boolean(
    user.length > 0 &&
    !user.includes('your_') &&
    pass.length > 0 &&
    !pass.includes('your_')
  );
}


/**
 * Resolves the destination gym email address.
 * Prioritizes GYM_EMAIL environment variable, then falls back to gym/gym.json.
 * @returns {string|null}
 */
function getRecipientEmail() {
  if (process.env.GYM_EMAIL && process.env.GYM_EMAIL.trim()) {
    return process.env.GYM_EMAIL.trim();
  }
  const gymConfig = getGymConfig();
  return (gymConfig && gymConfig.email) ? gymConfig.email.trim() : null;
}

/**
 * Formats clean, modern HTML email template containing strictly:
 * - Customer's name
 * - Email address
 * - Mobile number
 * 
 * Excludes PDF attachments, workout plans, and diet plans.
 * @param {object} params
 * @param {object} params.customer
 * @param {object} [params.gymConfig]
 * @returns {string}
 */
function formatLeadEmailHtml({ customer, gymConfig = {} }) {
  const gymName = gymConfig.gymName || 'Fitwise Gym';
  const primaryColor = gymConfig.primaryColor || '#16A34A';
  const name = sanitizeInput(customer?.name || 'Valued Member');
  const email = sanitizeInput(customer?.email || 'Not provided');
  const phone = sanitizeInput(customer?.phone || customer?.mobile || 'Not provided');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>New Fitwise Lead</title>
</head>
<body style="margin: 0; padding: 24px; background-color: #F8FAFC; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #171A17;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 540px; margin: 0 auto; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06); border: 1px solid #E2E8F0;">
    <!-- Header -->
    <tr>
      <td style="background: linear-gradient(135deg, ${primaryColor} 0%, #15803D 100%); padding: 24px 28px; text-align: left;">
        <h1 style="margin: 0; color: #FFFFFF; font-size: 20px; font-weight: 800; letter-spacing: -0.02em;">
          New Fitwise Lead
        </h1>
        <p style="margin: 4px 0 0 0; color: rgba(255, 255, 255, 0.9); font-size: 13px;">
          ${gymName}
        </p>
      </td>
    </tr>

    <!-- Body -->
    <tr>
      <td style="padding: 28px;">
        <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.5; color: #4B5563;">
          A new customer has submitted their intake details via your Fitwise portal:
        </p>

        <!-- Customer Lead Details (Name, Email, Mobile Only) -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; margin-bottom: 20px;">
          <tr>
            <td style="padding: 12px 16px; font-size: 13px; color: #64748B; width: 120px; font-weight: 600; border-bottom: 1px solid #E2E8F0;">Name:</td>
            <td style="padding: 12px 16px; font-size: 14px; color: #0F172A; font-weight: 700; border-bottom: 1px solid #E2E8F0;">${name}</td>
          </tr>
          <tr>
            <td style="padding: 12px 16px; font-size: 13px; color: #64748B; font-weight: 600; border-bottom: 1px solid #E2E8F0;">Email:</td>
            <td style="padding: 12px 16px; font-size: 14px; color: #0F172A; font-weight: 600; border-bottom: 1px solid #E2E8F0;">
              <a href="mailto:${email}" style="color: ${primaryColor}; text-decoration: none;">${email}</a>
            </td>
          </tr>
          <tr>
            <td style="padding: 12px 16px; font-size: 13px; color: #64748B; font-weight: 600;">Mobile:</td>
            <td style="padding: 12px 16px; font-size: 14px; color: #0F172A; font-weight: 700;">
              <a href="tel:${phone}" style="color: #0F172A; text-decoration: none;">${phone}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Footer -->
    <tr>
      <td style="background-color: #F8FAFC; padding: 16px 28px; text-align: center; border-top: 1px solid #E2E8F0;">
        <p style="margin: 0; font-size: 11px; color: #94A3B8;">
          Automated lead notification powered by <strong>Fitwise</strong> for ${gymName}.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Formats plain text email fallback
 * @param {object} params
 * @returns {string}
 */
function formatLeadEmailText({ customer, gymConfig = {} }) {
  const gymName = gymConfig.gymName || 'Fitwise Gym';
  const name = sanitizeInput(customer?.name || 'Valued Member');
  const email = sanitizeInput(customer?.email || 'Not provided');
  const phone = sanitizeInput(customer?.phone || customer?.mobile || 'Not provided');

  return `New Fitwise Lead - ${gymName}\n\nName: ${name}\nEmail: ${email}\nMobile: ${phone}\n`;
}

/**
 * Creates a Nodemailer transporter using Gmail SMTP or custom SMTP settings
 * @returns {nodemailer.Transporter}
 */
function createSmtpTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '465', 10);
  const isSecure = process.env.SMTP_SECURE !== undefined
    ? String(process.env.SMTP_SECURE).toLowerCase() === 'true'
    : port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure: isSecure,
    auth: {
      user: (process.env.SMTP_USER || '').trim(),
      pass: (process.env.SMTP_PASS || '').trim()
    }
  });
}

/**
 * Main dispatcher to deliver lead intake notification email to gym inbox.
 * Triggered automatically upon successful form submission.
 * Includes strictly: Name, Email address, and Mobile number.
 * No PDF attachments or plans.
 * 
 * @param {object} params
 * @param {object} params.customer
 * @param {'diet'|'workout'} [params.type]
 * @returns {Promise<{ sent: boolean, status: string, error?: string, recipient?: string, deliveryId?: string }>}
 */
async function notifyGymOnPlanGenerated({ customer }) {
  try {
    const gymConfig = getGymConfig();
    const destinationEmail = getRecipientEmail();

    if (!destinationEmail || !destinationEmail.includes('@')) {
      console.warn('⚠️ [SMTP Email Service] No valid destination email configured (set GYM_EMAIL in .env or email in gym/gym.json)');
      return {
        sent: false,
        status: 'missing_destination_email',
        error: 'Gym destination email is not configured'
      };
    }

    const sanitizedName = sanitizeInput(customer?.name || 'Member');
    const sanitizedEmail = sanitizeInput(customer?.email || '');
    const sanitizedPhone = sanitizeInput(customer?.phone || customer?.mobile || '');

    // Deduplication check: prevent inbox flooding on rapid duplicate clicks
    if (isDuplicateLead(sanitizedEmail, sanitizedPhone)) {
      console.log(`ℹ️ [SMTP Email Service] Duplicate lead detected for ${sanitizedEmail || sanitizedPhone}; suppressing duplicate email.`);
      return {
        sent: true,
        status: 'duplicate_suppressed',
        recipient: destinationEmail
      };
    }

    const subject = 'New Fitwise Lead';
    const gymName = gymConfig.gymName || 'Fitwise Gym';
    const html = formatLeadEmailHtml({ customer, gymConfig });
    const text = formatLeadEmailText({ customer, gymConfig });

    // Check if SMTP is configured
    if (!hasSmtpConfig()) {
      console.log(`📧 [SMTP Email Service — Simulation Mode] Lead email prepared for Gym (${destinationEmail}):`);
      console.log(`   • Subject: ${subject}`);
      console.log(`   • Name: ${sanitizedName}`);
      console.log(`   • Email: ${sanitizedEmail}`);
      console.log(`   • Mobile: ${sanitizedPhone}`);
      console.log(`   • Destination: ${destinationEmail}`);
      return {
        sent: true,
        status: 'simulated',
        recipient: destinationEmail
      };
    }

    // Live SMTP Dispatch via Nodemailer
    const transporter = createSmtpTransporter();
    const senderUser = (process.env.SMTP_USER || '').trim();
    const fromAddress = `"${gymName}" <${senderUser}>`;

    const info = await transporter.sendMail({
      from: fromAddress,
      to: destinationEmail,
      subject,
      text,
      html
    });

    console.log(`✅ [SMTP Email Service] Lead email successfully delivered to Gym (${destinationEmail}). MessageId: ${info.messageId}`);
    return {
      sent: true,
      status: 'delivered',
      deliveryId: info.messageId,
      recipient: destinationEmail
    };
  } catch (err) {
    // Sanitize error: never log passwords or credentials
    console.error('❌ [SMTP Email Service] Dispatch error:', err.message);
    return {
      sent: false,
      status: 'failed',
      error: 'Unable to deliver lead notification email',
      recipient: getRecipientEmail()
    };
  }
}

/**
 * Resets the deduplication cache (useful for testing)
 */
function _clearDeduplicationCache() {
  recentLeadsCache.clear();
}

module.exports = {
  hasSmtpConfig,
  getRecipientEmail,
  formatLeadEmailHtml,
  formatLeadEmailText,
  notifyGymOnPlanGenerated,
  _clearDeduplicationCache
};
