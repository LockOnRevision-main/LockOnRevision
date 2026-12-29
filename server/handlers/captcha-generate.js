/**
 * POST /api/ai?action=captcha-generate
 * Body: { purpose: "signup" | "annual" }
 * Returns: { challengeId, expiresAt }
 */
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../src/config/firebase.js";
import crypto from "node:crypto";

const CHAR_SET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CAPTCHA_LENGTH = 8;
const CHALLENGE_TTL_MS = 10 * 60 * 1000;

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
    const { purpose = "signup" } = req.body || {};
    const challengeId = crypto.randomBytes(16).toString("hex");
    let answer = "";
    for (let i = 0; i < CAPTCHA_LENGTH; i++) {
      answer += CHAR_SET.charAt(Math.floor(Math.random() * CHAR_SET.length));
    }
    const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS).toISOString();
    const challengeRef = doc(db, "captchaChallenges", challengeId);
    await setDoc(challengeRef, {
      challengeId, answer, purpose, attempts: 0, maxAttempts: 10, blocked: false,
      createdAt: serverTimestamp(), expiresAt,
    });
    return res.status(200).json({ challengeId, expiresAt });
  } catch (error) {
    console.error("[captcha-generate] Error:", error);
    return res.status(500).json({ error: "Failed to generate CAPTCHA challenge" });
  }
}
