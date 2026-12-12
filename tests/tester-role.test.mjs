import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

import {
  canAccessAdmin,
  canAccessTester,
  isTesterOrAdmin,
} from "../src/utils/permissions.js";
import { canAccessFeature, FEATURE_FLAGS } from "../src/lib/featureFlags.js";

describe("Tester Role: permissions", () => {
  it("canAccessAdmin returns true for isAdmin=true", () => {
    assert.equal(canAccessAdmin({ isAdmin: true }), true);
    assert.equal(canAccessAdmin({ role: "admin" }), true);
    assert.equal(canAccessAdmin({ isAdmin: false, role: "user" }), false);
    assert.equal(canAccessAdmin(null), false);
    assert.equal(canAccessAdmin({}), false);
  });

  it("canAccessTester returns true for tester=true", () => {
    assert.equal(canAccessTester({ tester: true }), true);
    assert.equal(canAccessTester({ tester: false }), false);
    assert.equal(canAccessTester(null), false);
    assert.equal(canAccessTester({}), false);
  });

  it("isTesterOrAdmin returns true for either role", () => {
    assert.equal(isTesterOrAdmin({ isAdmin: true }), true);
    assert.equal(isTesterOrAdmin({ tester: true }), true);
    assert.equal(isTesterOrAdmin({ isAdmin: false, tester: false }), false);
    assert.equal(isTesterOrAdmin(null), false);
  });

  it("admin status takes priority over tester status", () => {
    const adminWhoIsAlsoTester = { isAdmin: true, tester: true };
    assert.equal(canAccessAdmin(adminWhoIsAlsoTester), true);
    assert.equal(canAccessTester(adminWhoIsAlsoTester), true);
    assert.equal(isTesterOrAdmin(adminWhoIsAlsoTester), true);
  });
});

describe("Tester Role: feature flag access (canAccessFeature)", () => {
  const admin = { isAdmin: true, role: "admin" };
  const tester = { isAdmin: false, role: "user", tester: true };
  const normalUser = { isAdmin: false, role: "user", tester: false };
  const noUser = null;

  it("disabled features are inaccessible even to testers", () => {
    // podcasts is enabled in FEATURE_FLAGS, but test with a disabled feature
    assert.equal(canAccessFeature(normalUser, "nonexistent_feature"), false);
    assert.equal(canAccessFeature(tester, "nonexistent_feature"), false);
    // Admin can still access disabled features (bypass)
    assert.equal(canAccessFeature(admin, "nonexistent_feature"), true);
  });

  it("admin can access all enabled features", () => {
    assert.equal(canAccessFeature(admin, "podcasts"), true);
  });

  it("tester can access enabled tester-only features", () => {
    assert.equal(canAccessFeature(tester, "podcasts"), true);
  });

  it("normal user cannot access tester-only features", () => {
    assert.equal(canAccessFeature(normalUser, "podcasts"), false);
  });

  it("no user (null) cannot access any feature", () => {
    assert.equal(canAccessFeature(noUser, "podcasts"), false);
  });
});

describe("Tester Role: set-tester handler security", () => {
  const src = read("server/handlers/set-tester.js");

  it("is platform-admin only", () => {
    assert.ok(src.includes("isPlatformAdmin(db, user.uid)"), "platform gate");
    assert.ok(src.includes("Platform admin required."), "explicit 403 denial");
  });

  it("validates uid and tester boolean", () => {
    assert.ok(src.includes("Invalid uid."), "uid validation");
    assert.ok(src.includes("tester must be a boolean."), "tester validation");
  });

  it("verifies target user exists in Firebase Auth", () => {
    assert.ok(src.includes("getAuth().getUser(uid)"), "Auth user check");
  });

  it("writes tester field atomically with audit", () => {
    assert.ok(src.includes("batch.set(userRef,"), "user doc update in batch");
    assert.ok(src.includes("batch.set(auditRef(db)"), "audit in same batch");
    assert.ok(src.includes("await batch.commit()"), "single commit");
  });

  it("is idempotent when tester value unchanged", () => {
    assert.ok(src.includes("already: true"), "idempotent response");
  });

  it("is auth-gated and rate-limited", () => {
    assert.ok(src.includes("authedUser"), "verified token");
    assert.ok(src.includes('checkRate(req, res, "set-tester"'), "rate-limited");
  });

  it("dispatcher wires set-tester", async () => {
    const school = await import("../api/school.js");
    const direct = await import("../server/handlers/set-tester.js");
    assert.equal(typeof school.ACTIONS["set-tester"], "function");
    assert.equal(school.ACTIONS["set-tester"], direct.default);
  });
});

describe("Tester Role: podcast handlers enforce feature flags", () => {
  const scriptSrc = read("server/handlers/generate-podcast-script.js");
  const audioSrc = read("server/handlers/generate-podcast-audio.js");
  const listSrc = read("server/handlers/list-podcasts.js");

  it("generate-podcast-script checks feature flag", () => {
    assert.ok(scriptSrc.includes("canAccessFeature"), "uses canAccessFeature");
    assert.ok(scriptSrc.includes('"podcasts"'), "checks podcasts feature");
    assert.ok(scriptSrc.includes("403"), "returns 403 on denial");
  });

  it("generate-podcast-audio checks feature flag", () => {
    assert.ok(audioSrc.includes("canAccessFeature"), "uses canAccessFeature");
    assert.ok(audioSrc.includes('"podcasts"'), "checks podcasts feature");
    assert.ok(audioSrc.includes("403"), "returns 403 on denial");
  });

  it("list-podcasts checks feature flag", () => {
    assert.ok(listSrc.includes("canAccessFeature"), "uses canAccessFeature");
    assert.ok(listSrc.includes('"podcasts"'), "checks podcasts feature");
    assert.ok(listSrc.includes("403"), "returns 403 on denial");
  });
});

describe("Tester Role: frontend guards", () => {
  const src = read("src/pages/PodcastStudioPage.jsx");
  const appShell = read("src/components/AppShell.jsx");

  it("PodcastStudioPage redirects if no feature access", () => {
    assert.ok(src.includes("canAccessFeature(profile, \"podcasts\")"), "feature check on load");
    assert.ok(src.includes('<Navigate to="/app" replace />'), "redirects when denied");
  });

  it("AppShell conditionally renders podcast nav item", () => {
    assert.ok(appShell.includes("canAccessFeature(profile, \"podcasts\")"), "nav gating");
    assert.ok(appShell.includes("{canAccessPodcasts ?"), "conditional render");
  });

  it("PodcastStudioPage shows BETA ACCESS badge", () => {
    assert.ok(src.includes("admin.beta_access"), "beta access badge");
    assert.ok(src.includes("admin.beta_disclaimer"), "beta disclaimer text");
  });

  it("AdminPage has Beta Testing Management section", () => {
    const adminSrc = read("src/pages/AdminPage.jsx");
    assert.ok(adminSrc.includes("setTester"), "setTester import");
    assert.ok(adminSrc.includes("beta_testing"), "beta testing view");
    assert.ok(adminSrc.includes("BetaTestingPanel"), "BetaTestingPanel component");
  });
});
