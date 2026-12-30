import {
  ShieldCheck, Clock, Users, Search, Edit3, Trash2, RefreshCw, Mail, AlertCircle,
  CheckCircle, ChevronDown, Calendar, ShieldAlert
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext.jsx";
import { updateAnnualVerificationSettings, getAnnualVerificationUsers, resetAnnualVerification } from "../../services/annualVerificationService.js";
import { StatCard } from "../StatCard.jsx";

const YEAR_OPTIONS = [2024, 2025, 2026, 2027, 2028];

export function AnnualVerificationAdmin({ t }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState({
    enabled: false,
    verificationYear: new Date().getFullYear(),
    startDate: "",
    endDate: "",
    updatedAt: "",
    updatedBy: ""
  });
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [view, setView] = useState("settings"); // settings | statistics | management
  const [searchTerm, setSearchTerm] = useState("");
  const [editingYear, setEditingYear] = useState(settings.verificationYear || new Date().getFullYear());
  const [editingStart, setEditingStart] = useState(settings.startDate || "");
  const [editingEnd, setEditingEnd] = useState(settings.endDate || "");

  // Load settings and users
  useEffect(() => {
    loadSettings();
    loadUsers();
  }, []);

  async function loadSettings() {
    try {
      const data = await updateAnnualVerificationSettings({}); // GET not supported, use check endpoint instead
      // We'll get settings from the check endpoint instead
    } catch {}
    
    // Fetch settings via check endpoint
    try {
      const res = await fetch("/api/annual-verification-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user?.uid })
      });
      if (res.ok) {
        const data = await res.json();
        setSettings(data.settings || {});
        setEditingYear(data.settings?.verificationYear || new Date().getFullYear());
        setEditingStart(data.settings?.startDate || "");
        setEditingEnd(data.settings?.endDate || "");
      }
    } catch (err) {
      console.error("Failed to load settings:", err);
    } finally {
      setLoading(false);
    }
  }

  async function loadUsers() {
    try {
      const res = await fetch("/api/annual-verification-users", {
        method: "GET",
        headers: { "Content-Type": "application/json" }
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      }
    } catch (err) {
      console.error("Failed to load users:", err);
    }
  }

  async function saveSettings() {
    try {
      const res = await fetch("/api/annual-verification-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: settings.enabled,
          verificationYear: editingYear,
          startDate: editingStart,
          endDate: editingEnd
        })
      });
      if (res.ok) {
        setSuccess("Settings saved successfully.");
        setError("");
        setSettings(prev => ({ ...prev, enabled: settings.enabled, verificationYear: editingYear, startDate: editingStart, endDate: editingEnd }));
        setTimeout(() => setSuccess(""), 3000);
      } else {
        const err = await res.json().catch(() => ({}));
        setError(err.error || "Failed to save settings.");
      }
    } catch (err) {
      setError(err.message || "Failed to save settings.");
    }
  }

  async function resetUser(userId, type) {
    if (!confirm(t("admin.confirm_reset"))) return;
    try {
      const res = await fetch("/api/annual-verification-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, resetType: type })
      });
      if (res.ok) {
        setSuccess(type === "attempts" ? t("admin.confirm_reset_attempts") : t("admin.confirm_reset_status"));
        setTimeout(() => setSuccess(""), 3000);
        loadUsers();
      } else {
        const err = await res.json().catch(() => ({}));
        setError(err.error || "Reset failed.");
      }
    } catch (err) {
      setError(err.message || "Reset failed.");
    }
  }

  const filteredUsers = users.filter(u => 
    !searchTerm || 
    u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = useMemo(() => {
    const total = users.length;
    const verified = users.filter(u => u.annualVerified).length;
    const pending = total - verified;
    const supportRequired = users.filter(u => u.supportRequired).length;
    const completion = total > 0 ? Math.round((verified / total) * 100) : 0;
    return { total, verified, pending, supportRequired, completion };
  }, [users]);

  return (
    <section className="grid min-w-0 grid-cols-1 gap-6 [&>*]:min-w-0">
      {/* Header */}
      <section className="card overflow-hidden">
        <div className="p-6" style={{ background: "var(--color-secondary)" }}>
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/12 text-white"><ShieldAlert size={20} /></span>
            <div>
              <p className="eyebrow !text-white/60">{t("admin.annual_verification")}</p>
              <h1 className="text-white">{t("admin.annual_verification_desc")}</h1>
            </div>
          </div>
          <p className="mt-3 max-w-2xl text-sm text-white/75">
            Manage annual security verification requirements for all users. Configure settings, view statistics, and manage individual user status.
          </p>
        </div>
      </section>

      {/* Settings Tab */}
      <section className="card card-pad">
        <div className="section-head">
          <div className="flex items-center gap-3">
            <span className="icon-tile" style={{ width: "2.25rem", height: "2.25rem" }}><ShieldCheck size={17} /></span>
            <div>
              <p className="eyebrow">{t("admin.settings")}</p>
              <h2 className="mt-0.5 text-text-primary">Annual Verification Settings</h2>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-6">
          {/* Toggle */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(e) => setSettings(prev => ({ ...prev, enabled: e.target.checked }))}
              className="rounded border-border bg-surface text-primary focus:ring-primary"
            />
            <span className="text-sm font-bold text-text-primary">{settings.enabled ? t("admin.disable_annual") : t("admin.enable_annual")}</span>
          </div>

          {/* Year */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-widest text-text-secondary mb-2">{t("admin.verification_year")}</label>
            <select
              value={editingYear}
              onChange={(e) => setEditingYear(Number(e.target.value))}
              className="field w-full"
            >
              {YEAR_OPTIONS.map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-widest text-text-secondary mb-2">{t("admin.start_date")}</label>
            <input
              type="date"
              value={editingStart}
              onChange={(e) => setEditingStart(e.target.value)}
              className="field w-full"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-widest text-text-secondary mb-2">{t("admin.end_date")}</label>
            <input
              type="date"
              value={editingEnd}
              onChange={(e) => setEditingEnd(e.target.value)}
              className="field w-full"
            />
          </div>

          {/* Save */}
          <div className="flex items-end">
            <button
              type="button"
              disabled={loading || busy}
              onClick={saveSettings}
              className="btn-primary disabled:opacity-50 disabled:pointer-events-none"
            >
              {busy ? "Saving..." : t("admin.save_config")}
            </button>
          </div>
        </div>

        {success && (
          <p className="mt-4 rounded-xl border border-success/20 bg-success/10 p-3 text-sm font-bold text-success">{success}</p>
        )}
        {error && (
          <p className="mt-4 rounded-xl border border-error/20 bg-error/10 p-3 text-sm font-bold text-error">{error}</p>
        )}
      </section>

      {/* Statistics */}
      <section className="card card-pad">
        <div className="section-head">
          <div className="flex items-center gap-3">
            <span className="icon-tile" style={{ width: "2.25rem", height: "2.25rem" }}><Clock size={17} /></span>
            <div>
              <p className="eyebrow">{t("admin.statistics")}</p>
              <h2 className="mt-0.5 text-text-primary">Verification Statistics</h2>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-6">
          <StatCard
            label={t("admin.total_users")}
            value={stats.total}
            helper={t("admin.search_results")}
            tone="bg-surface"
            icon={<Users size={16} />}
          />
          <StatCard
            label={t("admin.verified_users")}
            value={stats.verified}
            helper={t("admin.completion_percent")}
            tone="bg-success/10"
            icon={<CheckCircle size={16} />}
          />
          <StatCard
            label={t("admin.pending_users")}
            value={stats.pending}
            tone="bg-warning/10"
            icon={<Clock size={16} />}
          />
          <StatCard
            label={t("admin.support_required")}
            value={stats.supportRequired}
            tone="bg-error/10"
            icon={<ShieldAlert size={16} />}
          />
          <StatCard
            label={t("admin.completion_percent")}
            value={`${stats.completion}%`}
            helper={`${stats.verified} / ${stats.total} verified`}
            tone="bg-info/10"
            icon={<ShieldCheck size={16} />}
          />
        </div>
      </section>

      {/* User Management */}
      <section className="card card-pad">
        <div className="section-head">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="icon-tile" style={{ width: "2.25rem", height: "2.25rem" }}><Users size={17} /></span>
              <div>
                <p className="eyebrow">{t("admin.user_management")}</p>
                <h2 className="mt-0.5 text-text-primary">Manage Verification Status</h2>
              </div>
            </div>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-3 text-text-muted" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t("admin.search_users")}
                aria-label={t("admin.search_users")}
                className="field w-full pl-9"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 max-h-96 overflow-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-[11px] font-bold uppercase tracking-widest text-text-secondary border-b border-border/50">
                <th className="px-3 py-3">User</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3 text-center">Attempts</th>
                <th className="px-3 py-3 text-center">Status</th>
                <th className="px-3 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length ? (
                filteredUsers.map((u) => (
                  <tr key={u.id} className="border-b border-border/50 hover:bg-background/50 transition-colors">
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-surface flex items-center justify-center text-xs font-bold">
                          {u.name?.charAt(0) || "U"}
                        </span>
                        <div>
                          <p className="font-bold text-text-primary">{u.name}</p>
                          <p className="text-[11px] text-text-secondary">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      {u.annualVerified ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold bg-success/10 text-success border border-success/20">
                          <CheckCircle size={12} /> Verified
                        </span>
                      ) : u.blocked ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold bg-error/10 text-error border border-error/20">
                          <AlertCircle size={12} /> Blocked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold bg-warning/10 text-warning border border-warning/20">
                          <Clock size={12} /> Pending
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className="font-bold text-text-primary">{u.failedAttempts || 0}</span>
                    </td>
                    <td className="px-3 py-3 text-center">
                      {u.supportRequired ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold bg-error/10 text-error border border-error/20">
                          <Mail size={12} /> Support
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold bg-surface/50 text-text-muted">
                          <Clock size={12} /> Pending
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => resetUser(u.id, "attempts")}
                          disabled={busy}
                          className="px-2 py-1 rounded text-[11px] font-bold border border-success/20 text-success hover:bg-success/10 transition-colors"
                          title={t("admin.reset_attempts")}
                        >
                          <RefreshCw size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => resetUser(u.id, "status")}
                          disabled={busy}
                          className="px-2 py-1 rounded text-[11px] font-bold border border-error/20 text-error hover:bg-error/10 transition-colors"
                          title={t("admin.reset_status")}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="px-3 py-6 text-center text-text-secondary">
                    <p className="text-sm">{u.length === 0 ? t("admin.no_users") : "No users found matching your search."}</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {error && (
        <p className="mt-4 rounded-xl border border-error/20 bg-error/10 p-3 text-sm font-bold text-error">{error}</p>
      )}
    </section>
  );
}
