import { URLSearchParams } from 'node:url';
import { createLogger } from './_lib/forge-integrity.js';

const log = createLogger('turnstile-verify');

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const SITEVERIFY_TIMEOUT_MS = 10000;

const EXPECTED_ACTION = 'login';
const ALLOWED_HOSTNAMES = [
  'lockonrevision.vercel.app',
  'lockonrevision.web.app',
  ...(process.env.NODE_ENV === 'production' ? [] : ['localhost', '127.0.0.1']),
];

function isAllowedHostname(hostname) {
  if (!hostname) return false;
  const h = hostname.toLowerCase();
  return ALLOWED_HOSTNAMES.some((allowed) => h === allowed.toLowerCase());
}

async function verifyTurnstileToken(token, remoteIp, action, hostname) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !secret.trim()) {
    log.error('Turnstile secret is not configured on the server');
    throw new Error('Turnstile is not configured');
  }

  const formData = new URLSearchParams();
  formData.append('secret', secret);
  formData.append('response', token);
  if (remoteIp) formData.append('remoteip', remoteIp);

  const controller = new globalThis.AbortController();
  const timeoutId = setTimeout(() => controller.abort(), SITEVERIFY_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(SITEVERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData.toString(),
      signal: controller.signal,
    });
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      log.warn('Turnstile siteverify request timed out');
      throw new Error('Turnstile verification timed out');
    }
    log.warn('Turnstile siteverify request failed', { error: error.message });
    throw new Error('Turnstile verification failed');
  } finally {
    clearTimeout(timeoutId);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    log.warn('Turnstile siteverify returned non-JSON response', { status: response.status });
    throw new Error('Turnstile verification returned an unexpected response');
  }

  if (!response.ok || typeof payload !== 'object' || payload === null) {
    log.warn('Turnstile siteverify returned non-ok response', { status: response.status });
    throw new Error('Turnstile verification failed');
  }

  if (payload.success !== true) {
    const codes = Array.isArray(payload['error-codes']) ? payload['error-codes'] : [];
    log.warn('Turnstile token verification rejected', { errorCodes: codes });
    throw new Error('Invalid or expired Turnstile token');
  }

  if (payload.action && payload.action !== action) {
    log.warn('Turnstile action mismatch', { expected: action, received: payload.action });
    throw new Error('Turnstile action mismatch');
  }

  if (hostname && payload.hostname && !isAllowedHostname(payload.hostname)) {
    log.warn('Turnstile hostname not allowed', { hostname: payload.hostname });
    throw new Error('Turnstile hostname not allowed');
  }

  return { ok: true };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Public CAPTCHA verification endpoint: no auth required, since it gates
  // pre-auth actions (account creation, password reset).
  try {
    const { token, action = EXPECTED_ACTION, hostname } = req.body || {};
    const remoteIp = req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress;

    if (!token || typeof token !== 'string' || token.trim().length === 0) {
      log.warn('Turnstile verification request missing token');
      return res.status(400).json({ error: 'Missing Turnstile token' });
    }

    await verifyTurnstileToken(token, remoteIp, action, hostname);

    log.info('Turnstile token verified successfully');
    return res.status(200).json({ ok: true, verified: true });
  } catch (error) {
    log.error('Turnstile verification error', { message: error.message });
    return res.status(400).json({ error: error.message || 'Turnstile verification failed' });
  }
}
