/**
 * GET /api/school?action=annual-verification-settings
 * POST /api/school?action=annual-verification-settings
 */
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../src/config/firebase.js";
import { verifyAuth } from "../lib/auth.js";

const SETTINGS_DOC_ID = "annualCaptcha";

async function requireAdmin(req, res) {
  try { req.user = await verifyAuth(req); } catch { return res.status(401).json({ error: "Missing or invalid Authorization header" }); }
  const userSnap = await getDoc(doc(db, "users", req.user.uid));
  if (!userSnap.exists()) return res.status(403).json({ error: "User not found" });
  const data = userSnap.data();
  if (data.isAdmin !== true && data.role !== "admin") return res.status(403).json({ error: "Admin access required" });
  return null;
}

export default async function handler(req, res) {
  const corsHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" };
  for (const [k, v] of Object.entries(corsHeaders)) res.setHeader(k, v);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method === "GET") {
    try {
      try { req.user = await verifyAuth(req); } catch {}
      const settingsSnap = await getDoc(doc(db, "securitySettings", SETTINGS_DOC_ID));
      if (!settingsSnap.exists()) {
        return res.status(200).json({ enabled: false, verificationYear: new Date().getFullYear(), startDate: null, endDate: null, updatedAt: null, updatedBy: null });
      }
      return res.status(200).json(settingsSnap.data());
    } catch (e) { return res.status(500).json({ error: "Failed to load settings" }); }
  }
  if (req.method === "POST") {
    const err = await requireAdmin(req, res); if (err) return err;
    try {
      const { enabled, verificationYear, startDate, endDate } = req.body || {};
      await setDoc(doc(db, "securitySettings", SETTINGS_DOC_ID), {
        enabled: enabled === true, verificationYear: verificationYear || new Date().getFullYear(),
        startDate: startDate || null, endDate: endDate || null, updatedAt: serverTimestamp(), updatedBy: req.user.uid,
      }, { merge: true });
      return res.status(200).json({ ok: true });
    } catch (error) { return res.status(500).json({ error: "Failed to update settings" }); }
  }
  return res.status(405).json({ error: "Method not allowed" });
}
