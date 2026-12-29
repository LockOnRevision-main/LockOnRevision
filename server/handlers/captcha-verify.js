/**
 * POST /api/ai?action=captcha-verify
 * Body: { challengeId, answer, purpose: "signup" | "annual" }
 */
import { doc, getDoc, setDoc, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "../../src/config/firebase.js";

const MAX_ATTEMPTS = 10;

export default async function handler(req, res) {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
  for (const [key, value] of Object.entries(corsHeaders)) {
    res.setHeader(key, value);
  }
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { challengeId, answer, purpose = "signup" } = req.body || {};
    if (!challengeId || !answer) return res.status(400).json({ error: "Missing challengeId or answer" });
    const challengeRef = doc(db, "captchaChallenges", challengeId);
    const result = await runTransaction(db, async (transaction) => {
      const challengeSnap = await transaction.get(challengeRef);
      if (!challengeSnap.exists()) throw new Error("Challenge not found or expired");
      const data = challengeSnap.data();
      const expiresAt = new Date(data.expiresAt).getTime();
      if (Date.now() > expiresAt) throw new Error("Challenge expired");
      if (data.blocked) return { verified: false, blocked: true, remainingAttempts: 0 };
      if (data.attempts >= data.maxAttempts) {
        transaction.update(challengeRef, { blocked: true });
        return { verified: false, blocked: true, remainingAttempts: 0 };
      }
      const isCorrect = data.answer.toUpperCase() === answer.toUpperCase().trim();
      if (isCorrect) {
        transaction.update(challengeRef, { verified: true, verifiedAt: serverTimestamp() });
        return { verified: true };
      }
      const nextAttempts = data.attempts + 1;
      const remaining = data.maxAttempts - nextAttempts;
      transaction.update(challengeRef, { attempts: nextAttempts, lastAttemptAt: serverTimestamp() });
      if (remaining <= 0) transaction.update(challengeRef, { blocked: true });
      return { verified: false, remainingAttempts: remaining > 0 ? remaining : 0, blocked: remaining <= 0 };
    });
    if (result.blocked) {
      return res.status(403).json({ error: "We suspect you're a robot. Please try a different account.", remainingAttempts: 0, blocked: true });
    }
    if (!result.verified) {
      return res.status(400).json({ error: result.error || "Incorrect code. Please try again.", remainingAttempts: result.remainingAttempts, blocked: false });
    }
    return res.status(200).json({ verified: true });
  } catch (error) {
    console.error("[captcha-verify] Error:", error);
    return res.status(500).json({ error: error.message || "Verification failed" });
  }
}
