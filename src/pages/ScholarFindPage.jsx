import {
  MapPin, Search, Filter, BookOpen, GraduationCap, Download, Star, Clock,
  ArrowRight, X, ChevronDown,
} from "lucide-react";
import { Navigate, useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext.jsx";
import { apiFetch } from "../utils/apiFetch.js";
import { EmptyState } from "../components/EmptyState.jsx";

const LEVELS = [
  { value: "high-school", label: "High School (9-12)" },
  { value: "undergraduate", label: "Undergraduate" },
  { value: "postgraduate", label: "Postgraduate" },
  { value: "phd", label: "PhD / Research" },
];

const FIELDS = [
  "STEM", "Humanities", "Arts", "Commerce", "Medicine", "Law",
  "Agriculture", "Education", "Technology", "Social Science",
];

export function ScholarFindPage() {
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  const uid = user?.uid;

  const [search, setSearch] = useState("");
  const [level, setLevel] = useState(profile?.grade ? "high-school" : "");
  const [field, setField] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [scholarships, setScholarships] = useState([]);
  const [saved, setSaved] = useState(new Set());
  const [myApplications, setMyApplications] = useState([]);

  useEffect(() => {
    if (!uid) return;
    loadScholarships();
  }, [uid, search, level, field]);

  async function loadScholarships() {
    try {
      const res = await apiFetch("/api/ai?action=scholar-find-list", {
        method: "POST",
        body: JSON.stringify({ userId: uid, search, level, field }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setScholarships(data.scholarships || []);
    } catch {
      // Graceful fallback
    }
  }

  async function toggleSave(id) {
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    try {
      await apiFetch("/api/ai?action=scholar-find-save", {
        method: "POST",
        body: JSON.stringify({ userId: uid, scholarshipId: id, save: !saved.has(id) }),
      }).catch(() => {});
    } catch {
      // Best-effort
    }
  }

  async function apply(id) {
    setBusy(true);
    try {
      const res = await apiFetch("/api/ai?action=scholar-find-apply", {
        method: "POST",
        body: JSON.stringify({ userId: uid, scholarshipId: id }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Application failed.");
      }
      setMyApplications((prev) => [...prev, id]);
      setNotice("Application submitted successfully.");
    } catch (err) {
      setError(err.message || "Could not apply. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const [notice, setNotice] = useState("");
  const isBeta = true;

  const filtered = scholarships.filter((s) => {
    if (search && !s.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (level && s.level !== level) return false;
    if (field && s.field !== field) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="flex flex-col items-center gap-4">
            <div className="relative grid place-items-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/30">
              <MapPin size={28} className="text-white" />
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-500/10 border border-blue-500/20 px-3 py-1 text-xs font-bold text-blue-300">
              {isBeta ? "BETA" : "Live"}
            </span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight mb-3 text-transparent bg-clip-text bg-gradient-to-r from-slate-100 via-slate-200 to-slate-300 drop-shadow-lg">
            {t("scholarFind.hero_title", "ScholarFind")}
          </h1>
          <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto leading-relaxed">
            {t("scholarFind.hero_subtitle", "Find scholarships and funding for your education.")}
          </p>
          <p className="mt-4 text-sm text-slate-400 max-w-2xl mx-auto italic">
            Search scholarships by education level, field of study, or keywords.
          </p>
        </div>

        {/* Filters */}
        <section className="rounded-3xl border border-border bg-surface p-6 sm:p-8 shadow-sm mb-8">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Search size={18} className="text-primary" />
              <span className="font-bold text-text-primary">Find Scholarships</span>
            </div>
            {isBeta && (
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 border border-blue-500/20 text-blue-300">
                Beta Feature
              </span>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-3 text-text-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search scholarships…"
                className="w-full rounded-xl border border-border bg-surface pl-10 pr-4 py-3 text-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary/50"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-2">
                Education Level
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary/50"
              >
                <option value="">Any level</option>
                {LEVELS.map((l) => (
                  <option key={l.value} value={l.value}>{l.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-2">
                Field of Study
              </label>
              <select
                value={field}
                onChange={(e) => setField(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary/50"
              >
                <option value="">Any field</option>
                {FIELDS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={loadScholarships}
                disabled={busy}
                className="rounded-xl bg-surface p-3 text-sm font-bold border border-border hover:bg-background hover:border-primary transition-colors"
              >
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
          {error && <p className="mt-3 text-xs font-bold text-error">{error}</p>}
        </section>

        {/* Results */}
        <section className="rounded-3xl border border-border bg-surface p-6 sm:p-8 shadow-sm">
          <div className="mb-6 flex items-center justify-between">
            <span className="font-bold text-text-primary">
              {filtered.length} scholarship{(filtered.length !== 1 ? "s" : "")} found
            </span>
          </div>
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <BookOpen size={48} className="mx-auto text-slate-400 mb-6" />
              <h3 className="text-xl font-bold text-text-primary">No scholarships match</h3>
              <p className="mt-2 text-sm text-text-secondary max-w-xs">
                Try adjusting your search, level, or field filters.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((s) => (
                <div key={s.id} className="rounded-2xl border border-border bg-surface p-5 hover:border-blue-500/30 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-bold text-text-primary">{s.title}</h4>
                        {saved.has(s.id) ? (
                          <Star size={16} className="text-warning fill-warning" />
                        ) : (
                          <Star size={16} className="text-text-muted hover:text-warning" />
                        )}
                      </div>
                      <p className="text-xs text-text-secondary mb-3">
                        {s.level} · {s.field} · {s.amount || "Amount varies"}
                      </p>
                      <p className="text-sm text-text-secondary line-clamp-2">{s.description}</p>
                      <div className="mt-4 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => toggleSave(s.id)}
                          className={`flex-1 rounded-xl py-2.5 text-sm font-bold transition-colors ${
                            saved.has(s.id)
                              ? "bg-success/10 border border-success/20 text-success"
                              : "bg-surface border border-border text-text-secondary hover:bg-background hover:border-primary"
                          }`}
                        >
                          {saved.has(s.id) ? "Saved" : "Save"}
                        </button>
                        <button
                          type="button"
                          onClick={() => apply(s.id)}
                          disabled={busy}
                          className="flex-1 rounded-xl py-2.5 text-sm font-bold border border-primary text-primary hover:bg-primary hover:text-white transition-colors"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block text-xs font-bold text-text-secondary">Deadline</span>
                      <span className="block text-sm font-bold text-text-primary">
                        {s.deadline || "Ongoing"}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
