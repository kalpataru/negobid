import { Resend } from 'resend'
import { BASE_URL } from '@/lib/seo'

const resendApiKey = process.env.RESEND_API_KEY
if (!resendApiKey) {
  console.warn('RESEND_API_KEY is not defined in environment variables.')
}

let resend: Resend | null = null
if (resendApiKey) {
  try {
    resend = new Resend(resendApiKey)
  } catch (err) {
    console.error('Resend: Failed to initialize client:', err)
  }
}

// Use a trusted branded mailbox instead of noreply@ to improve primary inbox delivery
const resendFromEmail = process.env.RESEND_FROM_EMAIL || 'MyAdsIndia <hello@myadsindia.com>'
const resendReplyTo = process.env.RESEND_REPLY_TO || 'info@myadsindia.com'

function escapeHtml(value: string): string {
  return (value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function buildBrandedEmailHtml({
  eyebrow,
  heading,
  bodyHtml,
  footerNote,
}: {
  eyebrow: string
  heading: string
  bodyHtml: string
  footerNote?: string
}): string {
  const year = new Date().getFullYear()
  const siteUrl = BASE_URL

  return `
  <!DOCTYPE html>
  <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    </head>
    <body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f8fafc;padding:28px 14px;">
        <tr>
          <td align="center">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 8px 28px rgba(15,23,42,0.06);">
              <!-- Brand Gradient Header -->
              <tr>
                <td style="background:linear-gradient(135deg,#ff6b00 0%,#e11d48 100%);padding:26px 28px;text-align:center;">
                  <div style="font-size:24px;font-weight:900;letter-spacing:-0.03em;color:#ffffff;margin:0;">MyAdsIndia</div>
                  <div style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:rgba(255,255,255,0.9);margin-top:4px;">${escapeHtml(eyebrow)}</div>
                </td>
              </tr>

              <!-- Body Card -->
              <tr>
                <td style="padding:28px 28px 24px;">
                  <h1 style="margin:0 0 14px;font-size:21px;line-height:1.3;font-weight:800;color:#0f172a;letter-spacing:-0.02em;">
                    ${heading}
                  </h1>
                  ${bodyHtml}
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding:18px 28px 24px;background-color:#f8fafc;border-top:1px solid #e2e8f0;text-align:center;">
                  ${footerNote ? `<p style="margin:0 0 10px;font-size:12px;line-height:1.5;color:#64748b;">${footerNote}</p>` : ''}
                  <p style="margin:0;font-size:12px;color:#94a3b8;">
                    <a href="${siteUrl}" style="color:#ea580c;text-decoration:none;font-weight:700;">myadsindia.com</a>
                    &nbsp;&middot;&nbsp;
                    <a href="${siteUrl}/ads" style="color:#64748b;text-decoration:none;">Browse Ads</a>
                    &nbsp;&middot;&nbsp;
                    <a href="${siteUrl}/contact" style="color:#64748b;text-decoration:none;">Contact Support</a>
                  </p>
                  <p style="margin:8px 0 0;font-size:11px;color:#94a3b8;">
                    &copy; ${year} MyAdsIndia Marketplace. All rights reserved.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>`
}

function buildPrimaryButton(href: string, label: string): string {
  return `
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:22px auto;">
    <tr>
      <td align="center" style="border-radius:10px;background:linear-gradient(135deg,#ff6b00 0%,#e11d48 100%);box-shadow:0 6px 16px rgba(255,107,0,0.28);">
        <a href="${href}" target="_blank" style="display:inline-block;padding:13px 28px;font-size:15px;font-weight:800;color:#ffffff;text-decoration:none;border-radius:10px;">
          ${label}
        </a>
      </td>
    </tr>
  </table>`
}

function buildVerificationLinkBlock(verifyLink: string): string {
  return `
    ${buildPrimaryButton(verifyLink, 'Verify My Email Address')}
    <div style="margin-top:18px;padding:14px 16px;background-color:#fff7ed;border:1px solid #fed7aa;border-radius:10px;">
      <div style="font-size:12px;font-weight:700;color:#9a3412;margin-bottom:6px;">
        Button not working? Click or paste this verification link in your browser:
      </div>
      <a href="${verifyLink}" style="font-size:12px;line-height:1.5;color:#ea580c;word-break:break-all;text-decoration:underline;">
        ${verifyLink}
      </a>
    </div>`
}

/**
 * Sends a single combined Welcome + Email Verification link message (link & button only).
 */
export async function sendWelcomeEmail(
  toEmail: string,
  userName: string,
  verifyLink?: string,
  _token?: string
) {
  if (!resend || !resendApiKey) {
    console.warn('Resend: Skipping welcome email dispatch (Resend client not initialized due to missing API key).')
    return { success: false, error: 'Resend client not initialized or API key missing' }
  }

  const safeName = escapeHtml(userName || 'there')
  const postUrl = `${BASE_URL}/dashboard/user/post`

  const bodyHtml = verifyLink
    ? `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#475569;">
        Hi ${safeName}, thank you for joining <strong>MyAdsIndia</strong>! Your account is ready.
      </p>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#475569;">
        Please click the button below to verify your email address so your free classified ads can go live quickly and reach local buyers across India:
      </p>
      ${buildVerificationLinkBlock(verifyLink)}
    `
    : `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#475569;">
        Hi ${safeName}, welcome to <strong>MyAdsIndia</strong>! Post up to 5 free classified ads every month with 0% commission.
      </p>
      ${buildPrimaryButton(postUrl, 'Post Your First Free Ad')}
    `

  const html = buildBrandedEmailHtml({
    eyebrow: 'Welcome',
    heading: `Welcome to MyAdsIndia, ${safeName}!`,
    bodyHtml,
    footerNote: 'This verification link expires in 24 hours. If you did not create this account, you can safely ignore this message.',
  })

  const text = verifyLink
    ? `Welcome to MyAdsIndia, ${userName || 'there'}!\n\nVerify your email address by opening this link:\n${verifyLink}\n\nThis link expires in 24 hours.`
    : `Welcome to MyAdsIndia, ${userName || 'there'}!\n\nStart posting free classified ads: ${postUrl}`

  try {
    const { data, error } = await resend.emails.send({
      from: resendFromEmail,
      replyTo: resendReplyTo,
      to: toEmail,
      subject: 'Welcome to MyAdsIndia!',
      html,
      text,
    })

    if (error) {
      console.error('Resend: API returned error:', error)
      return { success: false, error }
    }

    console.log('Resend: Welcome email sent successfully to:', toEmail, data)
    return { success: true, data }
  } catch (err) {
    console.error('Resend: Failed to send welcome email:', err)
    return { success: false, error: err }
  }
}

/**
 * Sends a dedicated Email Verification link message (link & button only, no raw token).
 */
export async function sendVerificationEmail(
  toEmail: string,
  userName: string,
  verifyLink: string,
  _token?: string
) {
  if (!resend || !resendApiKey) {
    console.warn('Resend: Skipping verification email dispatch (API key missing). Link:', verifyLink)
    return { success: false, error: 'Resend API key missing' }
  }

  const safeName = escapeHtml(userName || 'there')

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#475569;">
      Hi ${safeName}, please verify your email address for <strong>MyAdsIndia</strong> by clicking the button below:
    </p>
    <div style="margin:14px 0;padding:12px 16px;background-color:#f8fafc;border-left:4px solid #ff6b00;border-radius:0 8px 8px 0;">
      <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:4px;">What verification unlocks:</div>
      <div style="font-size:13px;line-height:1.6;color:#475569;">
        &bull; Faster ad review &amp; Verified account trust badge<br/>
        &bull; Direct buyer chat and instant offer notifications
      </div>
    </div>
    ${buildVerificationLinkBlock(verifyLink)}
  `

  const html = buildBrandedEmailHtml({
    eyebrow: 'Email Verification',
    heading: 'Confirm your email address',
    bodyHtml,
    footerNote: 'This verification link is valid for 24 hours. If you did not request this email, you can ignore it safely.',
  })

  const text = `Hi ${userName || 'there'},\n\nPlease verify your MyAdsIndia email address by clicking this link:\n${verifyLink}\n\nThis link expires in 24 hours.`

  try {
    const { data, error } = await resend.emails.send({
      from: resendFromEmail,
      replyTo: resendReplyTo,
      to: toEmail,
      subject: 'Verify your MyAdsIndia email address',
      html,
      text,
    })

    if (error) {
      console.error('Resend: Failed to send verification email (API error):', error)
      return { success: false, error }
    }

    console.log('Resend: Verification email sent successfully to:', toEmail, data)
    return { success: true, data }
  } catch (err) {
    console.error('Resend: Failed to send verification email (Exception):', err)
    return { success: false, error: err }
  }
}

/**
 * Sends a profile update confirmation email.
 */
export async function sendProfileUpdateEmail(toEmail: string, userName: string) {
  if (!resend || !resendApiKey) {
    console.warn('Resend: Skipping profile update email due to missing API key.')
    return { success: false }
  }

  const safeName = escapeHtml(userName || 'User')
  const html = buildBrandedEmailHtml({
    eyebrow: 'Account Security',
    heading: 'Your profile was updated',
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#475569;">
        Hello ${safeName}, your MyAdsIndia profile details were recently updated.
      </p>
      <div style="padding:12px 16px;background-color:#fef2f2;border:1px solid #fecaca;border-radius:10px;font-size:13px;line-height:1.55;color:#991b1b;font-weight:600;">
        If you did not make this change, please reset your password immediately or contact <a href="mailto:${resendReplyTo}" style="color:#b91c1c;">${resendReplyTo}</a>.
      </div>
    `,
  })

  try {
    const { data, error } = await resend.emails.send({
      from: resendFromEmail,
      replyTo: resendReplyTo,
      to: toEmail,
      subject: 'Your MyAdsIndia profile was updated',
      html,
      text: `Hello ${userName || 'User'}, your MyAdsIndia profile was recently updated. If this was not you, contact ${resendReplyTo} immediately.`,
    })

    if (error) {
      console.error('Resend: Failed to send profile update email (API error):', error)
      return { success: false, error }
    }

    return { success: true, data }
  } catch (err) {
    console.error('Resend: Failed to send profile update email (Exception):', err)
    return { success: false, error: err }
  }
}

/**
 * Sends a password reset request email.
 */
export async function sendPasswordResetEmail(toEmail: string, userName: string, resetLink: string) {
  if (!resend || !resendApiKey) {
    console.warn('Resend: Skipping password reset email due to missing API key.')
    return { success: false }
  }

  const safeName = escapeHtml(userName || 'User')
  const html = buildBrandedEmailHtml({
    eyebrow: 'Password Recovery',
    heading: 'Reset your password',
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#475569;">
        Hello ${safeName}, we received a request to reset your MyAdsIndia account password. Click below to choose a new password:
      </p>
      ${buildPrimaryButton(resetLink, 'Reset Password')}
      <div style="margin-top:16px;padding:12px 14px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;color:#475569;word-break:break-all;">
        Or open this link: <a href="${resetLink}" style="color:#ea580c;">${resetLink}</a>
      </div>
    `,
    footerNote: 'This password reset link expires in 1 hour. If you did not request a reset, you can ignore this email.',
  })

  try {
    const { data, error } = await resend.emails.send({
      from: resendFromEmail,
      replyTo: resendReplyTo,
      to: toEmail,
      subject: 'Reset your MyAdsIndia password',
      html,
      text: `Hello ${userName || 'User'}, reset your MyAdsIndia password using this link (valid for 1 hour):\n${resetLink}`,
    })

    if (error) {
      console.error('Resend: Failed to send password reset email (API error):', error)
      return { success: false, error }
    }

    return { success: true, data }
  } catch (err) {
    console.error('Resend: Failed to send password reset email (Exception):', err)
    return { success: false, error: err }
  }
}

/**
 * Sends an urgent security alert + password reset link when 5 failed password-guessing / brute-force login attempts occur.
 */
export async function sendBruteForceSecurityAlertEmail({
  toEmail,
  userName,
  isAdminAccount = false,
  attackerIp,
  locationLabel,
  deviceLabel,
  attemptCount = 5,
  resetLink,
  targetEmailNote,
}: {
  toEmail: string
  userName: string
  isAdminAccount?: boolean
  attackerIp: string
  locationLabel?: string
  deviceLabel?: string
  attemptCount?: number
  resetLink: string
  targetEmailNote?: string
}) {
  if (!resend || !resendApiKey) {
    console.warn('Resend: Skipping brute-force security alert email due to missing API key.')
    return { success: false }
  }

  const safeName = escapeHtml(userName || 'User')
  const safeIp = escapeHtml(attackerIp || 'Unknown IP')
  const safeLoc = escapeHtml(locationLabel || 'Unknown Location')
  const safeDevice = escapeHtml(deviceLabel || 'Automated Client / Browser')
  const safeTargetNote = targetEmailNote ? escapeHtml(targetEmailNote) : ''
  const timestampIst = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  const accountBadge = isAdminAccount ? 'Admin Account' : 'MyAdsIndia Account'

  const html = buildBrandedEmailHtml({
    eyebrow: 'Urgent Security Alert',
    heading: `⚠️ Hacking / Password-Guessing Attempt Blocked`,
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">
        Hello <strong>${safeName}</strong>, our security system detected <strong>${attemptCount} unsuccessful login attempts</strong> trying to guess the password on ${
          safeTargetNote ? `<strong>${safeTargetNote}</strong>` : `your <strong>${accountBadge}</strong>`
        }.
      </p>

      <div style="margin:16px 0;padding:14px 16px;background-color:#fef2f2;border:1.5px solid #fca5a5;border-radius:12px;">
        <div style="font-size:13px;font-weight:800;color:#991b1b;text-transform:uppercase;letter-spacing:0.03em;margin-bottom:8px;">
          🛡️ Automatic Protection Activated (24-Hour IP Ban)
        </div>
        <div style="font-size:13px;line-height:1.65;color:#7f1d1d;">
          &bull; <strong>Blocked IP Address:</strong> ${safeIp} <em>(Blocked for 24 Hours)</em><br/>
          &bull; <strong>Detected Location:</strong> ${safeLoc}<br/>
          &bull; <strong>Device / User-Agent:</strong> ${safeDevice}<br/>
          &bull; <strong>Time (IST):</strong> ${escapeHtml(timestampIst)}
        </div>
      </div>

      <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">
        Your account was <strong>not breached</strong>, and this IP address has been locked out for 24 hours. For maximum safety, we strongly recommend resetting your password right now using the secure button below:
      </p>

      ${buildPrimaryButton(resetLink, '🔒 Reset My Password Immediately')}

      <div style="margin-top:16px;padding:12px 14px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;color:#475569;word-break:break-all;">
        Direct password reset link: <a href="${resetLink}" style="color:#ea580c;font-weight:700;">${resetLink}</a>
      </div>
    `,
    footerNote:
      'This password reset link is valid for 2 hours. Completing a password reset via this link will also restore access if you accidentally locked yourself out.',
  })

  const subject = isAdminAccount
    ? '🚨 [ADMIN SECURITY ALERT] Hacking Attempt Blocked — IP Banned for 24h'
    : '⚠️ Security Alert: Failed Login Attempts Blocked on Your MyAdsIndia Account'

  const text = `SECURITY ALERT — MyAdsIndia\n\nHello ${userName || 'User'},\nWe detected ${attemptCount} unsuccessful password-guessing attempts on your account.\n\nBlocked IP (24 Hours): ${attackerIp}\nLocation: ${locationLabel || 'Unknown'}\nDevice: ${deviceLabel || 'Browser/Script'}\nTime (IST): ${timestampIst}\n\nPlease reset your password immediately to keep your account safe:\n${resetLink}`

  try {
    const { data, error } = await resend.emails.send({
      from: resendFromEmail,
      replyTo: resendReplyTo,
      to: toEmail,
      subject,
      html,
      text,
    })

    if (error) {
      console.error('Resend: Failed to send brute-force security email:', error)
      return { success: false, error }
    }
    return { success: true, data }
  } catch (err) {
    console.error('Resend: Exception sending brute-force security email:', err)
    return { success: false, error: err }
  }
}

/**
 * Sends a password reset confirmation email.
 */
export async function sendPasswordResetConfirmEmail(toEmail: string, userName: string) {
  if (!resend || !resendApiKey) {
    console.warn('Resend: Skipping password reset confirmation email due to missing API key.')
    return { success: false }
  }

  const safeName = escapeHtml(userName || 'User')
  const html = buildBrandedEmailHtml({
    eyebrow: 'Account Security',
    heading: 'Password reset successful',
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#475569;">
        Hello ${safeName}, the password for your MyAdsIndia account was successfully updated.
      </p>
      <div style="padding:12px 16px;background-color:#fef2f2;border:1px solid #fecaca;border-radius:10px;font-size:13px;line-height:1.55;color:#991b1b;font-weight:600;">
        If you did not make this change, contact us immediately at <a href="mailto:${resendReplyTo}" style="color:#b91c1c;">${resendReplyTo}</a>.
      </div>
    `,
  })

  try {
    const { data, error } = await resend.emails.send({
      from: resendFromEmail,
      replyTo: resendReplyTo,
      to: toEmail,
      subject: 'Your MyAdsIndia password was changed',
      html,
      text: `Hello ${userName || 'User'}, your MyAdsIndia password was successfully changed. If this was not you, contact ${resendReplyTo}.`,
    })

    if (error) {
      console.error('Resend: Failed to send password reset confirmation email (API error):', error)
      return { success: false, error }
    }

    return { success: true, data }
  } catch (err) {
    console.error('Resend: Failed to send password confirm email (Exception):', err)
    return { success: false, error: err }
  }
}

/**
 * Sends a newsletter subscription confirmation email using Resend.
 */
export async function sendNewsletterWelcomeEmail(toEmail: string) {
  if (!resend || !resendApiKey) {
    console.warn('Resend: Skipping newsletter subscription email dispatch.')
    return { success: false, error: 'Resend client not initialized or API key missing' }
  }

  const html = buildBrandedEmailHtml({
    eyebrow: 'Marketplace Alerts',
    heading: "You're subscribed to MyAdsIndia",
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#475569;">
        Thank you for subscribing to <strong>MyAdsIndia</strong> updates. We'll share local deal highlights, featured property &amp; vehicle listings, and helpful selling tips.
      </p>
      ${buildPrimaryButton(`${BASE_URL}/ads`, 'Explore Latest Ads')}
    `,
    footerNote: 'If you did not subscribe, you can ignore this message.',
  })

  try {
    const { data, error } = await resend.emails.send({
      from: resendFromEmail,
      replyTo: resendReplyTo,
      to: toEmail,
      subject: 'Subscribed to MyAdsIndia updates',
      html,
      text: `You are subscribed to MyAdsIndia marketplace updates. Browse latest ads at ${BASE_URL}/ads`,
    })

    if (error) {
      console.error('Resend: Failed to transmit newsletter subscription email:', error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (err) {
    console.error('Resend: Failed to dispatch newsletter subscription email:', err)
    return { success: false, error: err instanceof Error ? err.message : 'Unknown transmission failure' }
  }
}

/**
 * Sends a contact form submission email to the site admin/owner.
 */
export async function sendContactFormEmail(
  toEmail: string,
  senderName: string,
  senderEmail: string,
  subject: string,
  message: string
) {
  if (!resend || !resendApiKey) {
    console.warn('Resend: Skipping contact form email due to missing API key.')
    return { success: false, error: 'Resend client not initialized' }
  }

  const safeName = escapeHtml(senderName)
  const safeEmail = escapeHtml(senderEmail)
  const safeSubject = escapeHtml(subject)
  const safeMessage = escapeHtml(message)

  const html = buildBrandedEmailHtml({
    eyebrow: 'Contact Inquiry',
    heading: 'New contact form message',
    bodyHtml: `
      <table role="presentation" style="width:100%;border-collapse:collapse;margin-bottom:16px;">
        <tr>
          <td style="padding:8px 0;color:#64748b;font-size:13px;font-weight:700;width:90px;">Name</td>
          <td style="padding:8px 0;color:#0f172a;font-size:14px;font-weight:700;">${safeName}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:#64748b;font-size:13px;font-weight:700;">Email</td>
          <td style="padding:8px 0;"><a href="mailto:${safeEmail}" style="color:#ea580c;font-size:14px;text-decoration:none;font-weight:700;">${safeEmail}</a></td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:#64748b;font-size:13px;font-weight:700;">Subject</td>
          <td style="padding:8px 0;color:#0f172a;font-size:14px;">${safeSubject}</td>
        </tr>
      </table>
      <div style="background:#f8fafc;border-left:4px solid #ff6b00;padding:14px 16px;border-radius:0 10px 10px 0;">
        <p style="margin:0;color:#334155;font-size:14px;line-height:1.65;white-space:pre-wrap;">${safeMessage}</p>
      </div>
      ${buildPrimaryButton(`mailto:${encodeURIComponent(senderEmail)}?subject=${encodeURIComponent(`Re: ${subject}`)}`, `Reply to ${safeName}`)}
    `,
    footerNote: 'Sent via the MyAdsIndia Contact Us form.',
  })

  try {
    const { data, error } = await resend.emails.send({
      from: resendFromEmail,
      to: toEmail,
      replyTo: senderEmail,
      subject: `Contact Inquiry: ${subject}`,
      html,
      text: `Name: ${senderName}\nEmail: ${senderEmail}\nSubject: ${subject}\n\n${message}`,
    })

    if (error) {
      console.error('Resend: Contact form email error:', error)
      return { success: false, error }
    }

    return { success: true, data }
  } catch (err) {
    console.error('Resend: Failed to send contact form email:', err)
    return { success: false, error: err }
  }
}

/**
 * Sends a counter-offer notification email to the seller.
 */
export async function sendOfferNotificationEmail(
  sellerEmail: string,
  sellerName: string,
  adTitle: string,
  adSlugOrId: string,
  listingPrice: number,
  offerAmount: number,
  buyerName: string,
  buyerPhone: string,
  buyerEmail?: string,
  note?: string
) {
  if (!resend || !resendApiKey) {
    console.warn('Resend: Skipping offer notification email due to missing API key.')
    return { success: false, error: 'Resend client not initialized' }
  }

  const formattedListingPrice = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(listingPrice)
  const formattedOfferAmount = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(offerAmount)
  const discountPercent = listingPrice > 0 ? Math.round(((listingPrice - offerAmount) / listingPrice) * 100) : 0
  const adUrl = `${BASE_URL}/ads/${adSlugOrId}`

  const safeSeller = escapeHtml(sellerName || 'Seller')
  const safeTitle = escapeHtml(adTitle)
  const safeBuyer = escapeHtml(buyerName)
  const safePhone = escapeHtml(buyerPhone)

  const html = buildBrandedEmailHtml({
    eyebrow: 'New Buyer Offer',
    heading: `Offer received on "${safeTitle}"`,
    bodyHtml: `
      <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#475569;">
        Hello ${safeSeller}, a buyer submitted an offer on your listing:
      </p>
      <div style="background:#f0fdf4;border:1.5px solid #86efac;border-radius:12px;padding:16px;margin-bottom:16px;">
        <div style="font-size:12px;font-weight:700;color:#166534;margin-bottom:4px;">BUYER COUNTER-OFFER</div>
        <div style="font-size:22px;font-weight:900;color:#15803d;">
          ${formattedOfferAmount} ${discountPercent > 0 ? `<span style="font-size:13px;font-weight:700;">(${discountPercent}% below ${formattedListingPrice})</span>` : ''}
        </div>
      </div>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;margin-bottom:18px;font-size:14px;color:#334155;">
        <div style="margin-bottom:4px;"><strong>Buyer:</strong> ${safeBuyer}</div>
        <div style="margin-bottom:4px;"><strong>Phone:</strong> <a href="tel:${safePhone}" style="color:#ea580c;text-decoration:none;font-weight:700;">${safePhone}</a></div>
        ${buyerEmail ? `<div style="margin-bottom:4px;"><strong>Email:</strong> ${escapeHtml(buyerEmail)}</div>` : ''}
        ${note ? `<div style="margin-top:8px;padding-top:8px;border-top:1px solid #e2e8f0;font-style:italic;">"${escapeHtml(note)}"</div>` : ''}
      </div>
      ${buildPrimaryButton(adUrl, 'View Listing & Respond')}
    `,
    footerNote: 'Sent by MyAdsIndia Marketplace.',
  })

  try {
    const { data, error } = await resend.emails.send({
      from: resendFromEmail,
      replyTo: buyerEmail || resendReplyTo,
      to: sellerEmail,
      subject: `New offer of ${formattedOfferAmount} for "${adTitle}"`,
      html,
      text: `Hello ${sellerName || 'Seller'}, ${buyerName} (${buyerPhone}) offered ${formattedOfferAmount} for "${adTitle}". View listing: ${adUrl}`,
    })

    if (error) {
      console.error('Resend: Failed to send offer notification email (API error):', error)
      return { success: false, error }
    }

    return { success: true, data }
  } catch (err) {
    console.error('Resend: Failed to send offer notification email:', err)
    return { success: false, error: err }
  }
}

/**
 * Sends a branded email from the Admin panel to a selected user
 * (Photo Quality Issue, Promotional, Account-Related Issue, Custom, etc.)
 */
export async function sendAdminCustomEmail(params: {
  toEmail: string
  userName?: string | null
  eyebrow: string
  subject: string
  heading: string
  message: string
  ctaLabel?: string
  ctaUrl?: string
}) {
  const { toEmail, userName, eyebrow, subject, heading, message, ctaLabel, ctaUrl } = params

  if (!resend || !resendApiKey) {
    console.warn('Resend: Skipping admin custom email (API key missing). Target:', toEmail)
    return { success: false, error: 'Resend API key missing' }
  }

  const resolvedName = (userName || 'there').trim()
  const personalizedMessage = message
    .replace(/\{\{\s*name\s*\}\}/gi, resolvedName)
    .replace(/\{\{\s*email\s*\}\}/gi, toEmail)

  const paragraphsHtml = personalizedMessage
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(
      p =>
        `<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#475569;">${escapeHtml(p).replace(/\n/g, '<br/>')}</p>`
    )
    .join('')

  const safeCtaUrl = ctaUrl && /^https?:\/\//i.test(ctaUrl.trim()) ? ctaUrl.trim() : ''
  const ctaHtml =
    safeCtaUrl && ctaLabel?.trim()
      ? buildPrimaryButton(safeCtaUrl, escapeHtml(ctaLabel.trim()))
      : ''

  const html = buildBrandedEmailHtml({
    eyebrow: escapeHtml(eyebrow || 'MyAdsIndia Update'),
    heading: escapeHtml(heading || subject),
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">
        Hi <strong>${escapeHtml(resolvedName)}</strong>,
      </p>
      ${paragraphsHtml}
      ${ctaHtml}
    `,
    footerNote: 'Need help? Simply reply to this email or write to info@myadsindia.com.',
  })

  const text = `Hi ${resolvedName},\n\n${personalizedMessage}${safeCtaUrl ? `\n\n${ctaLabel?.trim() || 'Open link'}: ${safeCtaUrl}` : ''}\n\n— Team MyAdsIndia`

  try {
    const { data, error } = await resend.emails.send({
      from: resendFromEmail,
      replyTo: resendReplyTo,
      to: toEmail,
      subject: subject.trim(),
      html,
      text,
    })

    if (error) {
      console.error('Resend: Failed to send admin custom email:', error)
      return { success: false, error }
    }

    return { success: true, data }
  } catch (err) {
    console.error('Resend: Failed to send admin custom email:', err)
    return { success: false, error: err }
  }
}

/**
 * Sends a dedicated Moderator Role Invitation email with a secure acceptance link.
 */
export async function sendModeratorInviteEmail(params: {
  toEmail: string
  userName?: string | null
  inviteLink: string
  invitedByName?: string | null
}) {
  const { toEmail, userName, inviteLink, invitedByName } = params

  if (!resend || !resendApiKey) {
    console.warn('Resend: Skipping moderator invite email (API key missing). Invite Link:', inviteLink)
    return { success: false, error: 'Email service (RESEND_API_KEY) is not configured' }
  }

  const safeName = escapeHtml((userName || 'there').trim())
  const safeInviter = escapeHtml((invitedByName || 'MyAdsIndia Admin').trim())

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#475569;">
      Hi <strong>${safeName}</strong>, <strong>${safeInviter}</strong> has invited you to join the <strong>MyAdsIndia Moderation Team</strong>!
    </p>
    <div style="margin:14px 0;padding:14px 16px;background-color:#eff6ff;border-left:4px solid #2563eb;border-radius:0 10px 10px 0;">
      <div style="font-size:13px;font-weight:800;color:#1e3a8a;margin-bottom:4px;">🛡️ Moderator Access Includes:</div>
      <div style="font-size:13px;line-height:1.6;color:#334155;">
        &bull; Reviewing &amp; approving pending classified advertisements<br/>
        &bull; Resolving community reports and duplicate listings<br/>
        &bull; Keeping the MyAdsIndia marketplace safe &amp; spam-free
      </div>
    </div>
    ${buildPrimaryButton(inviteLink, '🛡️ Accept Moderator Invitation')}
    <div style="margin-top:18px;padding:14px 16px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
      <div style="font-size:12px;font-weight:700;color:#475569;margin-bottom:6px;">
        Button not working? Click or paste this invitation link in your browser:
      </div>
      <a href="${inviteLink}" style="font-size:12px;line-height:1.5;color:#2563eb;word-break:break-all;text-decoration:underline;">
        ${inviteLink}
      </a>
    </div>
  `

  const html = buildBrandedEmailHtml({
    eyebrow: 'Official Staff Invitation',
    heading: 'You are invited to become a Moderator',
    bodyHtml,
    footerNote: 'This invitation link is valid for 7 days. If you do not wish to accept, simply ignore this email.',
  })

  const text = `Hi ${userName || 'there'},\n\n${invitedByName || 'MyAdsIndia Admin'} has invited you to become a Moderator on MyAdsIndia.\n\nAccept your Moderator invitation using this link (valid for 7 days):\n${inviteLink}`

  try {
    const { data, error } = await resend.emails.send({
      from: resendFromEmail,
      replyTo: resendReplyTo,
      to: toEmail,
      subject: 'Invitation: Become a Moderator on MyAdsIndia',
      html,
      text,
    })

    if (error) {
      console.error('Resend: Failed to send moderator invite email:', error)
      return { success: false, error }
    }

    return { success: true, data }
  } catch (err) {
    console.error('Resend: Exception sending moderator invite email:', err)
    return { success: false, error: err }
  }
}

export interface AdminPendingApprovalEmailParams {
  toEmails: string[]
  adId: string
  adSlug?: string | null
  adTitle: string
  category: string
  price: number
  location: string
  sellerName: string
  sellerEmail: string
  sellerEmailVerified?: boolean
  triggerLabel: string
  reviewNote?: string | null
  thumbnailUrl?: string | null
  totalPendingCount: number
}

/**
 * Sends an instant notification email to Admin(s) whenever an advertisement
 * enters the PENDING approval queue (new post, edit, renewal, republish, or report threshold).
 */
export async function sendAdminPendingApprovalEmail(params: AdminPendingApprovalEmailParams) {
  const {
    toEmails,
    adId,
    adSlug,
    adTitle,
    category,
    price,
    location,
    sellerName,
    sellerEmail,
    sellerEmailVerified = false,
    triggerLabel,
    reviewNote,
    thumbnailUrl,
    totalPendingCount,
  } = params

  const recipients = Array.from(
    new Set(
      (toEmails || [])
        .map(e => (e || '').trim().toLowerCase())
        .filter(e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
    )
  )

  if (recipients.length === 0) {
    return { success: false, error: 'No valid admin recipient emails found' }
  }

  if (!resend || !resendApiKey) {
    console.warn('Resend: Skipping admin pending approval email (API key missing). Ad:', adId)
    return { success: false, error: 'Resend API key missing' }
  }

  const formattedPrice =
    price > 0
      ? new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency: 'INR',
          maximumFractionDigits: 0,
        }).format(price)
      : 'Free / Contact for Price'

  const approvalQueueUrl = `${BASE_URL}/dashboard/moderator?tab=pending`
  const adPreviewUrl = `${BASE_URL}/ads/${adSlug || adId}`
  const adminDashboardUrl = `${BASE_URL}/dashboard/admin`

  const safeTitle = escapeHtml(adTitle)
  const safeCategory = escapeHtml(category)
  const safeLocation = escapeHtml(location || 'India')
  const safeSellerName = escapeHtml(sellerName || 'Seller')
  const safeSellerEmail = escapeHtml(sellerEmail || 'N/A')
  const safeTrigger = escapeHtml(triggerLabel)
  const safeThumb =
    thumbnailUrl && /^https?:\/\//i.test(thumbnailUrl.trim()) ? escapeHtml(thumbnailUrl.trim()) : ''

  const bodyHtml = `
    <div style="margin:0 0 16px;padding:11px 14px;background-color:#fff7ed;border:1px solid #fed7aa;border-radius:10px;font-size:13px;font-weight:800;color:#9a3412;">
      ⏳ ${totalPendingCount} listing${totalPendingCount === 1 ? '' : 's'} currently awaiting approval in the moderation queue
    </div>

    <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#475569;">
      A classified listing requires admin/moderator review before going live on <strong>MyAdsIndia</strong>:
    </p>

    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:16px;">
      ${
        safeThumb
          ? `<div style="margin-bottom:12px;">
               <img src="${safeThumb}" alt="${safeTitle}" style="width:100%;max-height:190px;object-fit:cover;border-radius:8px;border:1px solid #e2e8f0;display:block;" />
             </div>`
          : ''
      }
      <div style="display:inline-block;padding:3px 9px;border-radius:999px;background:#ffedd5;color:#c2410c;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:8px;">
        ${safeTrigger}
      </div>
      <div style="font-size:17px;font-weight:800;color:#0f172a;line-height:1.35;margin-bottom:10px;">
        ${safeTitle}
      </div>
      <table role="presentation" style="width:100%;border-collapse:collapse;font-size:13px;color:#334155;">
        <tr>
          <td style="padding:5px 0;color:#64748b;font-weight:700;width:95px;">Category</td>
          <td style="padding:5px 0;font-weight:700;color:#0f172a;">${safeCategory}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#64748b;font-weight:700;">Price</td>
          <td style="padding:5px 0;font-weight:800;color:#ea580c;">${escapeHtml(formattedPrice)}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#64748b;font-weight:700;">Location</td>
          <td style="padding:5px 0;">📍 ${safeLocation}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#64748b;font-weight:700;">Seller</td>
          <td style="padding:5px 0;">
            <strong>${safeSellerName}</strong> (${safeSellerEmail})
            <span style="font-size:12px;font-weight:700;color:${sellerEmailVerified ? '#15803d' : '#b45309'};">
              &bull; ${sellerEmailVerified ? 'Verified' : 'Unverified'}
            </span>
          </td>
        </tr>
      </table>
      ${
        reviewNote
          ? `<div style="margin-top:12px;padding:10px 12px;background:#eff6ff;border-left:3px solid #2563eb;border-radius:0 8px 8px 0;font-size:12px;line-height:1.5;color:#1e3a8a;">
               <strong>Review Note:</strong> ${escapeHtml(reviewNote)}
             </div>`
          : ''
      }
    </div>

    ${buildPrimaryButton(approvalQueueUrl, '🛡️ Review & Approve Pending Ads')}

    <p style="margin:12px 0 0;text-align:center;font-size:12px;color:#64748b;">
      <a href="${adPreviewUrl}" style="color:#ea580c;font-weight:700;text-decoration:none;">Preview Listing</a>
      &nbsp;&middot;&nbsp;
      <a href="${adminDashboardUrl}" style="color:#475569;font-weight:700;text-decoration:none;">Open Admin Panel</a>
    </p>
  `

  const html = buildBrandedEmailHtml({
    eyebrow: 'Pending Approval Alert',
    heading: 'Listing awaiting your approval',
    bodyHtml,
    footerNote: 'You received this alert because Admin Pending Approval Notifications are enabled on MyAdsIndia.',
  })

  const text = [
    `Pending Approval Alert (${totalPendingCount} in queue)`,
    `Trigger: ${triggerLabel}`,
    `Title: ${adTitle}`,
    `Category: ${category}`,
    `Price: ${formattedPrice}`,
    `Location: ${location || 'India'}`,
    `Seller: ${sellerName || 'Seller'} (${sellerEmail || 'N/A'})`,
    reviewNote ? `Review Note: ${reviewNote}` : '',
    '',
    `Review & Approve Now: ${approvalQueueUrl}`,
    `Preview Listing: ${adPreviewUrl}`,
  ]
    .filter(Boolean)
    .join('\n')

  try {
    const { data, error } = await resend.emails.send({
      from: resendFromEmail,
      replyTo: sellerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sellerEmail) ? sellerEmail : resendReplyTo,
      to: recipients,
      subject: `🛡️ Pending Approval (${totalPendingCount}): "${adTitle}"`,
      html,
      text,
    })

    if (error) {
      console.error('Resend: Failed to send admin pending approval email:', error)
      return { success: false, error }
    }

    return { success: true, data }
  } catch (err) {
    console.error('Resend: Exception sending admin pending approval email:', err)
    return { success: false, error: err }
  }
}

export interface PendingDigestAdItem {
  adId: string
  adSlug?: string | null
  adTitle: string
  category: string
  price: number
  location: string
  sellerName?: string | null
  sellerEmail?: string | null
  sellerEmailVerified?: boolean
  triggerLabel?: string
  reviewNote?: string | null
  thumbnailUrl?: string | null
  createdAtIso?: string
}

export interface AdminPendingDigestEmailParams {
  toEmails: string[]
  totalPendingCount: number
  intervalLabel: string
  items: PendingDigestAdItem[]
}

/**
 * Sends ONE consolidated Pending Approval Digest email to the primary Admin inbox
 * summarizing all currently waiting PENDING ads in a single clean email.
 */
export async function sendAdminPendingDigestEmail(params: AdminPendingDigestEmailParams) {
  const { toEmails, totalPendingCount, intervalLabel, items } = params

  const recipients = Array.from(
    new Set(
      (toEmails || [])
        .map(e => (e || '').trim().toLowerCase())
        .filter(e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
    )
  )

  if (recipients.length === 0) {
    return { success: false, error: 'No valid admin recipient emails found' }
  }

  if (!items || items.length === 0 || totalPendingCount <= 0) {
    return { success: false, error: 'No pending ads to include in digest' }
  }

  if (!resend || !resendApiKey) {
    console.warn('Resend: Skipping admin pending digest email (API key missing). Count:', totalPendingCount)
    return { success: false, error: 'Resend API key missing' }
  }

  const approvalQueueUrl = `${BASE_URL}/dashboard/moderator?tab=pending`
  const adminSettingsUrl = `${BASE_URL}/dashboard/admin?tab=settings`
  const displayItems = items.slice(0, 12)
  const remainingMoreCount = Math.max(0, totalPendingCount - displayItems.length)

  const cardsHtml = displayItems
    .map((item, idx) => {
      const formattedPrice =
        item.price > 0
          ? new Intl.NumberFormat('en-IN', {
              style: 'currency',
              currency: 'INR',
              maximumFractionDigits: 0,
            }).format(item.price)
          : 'Free / Contact for Price'

      const safeTitle = escapeHtml(item.adTitle)
      const safeCategory = escapeHtml(item.category)
      const safeLocation = escapeHtml(item.location || 'India')
      const safeSellerName = escapeHtml(item.sellerName || 'Seller')
      const safeSellerEmail = escapeHtml(item.sellerEmail || 'N/A')
      const safeTrigger = escapeHtml(item.triggerLabel || 'Pending Review')
      const previewUrl = `${BASE_URL}/ads/${item.adSlug || item.adId}`

      return `
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:13px 15px;margin-bottom:10px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
            <span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#ffedd5;color:#c2410c;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;">
              #${idx + 1} &bull; ${safeTrigger}
            </span>
            <span style="font-size:12px;font-weight:800;color:#ea580c;">
              ${escapeHtml(formattedPrice)}
            </span>
          </div>
          <div style="font-size:15px;font-weight:800;color:#0f172a;line-height:1.35;margin-bottom:5px;">
            <a href="${previewUrl}" style="color:#0f172a;text-decoration:none;">${safeTitle}</a>
          </div>
          <div style="font-size:12px;color:#475569;line-height:1.5;">
            <strong>${safeCategory}</strong> &bull; 📍 ${safeLocation}<br/>
            👤 <strong>${safeSellerName}</strong> (${safeSellerEmail})
            <span style="font-weight:700;color:${item.sellerEmailVerified ? '#15803d' : '#b45309'};">
              &bull; ${item.sellerEmailVerified ? 'Verified Email' : 'Unverified Email'}
            </span>
          </div>
          ${
            item.reviewNote
              ? `<div style="margin-top:8px;padding:7px 10px;background:#eff6ff;border-left:3px solid #2563eb;border-radius:0 6px 6px 0;font-size:11px;line-height:1.45;color:#1e3a8a;">
                   <strong>Note:</strong> ${escapeHtml(item.reviewNote)}
                 </div>`
              : ''
          }
        </div>
      `
    })
    .join('')

  const bodyHtml = `
    <div style="margin:0 0 14px;padding:11px 14px;background-color:#fff7ed;border:1px solid #fed7aa;border-radius:10px;font-size:13px;font-weight:800;color:#9a3412;">
      ⏳ ${totalPendingCount} pending listing${totalPendingCount === 1 ? '' : 's'} waiting for review &bull; Schedule: ${escapeHtml(intervalLabel)}
    </div>

    <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">
      Here is your consolidated summary of classified listings currently waiting in the <strong>MyAdsIndia</strong> moderation queue:
    </p>

    ${cardsHtml}

    ${
      remainingMoreCount > 0
        ? `<p style="margin:4px 0 14px;font-size:12px;font-weight:700;color:#64748b;text-align:center;">
             + ${remainingMoreCount} more pending listing${remainingMoreCount === 1 ? '' : 's'} waiting in the moderation queue
           </p>`
        : ''
    }

    ${buildPrimaryButton(approvalQueueUrl, `🛡️ Review All ${totalPendingCount} Pending Ad${totalPendingCount === 1 ? '' : 's'}`)}

    <p style="margin:12px 0 0;text-align:center;font-size:12px;color:#64748b;">
      <a href="${adminSettingsUrl}" style="color:#475569;font-weight:700;text-decoration:none;">Change Dispatch Interval in Admin Settings</a>
    </p>
  `

  const headingText =
    totalPendingCount === 1
      ? '1 listing awaiting your approval'
      : `${totalPendingCount} listings awaiting your approval`

  const html = buildBrandedEmailHtml({
    eyebrow: `Pending Approval Digest (${intervalLabel})`,
    heading: headingText,
    bodyHtml,
    footerNote: `Consolidated pending ads summary (${intervalLabel}). You can change this dispatch interval anytime in Admin Settings.`,
  })

  const textLines = [
    `Pending Approval Summary (${totalPendingCount} in queue • ${intervalLabel})`,
    '',
    ...displayItems.map((it, idx) => {
      const p = it.price > 0 ? `INR ${it.price}` : 'Free / Contact'
      return `${idx + 1}. "${it.adTitle}" [${it.category} • ${p} • ${it.location}] — Seller: ${it.sellerName || 'Seller'} (${it.sellerEmail || 'N/A'})`
    }),
    remainingMoreCount > 0 ? `...and ${remainingMoreCount} more pending listing(s).` : '',
    '',
    `Review & Approve All: ${approvalQueueUrl}`,
    `Change Interval Settings: ${adminSettingsUrl}`,
  ]
    .filter(Boolean)
    .join('\n')

  const subjectLine =
    totalPendingCount === 1
      ? `🛡️ 1 Pending Ad Awaiting Approval: "${displayItems[0].adTitle}" — MyAdsIndia`
      : `🛡️ ${totalPendingCount} Pending Ads Awaiting Approval — MyAdsIndia Digest`

  try {
    const { data, error } = await resend.emails.send({
      from: resendFromEmail,
      replyTo: resendReplyTo,
      to: [recipients[0]],
      subject: subjectLine,
      html,
      text: textLines,
    })

    if (error) {
      console.error('Resend: Failed to send admin pending digest email:', error)
      return { success: false, error }
    }

    return { success: true, data }
  } catch (err) {
    console.error('Resend: Exception sending admin pending digest email:', err)
    return { success: false, error: err }
  }
}

export interface UserAdPublishedEmailParams {
  toEmail: string
  userName?: string | null
  adId: string
  adSlug?: string | null
  adTitle: string
  category: string
  price: number
  location: string
  thumbnailUrl?: string | null
}

/**
 * Sends a confirmation email to the seller whenever their classified advertisement
 * is published live (ACTIVE) on MyAdsIndia.
 */
export async function sendUserAdPublishedEmail(params: UserAdPublishedEmailParams) {
  const {
    toEmail,
    userName,
    adId,
    adSlug,
    adTitle,
    category,
    price,
    location,
    thumbnailUrl,
  } = params

  const cleanEmail = (toEmail || '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { success: false, error: 'Invalid user email' }
  }

  if (!resend || !resendApiKey) {
    console.warn('Resend: Skipping user ad published email (API key missing). Ad:', adId)
    return { success: false, error: 'Resend API key missing' }
  }

  const formattedPrice =
    price > 0
      ? new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency: 'INR',
          maximumFractionDigits: 0,
        }).format(price)
      : 'Free / Contact for Price'

  const liveAdUrl = `${BASE_URL}/ads/${adSlug || adId}`
  const myAdsUrl = `${BASE_URL}/dashboard/user/ads`
  const safeName = escapeHtml((userName || 'Seller').trim())
  const safeTitle = escapeHtml(adTitle)
  const safeCategory = escapeHtml(category)
  const safeLocation = escapeHtml(location || 'India')
  const safeThumb =
    thumbnailUrl && /^https?:\/\//i.test(thumbnailUrl.trim()) ? escapeHtml(thumbnailUrl.trim()) : ''

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#475569;">
      Hi <strong>${safeName}</strong>, great news! Your classified advertisement has been approved and is now <strong>published live</strong> on <strong>MyAdsIndia</strong>:
    </p>

    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:16px;">
      ${
        safeThumb
          ? `<div style="margin-bottom:12px;">
               <img src="${safeThumb}" alt="${safeTitle}" style="width:100%;max-height:190px;object-fit:cover;border-radius:8px;border:1px solid #e2e8f0;display:block;" />
             </div>`
          : ''
      }
      <div style="display:inline-block;padding:3px 9px;border-radius:999px;background:#dcfce7;color:#15803d;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:8px;">
        🟢 Published Live
      </div>
      <div style="font-size:17px;font-weight:800;color:#0f172a;line-height:1.35;margin-bottom:10px;">
        ${safeTitle}
      </div>
      <table role="presentation" style="width:100%;border-collapse:collapse;font-size:13px;color:#334155;">
        <tr>
          <td style="padding:4px 0;color:#64748b;font-weight:700;width:90px;">Category</td>
          <td style="padding:4px 0;font-weight:700;color:#0f172a;">${safeCategory}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;color:#64748b;font-weight:700;">Price</td>
          <td style="padding:4px 0;font-weight:800;color:#ea580c;">${escapeHtml(formattedPrice)}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;color:#64748b;font-weight:700;">Location</td>
          <td style="padding:4px 0;">📍 ${safeLocation}</td>
        </tr>
      </table>
    </div>

    ${buildPrimaryButton(liveAdUrl, '🔗 View Your Live Ad')}

    <p style="margin:12px 0 0;text-align:center;font-size:12px;color:#64748b;">
      Share your listing link on WhatsApp to get faster offers, or manage your ads in
      <a href="${myAdsUrl}" style="color:#ea580c;font-weight:700;text-decoration:none;">My Listings</a>.
    </p>
  `

  const html = buildBrandedEmailHtml({
    eyebrow: 'Listing Published',
    heading: '🎉 Your ad is now live!',
    bodyHtml,
    footerNote: 'Your listing stays active for 90 days and can be edited, marked as SOLD, or renewed free anytime.',
  })

  const text = [
    `Hi ${userName || 'Seller'},`,
    '',
    `Your advertisement "${adTitle}" (${formattedPrice} • ${location || 'India'}) is now published live on MyAdsIndia!`,
    '',
    `View Your Live Ad: ${liveAdUrl}`,
    `Manage Your Listings: ${myAdsUrl}`,
  ].join('\n')

  try {
    const { data, error } = await resend.emails.send({
      from: resendFromEmail,
      replyTo: resendReplyTo,
      to: cleanEmail,
      subject: `🎉 Your ad is live: "${adTitle}" — MyAdsIndia`,
      html,
      text,
    })

    if (error) {
      console.error('Resend: Failed to send user ad published email:', error)
      return { success: false, error }
    }

    return { success: true, data }
  } catch (err) {
    console.error('Resend: Exception sending user ad published email:', err)
    return { success: false, error: err }
  }
}

export interface UserAdRejectedEmailParams {
  toEmail: string
  userName?: string | null
  adId: string
  adTitle: string
  category: string
  price: number
  location: string
  thumbnailUrl?: string | null
  reasonLabel: string
  reasonMessage: string
  isAiAutoRejected?: boolean
  howToFixSteps?: string[]
}

/**
 * Sends an instant, actionable email to the seller whenever their advertisement is rejected
 * (automatically by AI or manually by a Moderator), explaining the exact cause of rejection
 * and providing clear step-by-step instructions on how to fix & republish.
 */
export async function sendUserAdRejectedEmail(params: UserAdRejectedEmailParams) {
  const {
    toEmail,
    userName,
    adId,
    adTitle,
    category,
    price,
    location,
    thumbnailUrl,
    reasonLabel,
    reasonMessage,
    isAiAutoRejected = false,
    howToFixSteps,
  } = params

  const cleanEmail = (toEmail || '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { success: false, error: 'Invalid user email' }
  }

  if (!resend || !resendApiKey) {
    console.warn('Resend: Skipping user ad rejected email (API key missing). Ad:', adId)
    return { success: false, error: 'Resend API key missing' }
  }

  const formattedPrice =
    price > 0
      ? new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency: 'INR',
          maximumFractionDigits: 0,
        }).format(price)
      : 'Free / Contact for Price'

  const editAdUrl = `${BASE_URL}/dashboard/user/ads/${adId}/edit`
  const myAdsUrl = `${BASE_URL}/dashboard/user/ads`
  const postNewAdUrl = `${BASE_URL}/dashboard/user/post`

  const safeName = escapeHtml((userName || 'Seller').trim())
  const safeTitle = escapeHtml(adTitle)
  const safeCategory = escapeHtml(category)
  const safeLocation = escapeHtml(location || 'India')
  const safeReasonLabel = escapeHtml(reasonLabel || 'Listing Correction Needed')
  const safeReasonMessage = escapeHtml(
    reasonMessage ||
      'Please update your listing with clear photos and complete, accurate details, then resubmit for approval.'
  )
  const safeThumb =
    thumbnailUrl && /^https?:\/\//i.test(thumbnailUrl.trim()) ? escapeHtml(thumbnailUrl.trim()) : ''

  const defaultSteps = [
    'Click the "Edit & Republish Your Ad" button below (or go to Dashboard → My Listings → Needs Fix).',
    'Update your title, description, price, or photos to fix the cause listed above (remove any spam, external/payment requests, or restricted claims).',
    'Click "Save Changes" — your updated ad will be re-checked immediately and published live once approved!',
  ]
  const stepsToRender =
    Array.isArray(howToFixSteps) && howToFixSteps.length > 0 ? howToFixSteps : defaultSteps

  const stepsHtml = stepsToRender
    .map(
      (step, idx) => `
      <tr>
        <td style="vertical-align:top;padding:5px 10px 5px 0;width:24px;">
          <span style="display:inline-block;width:20px;height:20px;line-height:20px;text-align:center;border-radius:999px;background:#ea580c;color:#ffffff;font-size:11px;font-weight:800;">
            ${idx + 1}
          </span>
        </td>
        <td style="vertical-align:top;padding:5px 0;font-size:13px;line-height:1.5;color:#1e293b;">
          ${escapeHtml(step)}
        </td>
      </tr>`
    )
    .join('')

  const introText = isAiAutoRejected
    ? `Hi <strong>${safeName}</strong>, our automated Trust &amp; Quality AI checked your listing <strong>instantly</strong> after submission and could not publish it yet for the following cause:`
    : `Hi <strong>${safeName}</strong>, thank you for submitting your ad on <strong>MyAdsIndia</strong>. Our moderation team reviewed your listing and could not publish it yet for the reason below:`

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#475569;">
      ${introText}
    </p>

    <div style="background:#fef2f2;border:1.5px solid #fecaca;border-radius:12px;padding:15px 16px;margin-bottom:16px;">
      <div style="display:inline-block;padding:3px 9px;border-radius:999px;background:#fee2e2;color:#b91c1c;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:7px;">
        ❌ Cause of Rejection: ${safeReasonLabel}
      </div>
      <div style="font-size:14px;line-height:1.55;color:#7f1d1d;font-weight:600;">
        ${safeReasonMessage}
      </div>
    </div>

    <div style="background:#fff7ed;border:1.5px solid #fed7aa;border-radius:12px;padding:15px 16px;margin-bottom:16px;">
      <div style="font-size:13px;font-weight:800;color:#9a3412;text-transform:uppercase;letter-spacing:0.03em;margin-bottom:8px;">
        🔄 How to Fix &amp; Republish Your Ad
      </div>
      <table role="presentation" style="width:100%;border-collapse:collapse;">
        ${stepsHtml}
      </table>
    </div>

    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:15px 16px;margin-bottom:16px;">
      ${
        safeThumb
          ? `<div style="margin-bottom:12px;">
               <img src="${safeThumb}" alt="${safeTitle}" style="width:100%;max-height:170px;object-fit:cover;border-radius:8px;border:1px solid #e2e8f0;display:block;" />
             </div>`
          : ''
      }
      <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.35;margin-bottom:8px;">
        ${safeTitle}
      </div>
      <table role="presentation" style="width:100%;border-collapse:collapse;font-size:13px;color:#334155;">
        <tr>
          <td style="padding:4px 0;color:#64748b;font-weight:700;width:90px;">Category</td>
          <td style="padding:4px 0;font-weight:700;color:#0f172a;">${safeCategory}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;color:#64748b;font-weight:700;">Price</td>
          <td style="padding:4px 0;font-weight:800;color:#ea580c;">${escapeHtml(formattedPrice)}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;color:#64748b;font-weight:700;">Location</td>
          <td style="padding:4px 0;">📍 ${safeLocation}</td>
        </tr>
      </table>
    </div>

    <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">
      <strong>Your draft is safely saved!</strong> You do not need to type everything from scratch — click below to edit and republish right away.
    </p>

    ${buildPrimaryButton(editAdUrl, '✏️ Edit & Republish Your Ad')}

    <p style="margin:12px 0 0;text-align:center;font-size:12px;color:#64748b;">
      <a href="${myAdsUrl}" style="color:#ea580c;font-weight:700;text-decoration:none;">Open My Listings</a>
      &nbsp;&middot;&nbsp;
      <a href="${postNewAdUrl}" style="color:#475569;font-weight:700;text-decoration:none;">Post a New Ad</a>
    </p>
  `

  const html = buildBrandedEmailHtml({
    eyebrow: isAiAutoRejected ? 'Instant Automated Review' : 'Listing Review Update',
    heading: 'Why your ad was not published & how to republish',
    bodyHtml,
    footerNote:
      'Once you edit and save your listing according to MyAdsIndia guidelines, it will be re-evaluated automatically.',
  })

  const text = [
    `Hi ${userName || 'Seller'},`,
    '',
    isAiAutoRejected
      ? `Our automated quality & safety system reviewed your ad "${adTitle}" (${formattedPrice} • ${location || 'India'}) instantly and could not publish it yet.`
      : `Your listing "${adTitle}" (${formattedPrice} • ${location || 'India'}) requires an update before it can be published on MyAdsIndia.`,
    '',
    `Cause of Rejection: ${reasonLabel}`,
    `Details: ${reasonMessage}`,
    '',
    `How to Fix & Republish:`,
    ...stepsToRender.map((s, idx) => `${idx + 1}. ${s}`),
    '',
    `Edit & Republish Your Ad: ${editAdUrl}`,
    `Manage My Listings: ${myAdsUrl}`,
  ].join('\n')

  try {
    const { data, error } = await resend.emails.send({
      from: resendFromEmail,
      replyTo: resendReplyTo,
      to: cleanEmail,
      subject: isAiAutoRejected
        ? `⚠️ Instant Alert: Why your ad "${adTitle}" was rejected & how to republish — MyAdsIndia`
        : `⚠️ Update required for your ad "${adTitle}" (${reasonLabel}) — MyAdsIndia`,
      html,
      text,
    })

    if (error) {
      console.error('Resend: Failed to send user ad rejected email:', error)
      return { success: false, error }
    }

    return { success: true, data }
  } catch (err) {
    console.error('Resend: Exception sending user ad rejected email:', err)
    return { success: false, error: err }
  }
}
