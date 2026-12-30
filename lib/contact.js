import { sanitizeHeaderValue } from './escapeHtml.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validate and normalize contact form input.
 * Returns { ok: true, values } or { ok: false, error }.
 */
export function validateContact(body) {
  const raw = body && typeof body === 'object' ? body : {};
  const values = {
    name: typeof raw.name === 'string' ? raw.name.trim() : '',
    email: typeof raw.email === 'string' ? raw.email.trim() : '',
    message: typeof raw.message === 'string' ? raw.message.trim() : '',
  };

  if (!values.name || !values.email || !values.message) {
    return { ok: false, error: 'All fields are required.' };
  }

  if (!EMAIL_REGEX.test(values.email)) {
    return { ok: false, error: 'Please provide a valid email address.' };
  }

  if (values.name.length > 100 || values.email.length > 200 || values.message.length > 2000) {
    return { ok: false, error: 'Input exceeds allowed length.' };
  }

  return { ok: true, values };
}

/** Build a header-safe notification subject from the sender's name. */
export function buildNotificationSubject(name) {
  return `New Inquiry: ${sanitizeHeaderValue(name)}`;
}
