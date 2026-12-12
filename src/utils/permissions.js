export function canAccessAdmin(profile) {
  if (!profile) return false;
  if (profile.isAdmin === true) return true;
  if (profile.role === "admin") return true;
  return false;
}

export function canAccessTester(profile) {
  if (!profile) return false;
  if (profile.tester === true) return true;
  return false;
}

export function isTesterOrAdmin(profile) {
  return canAccessAdmin(profile) || canAccessTester(profile);
}
