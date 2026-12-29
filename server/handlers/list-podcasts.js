/**
 * POST /api/school?action=list-podcasts
 * Lists podcasts for a user.
 * Body: { userId, page, pageSize }
 * Returns: { podcasts, recent, saved }
 */
import { getAdminDb, cors, authedUser, checkRate } from "../lib/schoolServer.js";
import { assertString } from "../lib/validation.js";
import { canAccessFeature } from '../../shared/featureFlags.js';

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const user = await authedUser(req, res);
  if (!user) return;
  if (!checkRate(req, res, "list-podcasts", 30)) return;

  // Feature flag enforcement: only admins and testers can access podcasts
  let db;
  let userSnap;
  try {
    db = await getAdminDb();
    userSnap = await db.collection("users").doc(user.uid).get();
  } catch (e) {
    return res.status(500).json({ error: e.message || "Failed to load user data." });
  }
  if (!userSnap.exists) {
    return res.status(404).json({ error: "User not found." });
  }
  const userData = userSnap.data() || {};
  if (!canAccessFeature(userData, "podcasts")) {
    return res.status(403).json({ error: "Feature not available." });
  }

  try {
    const { userId, page = 1, pageSize = 20 } = req.method === "GET" ? req.query : (req.body || {});
    assertString(userId, "userId", { max: 128 });

    // Users can only list their own podcasts
    if (userId !== user.uid) {
      return res.status(403).json({ error: "You can only list your own podcasts." });
    }

    const snap = await db.collection("podcasts")
      .where("userId", "==", userId)
      .orderBy("updatedAt", "desc")
      .get();

    const all = snap.docs.map((d) => {
      const data = d.data() || {};
      return { id: d.id, ...data };
    });

    const recent = all.slice(0, 4);
    const saved = all.filter((p) => p.saved).slice(0, 4);

    return res.status(200).json({
      ok: true,
      podcasts: all,
      recent,
      saved,
    });
  } catch (e) {
    return res.status(500).json({ error: e.message || "Failed to list podcasts." });
  }
}
