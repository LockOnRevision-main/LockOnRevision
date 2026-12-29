// Tests for admin page localization fixes
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

// Load the translation file
const translationFile = path.join(__dirname, "..", "src", "i18n", "locales", "en.json");
const translations = JSON.parse(fs.readFileSync(translationFile, "utf8"));

// Verify critical admin page translations exist
describe("Admin Page Localization", () => {
  it("should have 'description' translation", () => {
    assert.strictEqual(
      translations.admin_page.description,
      "Admin description",
      "Missing 'description' translation in admin_page"
    );
  });

  it("should have 'platform_overview' translation", () => {
    assert.strictEqual(
      translations.admin_page["platform_overview"],
      "Platform overview",
      "Missing 'platform_overview' translation in admin_page"
    );
  });

  it("should have 'platform_desc' translation", () => {
    assert.strictEqual(
      translations.admin_page["platform_desc"],
      "Server-side totals across all users. Unavailable metrics show as ΓÇö.",
      "Missing 'platform_desc' translation in admin_page"
    );
  });

  it("should have 'total_users' translation", () => {
    assert.strictEqual(
      translations.admin_page.total_users,
      "Total users",
      "Missing 'total_users' translation in admin_page"
    );
  });

  it("should have 'active_today' translation", () => {
    assert.strictEqual(
      translations.admin_page["active_today"],
      "Active today",
      "Missing 'active_today' translation in admin_page"
    );
  });

  it("should have 'grant_access' translation", () => {
    assert.strict_equal(
      translations.admin_page.grant_access,
      "Grant Access",
      "Missing 'grant_access' translation in admin_page"
    );
  });

  it("should have 'revoke_access' translation", () => {
    assert.strict_equal(
      translations.admin_page.revoke_access,
      "Revoke Access",
      "Missing 'revoke_access' translation in admin_page"
    );
  });
});