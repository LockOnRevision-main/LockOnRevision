/**
 * POST /api/school?action=annual-verification-challenge
 * Body: { userId }
 */
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../src/config/firebase.js";
import { verifyAuth } from "../lib/auth.js";
import crypto from "node:crypto";

const CHAR_SET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CAPTCHA_LENGTH = 8;
const CHALLENGE_TTL_MS = 10 * 60 * 1000;

export default async function handler(req, res) {
  const corsHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" };
  for (const [k, v] of Object.entries(corsHeaders)) res.setHeader(k, v);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try { req.user = await verifyAuth(req); } catch { return res.status(401).json({ error: "Missing or invalid Authorization header" }); }
  try {
    const { userId } = req.body || {};
    if (userId !== req.user.uid) return res.status(403).json({ error: "Can only request challenge for yourself" });
    const challengeId = crypto.randomBytes(16).toString("hex");
    let answer = "";
    for (let i = 0; i < CAPTCHA_LENGTH; i++) answer += CHAR_SET.charAt(Math.floor(Math.random() * CHAR_SET.length));
    const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS).toISOString();
    const challengeRef = doc(db, "captchaChallenges", challengeId);
    await setDoc(challengeRef, { challengeId, answer, purpose: "annual", userId, attempts: 0, maxAttempts: 10, blocked: false, createdAt: serverTimestamp(), expiresAt });
    return res.status(200).json({ challengeId, expiresAt });
  } catch (error) { return res.status(500).json({ error: "Failed to generate challenge" }); }
}
