/**
 * POST /api/school?action=set-tester — platform-admin-only tester management.
 * Body: { uid, tester: boolean }
 *
 * Guardrails:
 *  - Caller must be a platform admin (isAdmin === true via users doc).
 *  - Target user must exist in Firebase Auth (canonical UID).
 *  - Sets/clears the `tester` boolean field on the target user's Firestore doc.
 *  - Admin SDK writes the doc (bypasses Firestore rules); caller is verified first.
 *  - Audit entry written atomically in the same batch.
 *  - Idempotent: setting the same value returns ok without error.
 */
import { getAdminDb, cors, authedUser, checkRate, isPlatformAdmin, auditRef, auditData } from "../lib/schoolServer.js";

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const user = await authedUser(req, res);
  if (!user) return;
  if (!checkRate(req, res, "set-tester", 10)) return;

  const { uid, tester } = req.body || {};
  if (typeof uid !== "string" || !uid.trim()) return res.status(400).json({ error: "Invalid uid." });
  if (typeof tester !== "boolean") return res.status(400).json({ error: "tester must be a boolean." });

  try {
    const db = await getAdminDb();
    if (!(await isPlatformAdmin(db, user.uid))) {
      return res.status(403).json({ error: "Platform admin required." });
    }

    // Target user must exist in Firebase Auth
    const { getAuth } = await import("firebase-admin/auth");
    await getAuth().getUser(uid);

    const userRef = db.collection("users").doc(uid);
    const snap = await userRef.get();
    if (!snap.exists) {
      return res.status(404).json({ error: "User profile not found." });
    }

    const current = snap.data() || {};
    if (current.tester === tester) {
      // Idempotent: no change needed
      return res.status(200).json({ ok: true, already: true, uid, tester });
    }

    const now = new Date().toISOString();
    const batch = db.batch();
    batch.set(userRef, { tester, updatedAt: now }, { merge: true });
    batch.set(auditRef(db), auditData({
      actorUid: user.uid, action: "tester.assign", targetUid: uid,
      scope: "tester", before: !!current.tester, after: tester,
    }));
    await batch.commit();

    return res.status(200).json({ ok: true, already: false, uid, tester });
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.status ? e.message : "Tester assignment failed." });
  }
}
