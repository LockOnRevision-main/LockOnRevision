import { apiFetch } from "../utils/apiFetch.js";

const MAX_ATTEMPTS = 10;

/**
 * Generate a new CAPTCHA challenge for signup.
 * Returns { challengeId, imageDataUrl, expiresAt }
 */
export async function generateCaptchaChallenge(purpose = "signup") {
  const res = await apiFetch("/api/captcha-generate", {
    method: "POST",
    body: JSON.stringify({ purpose }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to generate CAPTCHA challenge");
  }
  return res.json();
}

/**
 * Verify a CAPTCHA answer against the server.
 * Returns { verified: boolean, remainingAttempts?: number }
 */
export async function verifyCaptcha(challengeId, answer, purpose = "signup") {
  const res = await apiFetch("/api/captcha-verify", {
    method: "POST",
    body: JSON.stringify({ challengeId, answer, purpose }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "CAPTCHA verification failed");
  }
  return res.json();
}

/**
 * Check if a signup identity is blocked from CAPTCHA attempts.
 */
export async function checkSignupBlocked(identifier) {
  const res = await apiFetch("/api/captcha-check", {
    method: "POST",
    body: JSON.stringify({ purpose: "signup", identifier }),
  });
  if (!res.ok) return { blocked: false, attempts: 0 };
  return res.json();
}

export { MAX_ATTEMPTS };
