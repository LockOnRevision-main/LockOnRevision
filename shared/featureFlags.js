/**
 * Central feature flag configuration for experimental features.
 *
 * Each feature key maps to its release status:
 *  - enabled: boolean — whether the feature is active at all
 *  - testerOnly: boolean — if true, only admins and testers can access
 *
 * Admin always bypasses all restrictions.
 * Testers can access enabled + testerOnly features.
 * Normal users can access enabled features that are not testerOnly.
 * Disabled features are inaccessible to everyone except admins.
 */

export const FEATURE_FLAGS = {
  podcasts: {
    enabled: true,
    testerOnly: true,
  },
  projectPath: {
    enabled: true,
    testerOnly: false,
  },
  bharatLearn: {
    enabled: true,
    testerOnly: false,
  },
  scholarFind: {
    enabled: true,
    testerOnly: false,
  },
  freeMock: {
    enabled: true,
    testerOnly: false,
  },
  tryBeforePro: {
    enabled: true,
    testerOnly: false,
  },
  skillForge: {
    enabled: true,
    testerOnly: false,
  },
  opportunityHub: {
    enabled: true,
    testerOnly: false,
  },
  careerCompass: {
    enabled: true,
    testerOnly: false,
  },
};

export function getFeatureFlag(featureKey) {
  return FEATURE_FLAGS[featureKey] || { enabled: false, testerOnly: false };
}

/**
 * Central permission helper for experimental feature access.
 *
 * Logic:
 *  1. If feature is disabled → deny (except admin)
 *  2. If user is admin → allow
 *  3. If feature is publicly released (enabled, not testerOnly) → allow authenticated users
 *  4. If feature is tester-only → allow testers and admins
 *  5. Otherwise → deny
 *
 * @param {Object} user - User profile object with isAdmin, role, tester fields
 * @param {string} featureKey - The feature flag key to check
 * @returns {boolean} Whether the user may access the feature
 */
export function canAccessFeature(user, featureKey) {
  const flag = getFeatureFlag(featureKey);

  // 1. Disabled features: deny everyone (except admin, checked below)
  if (!flag.enabled) {
    return canAccessAdmin(user);
  }

  // 2. Admin always bypasses all restrictions
  if (canAccessAdmin(user)) {
    return true;
  }

  // 3. Publicly released features: available to any authenticated user
  if (flag.enabled && !flag.testerOnly) {
    return !!user;
  }

  // 4. Tester-only features: testers and admins only
  if (flag.enabled && flag.testerOnly) {
    return canAccessTester(user) || canAccessAdmin(user);
  }

  // 5. Otherwise deny
  return false;
}

function canAccessAdmin(user) {
  if (!user) return false;
  if (user.isAdmin === true) return true;
  if (user.role === "admin") return true;
  return false;
}

function canAccessTester(user) {
  if (!user) return false;
  if (user.tester === true) return true;
  return false;
}
