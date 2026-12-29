/**
 * GET /api/school?action=annual-verification-users
 * Admin-only: List all users with verification status.
 */
import { doc, getDoc, getDocs, collection, query, orderBy } from "firebase/firestore";
import { db } from "../../src/config/firebase.js";
import { verifyAuth } from "../lib/auth.js";

export default async function handler(req, res) {
  const corsHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" };
  for (const [k, v] of Object.entries(corsHeaders)) res.setHeader(k, v);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  try { req.user = await verifyAuth(req); } catch { return res.status(401).json({ error: "Missing or invalid Authorization header" }); }
  try {
    const userSnap = await getDoc(doc(db, "users", req.user.uid));
    if (!userSnap.exists()) return res.status(403).json({ error: "User not found" });
    const data = userSnap.data();
    if (data.isAdmin !== true && data.role !== "admin") return res.status(403).json({ error: "Admin access required" });
    const usersSnap = await getDocs(query(collection(db, "users"), orderBy("name", "asc")));
    const securitySnap = await getDocs(collection(db, "userSecurity"));
    const securityMap = {}; securitySnap.docs.forEach((d) => { securityMap[d.id] = d.data(); });
    const users = usersSnap.docs.map((d) => {
      const dData = d.data(); const sec = securityMap[d.id] || {};
      return { id: d.id, name: dData.name || "Unknown", email: dData.email || "", role: dData.role || "user", annualVerified: sec.annualVerified || false, annualVerifiedYear: sec.annualVerifiedYear || null, failedAttempts: sec.failedAttempts || 0, blocked: sec.blocked || false, supportRequired: sec.supportRequired || false, lastVerificationAt: sec.lastVerificationAt || null };
    });
    return res.status(200).json({ users });
  } catch (error) { return res.status(500).json({ error: "Failed to load users" }); }
}
