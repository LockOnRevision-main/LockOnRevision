/**
 * POST /api/school?action=annual-verification-verify
 * Body: { challengeId, answer, userId }
 */
import { doc, getDoc, setDoc, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "../../src/config/firebase.js";
import { verifyAuth } from "../lib/auth.js";

const MAX_ATTEMPTS = 10;

export default async function handler(req, res) {
  const corsHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" };
  for (const [k, v] of Object.entries(corsHeaders)) res.setHeader(k, v);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try { req.user = await verifyAuth(req); } catch { return res.status(401).json({ error: "Missing or invalid Authorization header" }); }
  try {
    const { challengeId, answer, userId } = req.body || {};
    if (userId !== req.user.uid) return res.status(403).json({ error: "Can only verify for yourself" });
    const challengeRef = doc(db, "captchaChallenges", challengeId);
    const result = await runTransaction(db, async (transaction) => {
      const challengeSnap = await transaction.get(challengeRef);
      if (!challengeSnap.exists()) throw new Error("Challenge not found or expired");
      const data = challengeSnap.data();
      if (data.userId !== req.user.uid) throw new Error("Challenge not valid for this user");
      const expiresAt = new Date(data.expiresAt).getTime();
      if (Date.now() > expiresAt) throw new Error("Challenge expired");
      if (data.blocked) return { verified: false, blocked: true, remainingAttempts: 0 };
      if (data.attempts >= data.maxAttempts) { transaction.update(challengeRef, { blocked: true }); return { verified: false, blocked: true, remainingAttempts: 0 }; }
      const isCorrect = data.answer.toUpperCase() === answer.toUpperCase().trim();
      if (isCorrect) {
        const userSecurityRef = doc(db, "userSecurity", req.user.uid);
        transaction.update(userSecurityRef, { annualVerified: true, annualVerifiedYear: data.verificationYear || new Date().getFullYear(), lastVerificationAt: serverTimestamp(), failedAttempts: 0, blocked: false, supportRequired: false });
        transaction.update(challengeRef, { verified: true, verifiedAt: serverTimestamp() });
        return { verified: true };
      } else {
        const nextAttempts = data.attempts + 1;
        const remaining = data.maxAttempts - nextAttempts;
        transaction.update(challengeRef, { attempts: nextAttempts, lastAttemptAt: serverTimestamp() });
        const userSecurityRef = doc(db, "userSecurity", req.user.uid);
        transaction.update(userSecurityRef, { failedAttempts: nextAttempts });
        if (remaining <= 0) { transaction.update(challengeRef, { blocked: true }); transaction.update(userSecurityRef, { blocked: true, supportRequired: true }); }
        return { verified: false, remainingAttempts: remaining > 0 ? remaining : 0, blocked: remaining <= 0 };
      }
    });
    if (result.blocked) {
      return res.status(403).json({ error: "Verification assistance required", message: "Your annual security verification could not be completed. Please contact us for assistance.", contactEmail: "lockonrevision@gmail.com", remainingAttempts: 0, blocked: true });
    }
    if (!result.verified) return res.status(400).json({ error: result.error || "Incorrect code. Please try again.", remainingAttempts: result.remainingAttempts, blocked: false });
    return res.status(200).json({ verified: true });
  } catch (error) { return res.status(500).json({ error: error.message || "Verification failed" }); }
}
