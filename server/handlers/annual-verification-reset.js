/**
 * POST /api/school?action=annual-verification-reset
 * Body: { userId, resetType: "attempts" | "status" }
 */
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../src/config/firebase.js";
import { verifyAuth } from "../lib/auth.js";

export default async function handler(req, res) {
  const corsHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" };
  for (const [k, v] of Object.entries(corsHeaders)) res.setHeader(k, v);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try { req.user = await verifyAuth(req); } catch { return res.status(401).json({ error: "Missing or invalid Authorization header" }); }
  try {
    const userSnap = await getDoc(doc(db, "users", req.user.uid));
    if (!userSnap.exists()) return res.status(403).json({ error: "User not found" });
    const data = userSnap.data();
    if (data.isAdmin !== true && data.role !== "admin") return res.status(403).json({ error: "Admin access required" });
    const { userId, resetType = "attempts" } = req.body || {};
    if (!userId) return res.status(400).json({ error: "userId is required" });
    const userSecurityRef = doc(db, "userSecurity", userId);
    const secSnap = await getDoc(userSecurityRef);
    if (!secSnap.exists()) return res.status(404).json({ error: "User security record not found" });
    const updates = { updatedAt: serverTimestamp(), updatedBy: req.user.uid };
    if (resetType === "attempts") { updates.failedAttempts = 0; updates.blocked = false; updates.supportRequired = false; }
    else if (resetType === "status") { updates.annualVerified = false; updates.annualVerifiedYear = null; updates.failedAttempts = 0; updates.blocked = false; updates.supportRequired = false; updates.lastVerificationAt = null; }
    else return res.status(400).json({ error: "Invalid resetType" });
    await setDoc(userSecurityRef, updates, { merge: true });
    return res.status(200).json({ ok: true, userId, resetType });
  } catch (error) { return res.status(500).json({ error: error.message || "Reset failed" }); }
}
