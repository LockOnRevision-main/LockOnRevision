import { apiFetch } from "../utils/apiFetch.js";

const MAX_ATTEMPTS = 10;

/**
 * Check if annual verification is enabled and get settings.
 */
export async function getAnnualVerificationSettings() {
  const res = await apiFetch("/api/annual-verification-settings", {
    method: "GET",
  });
  if (!res.ok) return { enabled: false };
  return res.json();
}

/**
 * Check if a user needs annual verification.
 * Returns { required: boolean, verified: boolean, year: number|null }
 */
export async function checkAnnualVerification(userId) {
  const res = await apiFetch("/api/annual-verification-check", {
    method: "POST",
    body: JSON.stringify({ userId }),
  });
  if (!res.ok) return { required: false, verified: false, year: null };
  return res.json();
}

/**
 * Generate a CAPTCHA challenge for annual verification.
 */
export async function generateAnnualCaptchaChallenge(userId) {
  const res = await apiFetch("/api/annual-verification-challenge", {
    method: "POST",
    body: JSON.stringify({ userId }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to generate verification challenge");
  }
  return res.json();
}

/**
 * Verify an annual CAPTCHA answer.
 */
export async function verifyAnnualCaptcha(challengeId, answer, userId) {
  const res = await apiFetch("/api/annual-verification-verify", {
    method: "POST",
    body: JSON.stringify({ challengeId, answer, userId }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Annual verification failed");
  }
  return res.json();
}

/**
 * Admin: Get all users with verification status.
 */
export async function getAnnualVerificationUsers() {
  const res = await apiFetch("/api/annual-verification-users", {
    method: "GET",
  });
  if (!res.ok) return { users: [] };
  return res.json();
}

/**
 * Admin: Reset a user's annual verification attempts or status.
 */
export async function resetAnnualVerification(userId, resetType = "attempts") {
  const res = await apiFetch("/api/annual-verification-reset", {
    method: "POST",
    body: JSON.stringify({ userId, resetType }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Reset failed");
  }
  return res.json();
}

/**
 * Admin: Update annual verification settings.
 */
export async function updateAnnualVerificationSettings(settings) {
  const res = await apiFetch("/api/annual-verification-settings", {
    method: "POST",
    body: JSON.stringify(settings),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to update settings");
  }
  return res.json();
}

export { MAX_ATTEMPTS };
