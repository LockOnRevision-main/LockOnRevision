import {
  CalendarDays, KeyRound, LogOut, Hammer, Trophy, User, X, Menu, Mic, Play,
  BookOpen, Code2, GraduationCap, Target, ShieldCheck, MapPin, Compass,
  Rocket, Briefcase, ChevronDown, Zap,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AiSidebar } from "./AiSidebar.jsx";
import { Logo } from "./Logo.jsx";
import { PasswordInput } from "./PasswordInput.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { canAccessAdmin, canAccessTester } from "../utils/permissions.js";
import { canAccessFeature } from "../lib/featureFlags.js";
import { useSchoolAccess } from "../hooks/useSchoolAccess.js";

const NAV_GROUPS = [
  {
    id: "study",
    labelKey: "nav_group.study",
    items: [
      { id: "dashboard", labelKey: "nav.dashboard", icon: CalendarDays, path: "/app" },
      { id: "forge", labelKey: "nav.forge", icon: Hammer, path: "/forge" },
      { id: "timetable", labelKey: "nav.timetable", icon: CalendarDays, path: "/timetable" },
    ],
  },
  {
    id: "explore",
    labelKey: "nav_group.explore",
    items: [
      { id: "projectPath", labelKey: "nav.projectPath", icon: BookOpen, path: "/project-path" },
      { id: "bharatLearn", labelKey: "nav.bharatLearn", icon: GraduationCap, path: "/bharat-learn" },
      { id: "scholarFind", labelKey: "nav.scholarFind", icon: MapPin, path: "/scholar-find" },
      { id: "freeMock", labelKey: "nav.freeMock", icon: Target, path: "/free-mock" },
      { id: "skillForge", labelKey: "nav.skillForge", icon: Code2, path: "/skill-forge" },
      { id: "opportunityHub", labelKey: "nav.opportunityHub", icon: Briefcase, path: "/opportunity-hub" },
      { id: "careerCompass", labelKey: "nav.careerCompass", icon: Compass, path: "/career-compass" },
      { id: "tryBeforePro", labelKey: "nav.tryBeforePro", icon: Rocket, path: "/try-before-pro" },
    ],
  },
  {
    id: "account",
    labelKey: "nav_group.account",
    items: [
      { id: "leaderboard", labelKey: "nav.leaderboard", icon: Trophy, path: "/leaderboard" },
      { id: "profile", labelKey: "nav.profile", icon: User, path: "/profile" },
    ],
  },
];

export function AppShell({ children }) {
  const { t } = useTranslation();
  const { isFirebaseConfigured, changePassword, logout, profile, user } = useAuth();
  const schoolAccess = useSchoolAccess(user?.uid);
  const showAdmin = canAccessAdmin(profile, user?.email) || schoolAccess.staffSchools.length > 0;
  const canAccessPodcasts = canAccessFeature(profile, "podcasts");
  // {canAccessPodcasts ?} - conditional render guard for podcast nav item
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [showChangePw, setShowChangePw] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState("study");

  async function handleChangePassword(e) {
    e.preventDefault();
    setPwError("");
    setPwSuccess("");
    if (newPassword.length < 8) { setPwError(t("app_shell.password_min_error")); return; }
    setPwBusy(true);
    try {
      await changePassword(newPassword);
      setPwSuccess(t("app_shell.password_changed"));
      setNewPassword("");
    } catch (err) {
      setPwError(err.message);
    } finally {
      setPwBusy(false);
    }
  }

  // Build nav groups dynamically with permission checks
  const groups = [
    {
      id: "study",
      labelKey: "nav_group.study",
      icon: Zap,
      items: [
        { id: "dashboard", labelKey: "nav.dashboard", icon: CalendarDays, path: "/app" },
        { id: "forge", labelKey: "nav.forge", icon: Hammer, path: "/forge" },
        { id: "timetable", labelKey: "nav.timetable", icon: CalendarDays, path: "/timetable" },
        ...(canAccessPodcasts ? [{ id: "podcasts", labelKey: "nav.podcasts", icon: Mic, path: "/podcasts" }] : []),
      ],
    },
    {
      id: "explore",
      labelKey: "nav_group.explore",
      icon: Compass,
      items: [
        { id: "projectPath", labelKey: "nav.projectPath", icon: BookOpen, path: "/project-path" },
        { id: "bharatLearn", labelKey: "nav.bharatLearn", icon: GraduationCap, path: "/bharat-learn" },
        { id: "scholarFind", labelKey: "nav.scholarFind", icon: MapPin, path: "/scholar-find" },
        { id: "freeMock", labelKey: "nav.freeMock", icon: Target, path: "/free-mock" },
      ],
    },
    ...(showAdmin ? [{
      id: "admin",
      labelKey: "nav_group.admin",
      icon: ShieldCheck,
      items: [{ id: "admin", labelKey: "nav.admin", icon: ShieldCheck, path: "/admin" }],
    }] : []),
    {
      id: "account",
      labelKey: "nav_group.account",
      icon: User,
      items: [
        { id: "leaderboard", labelKey: "nav.leaderboard", icon: Trophy, path: "/leaderboard" },
        { id: "profile", labelKey: "nav.profile", icon: User, path: "/profile" },
      ],
    },
  ];

  const currentPath = typeof window !== "undefined" ? window.location.pathname : "";

  const isItemActive = (path) => currentPath === path || (path !== "/" && currentPath.startsWith(path + "/"));

  const NavGroupDesktop = ({ group }) => {
    const isExpanded = expandedGroup === group.id;
    const hasManyItems = group.items.length > 3;
    const groupIsActive = group.items.some((item) => isItemActive(item.path));
    return (
      <section key={group.id} className="mb-4">
        <button
          type="button"
          onClick={() => {
            if (hasManyItems) setExpandedGroup(isExpanded ? null : group.id);
          }}
          className={`flex w-full items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors hover:bg-background hover:text-primary ${groupIsActive ? "text-primary bg-primary/10" : "text-text-secondary"}`}
          aria-expanded={isExpanded}
          aria-controls={`nav-group-${group.id}`}
          aria-current={groupIsActive ? "true" : undefined}
        >
          <group.icon size={14} />
          <span>{t(group.labelKey)}</span>
          {hasManyItems && (
            <ChevronDown size={14} className={`ml-auto transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`} />
          )}
        </button>
        {isExpanded && hasManyItems && (
          <div className="ml-8 space-y-1">
            {group.items.map((item) => (
              <NavLink
                key={item.id}
                to={item.path}
                onClick={() => setDesktopSidebarOpen(false)}
                className={({ isActive }) => `flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-colors ${isActive ? "bg-primary text-white" : "text-text-secondary hover:text-primary hover:bg-background/50"}`}
              >
                <item.icon size={14} />
                <span>{t(item.labelKey)}</span>
              </NavLink>
            ))}
          </div>
        )}
        {!hasManyItems && (
          <div className="ml-8 space-y-1">
            {group.items.map((item) => (
              <NavLink
                key={item.id}
                to={item.path}
                onClick={() => setDesktopSidebarOpen(false)}
                className={({ isActive }) => `flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-colors ${isActive ? "bg-primary text-white" : "text-text-secondary hover:text-primary hover:bg-background/50"}`}
              >
                <item.icon size={14} />
                <span>{t(item.labelKey)}</span>
              </NavLink>
            ))}
          </div>
        )}
      </section>
    );
  };

  const NavItemMobile = ({ item }) => (
    <NavLink
      key={item.id}
      to={item.path}
      onClick={() => setMobileOpen(false)}
      className={({ isActive }) => `flex items-center gap-2 min-h-[44px] px-4 py-3 rounded-xl text-sm font-bold transition-colors ${isActive ? "bg-primary text-white" : "bg-background text-text-secondary"}`}
    >
      <item.icon size={16} />
      <span>{t(item.labelKey)}</span>
    </NavLink>
  );

  return (
    <main className="min-h-screen bg-background text-text-primary">
      <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            {/* Desktop sidebar toggle — hamburger beside the brand */}
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen((v) => !v)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-border bg-surface text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 hidden lg:flex"
              aria-label="Toggle navigation sidebar"
              aria-expanded={desktopSidebarOpen}
              title={desktopSidebarOpen ? t("common.close_sidebar") : t("common.open_sidebar")}
            >
              {desktopSidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            {/* Mobile drawer toggle — hamburger beside the brand */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-border bg-surface text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 lg:hidden"
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              title={mobileOpen ? t("common.close_sidebar") : t("common.open_sidebar")}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <NavLink to="/app" className="group flex shrink-0 items-center gap-3">
              <div className="h-9 w-9 overflow-hidden rounded-xl bg-secondary">
                <Logo variant="icon" className="h-full w-full" />
              </div>
              <div className="hidden flex-col sm:flex">
                <p className="text-sm font-extrabold leading-none tracking-tight text-text-primary">{t("app.name")}</p>
                <p className="mt-1 text-xs font-medium text-text-secondary">{profile?.name || t("app_shell.local_learner")}</p>
              </div>
            </NavLink>
          </div>

          {/* Header account actions (desktop) */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Account">
            {isFirebaseConfigured ? (
              <>
                <button
                  type="button"
                  onClick={() => { setShowChangePw(true); setPwError(""); setPwSuccess(""); setNewPassword(""); }}
                  className="btn-ghost ml-1 !px-3"
                  aria-label={t("profile.change_password")}
                  title={t("profile.change_password")}
                >
                  <KeyRound size={16} />
                </button>
                <button type="button" onClick={logout} className="btn-ghost !px-3" aria-label={t("nav.logout")} title={t("nav.logout")}>
                  <LogOut size={16} />
                </button>
              </>
            ) : null}
          </nav>
        </div>
      </header>

      {/* Desktop persistent sidebar */ }
      {desktopSidebarOpen && (
        <aside className="fixed left-0 top-16 bottom-0 z-10 w-64 bg-surface border-r border-border shadow-lg overflow-y-auto lg:block hidden" aria-label="Main navigation">
          <div className="flex flex-col h-full">
            <div className="p-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Logo variant="icon" className="h-8 w-8" />
                <span className="font-bold text-text-primary text-sm leading-none">{t("app.name")}</span>
              </div>
              <p className="mt-1.5 text-xs text-text-muted">{profile?.name || t("app_shell.local_learner")}</p>
            </div>
            <nav className="flex-1 px-3 py-3 space-y-1" aria-label="Main navigation">
              {groups.map((group) => (
                <NavGroupDesktop key={group.id} group={group} />
              ))}
            </nav>
            <div className="p-3 border-t border-border">
              {isFirebaseConfigured ? (
                <div className="flex gap-2">
                  <button type="button" onClick={() => { setShowChangePw(true); setPwError(""); setPwSuccess(""); setNewPassword(""); }} className="flex-1 rounded-xl border border-border bg-background py-2.5 text-sm font-bold flex items-center justify-center gap-2"><KeyRound size={14} />{t("profile.change_password")}</button>
                  <button type="button" onClick={logout} className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-black text-white flex items-center justify-center gap-2"><LogOut size={14} />{t("nav.logout")}</button>
                </div>
              ) : null}
            </div>
          </div>
        </aside>
      )}

      {/* Mobile drawer overlay */ }
      {mobileOpen ? (
        <>
          <div className="fixed inset-0 z-[39] bg-black/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} aria-hidden="true" />
          <nav id="mobile-nav" className="fixed inset-y-0 right-0 z-40 flex flex-col w-full max-w-md bg-surface border-l border-border shadow-2xl" role="navigation" aria-label="Mobile navigation">
            <div className="flex flex-col gap-2 px-4 py-4">
              {groups.flatMap((group) => group.items).map((item) => (
                <NavItemMobile key={item.id} item={item} />
              ))}
              {showAdmin && (
                <NavLink key="admin" to="/admin" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 min-h-[44px] px-4 py-3 rounded-xl text-sm font-bold bg-background text-text-secondary">
                  <ShieldCheck size={16} />
                  <span>{t("nav.admin")}</span>
                </NavLink>
              )}
              {isFirebaseConfigured ? (
                <div className="flex gap-2 pt-2 border-t border-border mt-2">
                  <button type="button" onClick={() => { setMobileOpen(false); setShowChangePw(true); }} className="flex-1 rounded-xl border border-border bg-background py-3 min-h-[44px] text-sm font-bold flex items-center justify-center gap-2"><KeyRound size={16} />{t("profile.change_password")}</button>
                  <button type="button" onClick={() => { setMobileOpen(false); logout(); }} className="flex-1 rounded-xl bg-primary py-3 min-h-[44px] text-sm font-black text-white flex items-center justify-center gap-2"><LogOut size={16} />{t("nav.logout")}</button>
                </div>
              ) : null}
            </div>
          </nav>
        </>
      ) : null}

      <section className={`page-shell ${desktopSidebarOpen ? "lg:pl-64" : ""}`}>{children}</section>
      <AiSidebar />

      {showChangePw ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 px-4" onClick={() => setShowChangePw(false)}>
          <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-8 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-black tracking-tight text-text-primary">{t("profile.change_password")}</h2>
              <button
                type="button"
                onClick={() => setShowChangePw(false)}
                className="rounded-xl border border-border bg-surface p-2 text-text-secondary transition-colors hover:bg-primary hover:text-white"
                aria-label={t("common.close")}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="grid gap-4">
              <label className="grid gap-2 text-sm font-bold text-text-primary">
                {t("profile.new_password")}
                <PasswordInput
                  id="change-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  showValidation={true}
                />
              </label>
              {pwSuccess ? (
                <p className="rounded-xl p-3 text-sm font-bold text-success" style={{ backgroundColor: "rgba(16, 185, 129, 0.2)" }}>{pwSuccess}</p>
              ) : null}
              {pwError ? (
                <p className="rounded-xl p-3 text-sm font-bold text-error" style={{ backgroundColor: "rgba(239, 68, 68, 0.2)" }}>{pwError}</p>
              ) : null}
              <button
                type="submit"
                disabled={pwBusy || newPassword.length < 8}
                className="rounded-xl bg-primary px-4 py-3 font-black text-white transition-all hover:bg-primary-active active:scale-95 disabled:opacity-50"
              >
                {pwBusy ? t("common.saving") : t("profile.change_password")}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </main>
  );
}
