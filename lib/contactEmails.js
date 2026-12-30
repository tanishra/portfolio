import { escapeHtml } from './escapeHtml.js';

/** Notification email sent to the site owner. All user input is HTML-escaped. */
export function buildNotificationEmailHtml({ name, email, message, sentAt = new Date() }) {
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeMessage = escapeHtml(message);
  const sentAtLabel = sentAt.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #FAFAF8; color: #111111; margin: 0; padding: 0; -webkit-font-smoothing: antialiased; }
            .wrapper { width: 100%; padding: 40px 20px; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #E8E6E0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.04); }
            .header { background: #111111; padding: 32px; text-align: left; }
            .header-label { font-family: 'JetBrains Mono', monospace; font-size: 10px; color: #C4614A; text-transform: uppercase; letter-spacing: 0.2em; margin-bottom: 8px; }
            .header-title { font-size: 20px; font-weight: 700; color: #FAFAF8; margin: 0; }
            .content { padding: 32px; }
            .info-grid { display: table; width: 100%; margin-bottom: 24px; border-bottom: 1px solid #F4F2EE; padding-bottom: 24px; }
            .info-row { display: table-row; }
            .info-cell-label { display: table-cell; width: 100px; padding-bottom: 12px; font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #A3A3A3; text-transform: uppercase; letter-spacing: 0.1em; }
            .info-cell-value { display: table-cell; padding-bottom: 12px; font-size: 14px; font-weight: 600; color: #111111; }
            .message-label { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #C4614A; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 16px; }
            .message-body { font-size: 15px; line-height: 1.7; color: #525252; white-space: pre-wrap; background: #FDFBFA; padding: 24px; border-radius: 12px; border: 1px solid #F3EFED; }
            .footer { padding: 24px 32px; background: #FAFAF8; border-top: 1px solid #E8E6E0; text-align: center; }
            .footer-text { font-size: 11px; color: #A3A3A3; line-height: 1.5; margin: 0; }
            .accent { color: #C4614A; }
          </style>
        </head>
        <body>
          <div class="wrapper">
            <div class="container">
              <div class="header">
                <div class="header-label">System Notification</div>
                <h1 class="header-title">Incoming Shipment <span class="accent">/</span> Message</h1>
              </div>

              <div class="content">
                <div class="info-grid">
                  <div class="info-row">
                    <div class="info-cell-label">Sender</div>
                    <div class="info-cell-value">${safeName}</div>
                  </div>
                  <div class="info-row">
                    <div class="info-cell-label">Channel</div>
                    <div class="info-cell-value">${safeEmail}</div>
                  </div>
                </div>

                <div class="message-label">Transmission</div>
                <div class="message-body">${safeMessage}</div>
              </div>

              <div class="footer">
                <p class="footer-text">
                  Sent from your Portfolio Engine · ${sentAtLabel} IST
                </p>
                <p class="footer-text" style="margin-top: 4px;">
                  Reply directly to this email to open a secure line with <span style="color: #111111; font-weight: 600;">${safeName}</span>.
                </p>
              </div>
            </div>
          </div>
        </body>
        </html>
      `;
}

/** Confirmation email sent to the sender. All user input is HTML-escaped. */
export function buildConfirmationEmailHtml({ name }) {
  const safeName = escapeHtml(name);

  return `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: -apple-system, sans-serif; background-color: #FAFAF8; color: #111111; margin: 0; padding: 0; }
            .container { max-width: 560px; margin: 0 auto; padding: 40px 24px; }
            .accent { color: #C4614A; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Hey ${safeName}! 👋</h2>
            <p style="color: #525252; line-height: 1.6;">
              Got your message — I'll get back to you soon (usually within 24 hours).
            </p>
            <p style="color: #525252; line-height: 1.6;">
              In the meantime, feel free to check out my projects on 
              <a href="https://github.com/tanishra" style="color: #C4614A;">GitHub</a> or connect on 
              <a href="https://linkedin.com/in/tr26" style="color: #C4614A;">LinkedIn</a>.
            </p>
            <p style="color: #A3A3A3; font-size: 13px; margin-top: 32px;">— Tanish Rajput, AI Engineer</p>
          </div>
        </body>
        </html>
      `;
}
