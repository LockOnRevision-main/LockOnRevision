/**
 * POST /api/school?action=annual-verification-check
 * Body: { userId }
 */
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../src/config/firebase.js";
import { verifyAuth } from "../lib/auth.js";

export default async function handler(req, res) {
  const corsHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" };
  for (const [k, v] of Object.entries(corsHeaders)) res.setHeader(k, v);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try { req.user = await verifyAuth(req); } catch { return res.status(401).json({ error: "Missing or invalid Authorization header" }); }
  try {
    const { userId } = req.body || {};
    if (userId !== req.user.uid) return res.status(403).json({ error: "Can only check your own status" });
    const settingsSnap = await getDoc(doc(db, "securitySettings", "annualCaptcha"));
    const settings = settingsSnap.exists() ? settingsSnap.data() : { enabled: false };
    if (!settings.enabled) return res.status(200).json({ required: false, verified: true, year: null, settings: { enabled: false } });
    const userSecuritySnap = await getDoc(doc(db, "userSecurity", userId));
    const userSecurity = userSecuritySnap.exists() ? userSecuritySnap.data() : {};
    const currentYear = new Date().getFullYear();
    const verificationYear = settings.verificationYear || currentYear;
    const isVerified = userSecurity.annualVerified === true && userSecurity.annualVerifiedYear === verificationYear && !userSecurity.blocked;
    return res.status(200).json({ required: !isVerified && settings.enabled, verified: isVerified, year: verificationYear, settings: { enabled: settings.enabled, verificationYear: settings.verificationYear, startDate: settings.startDate, endDate: settings.endDate }, userSecurity: { failedAttempts: userSecurity.failedAttempts || 0, blocked: userSecurity.blocked || false, supportRequired: userSecurity.supportRequired || false, lastVerificationAt: userSecurity.lastVerificationAt } });
  } catch (error) { return res.status(500).json({ error: "Failed to check verification status" }); }
}
