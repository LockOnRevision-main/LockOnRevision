import {
  Globe, Language, BookOpen, GraduationCap, MapPin, Clock, Star, CheckCircle,
  ArrowRight, X,
} from "lucide-react";
import { Navigate, useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext.jsx";
import { apiFetch } from "../utils/apiFetch.js";
import { EmptyState } from "../components/EmptyState.jsx";

const REGIONS = [
  { value: "cbse", label: "CBSE", description: "Central Board of Secondary Education" },
  { value: "icse", label: "ICSE", description: "Indian Certificate of Secondary Education" },
  { value: "state", label: "State Board", description: "State-specific curriculum" },
];

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
  { value: "ta", label: "Tamil" },
  { value: "te", label: "Telugu" },
  { value: "kn", label: "Kannada" },
  { value: "ml", label: "Malayalam" },
];

const SUBJECTS = [
  "Mathematics", "Science", "Social Studies", "English", "Hindi",
  "Physics", "Chemistry", "Biology", "History", "Geography",
];

export function BharatLearnPage() {
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  const uid = user?.uid;

  const [region, setRegion] = useState(profile?.curriculum || "cbse");
  const [language, setLanguage] = useState(profile?.preferredLanguage || "en");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [grade, setGrade] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resources, setResources] = useState([]);
  const [myProgress, setMyProgress] = useState({});

  useEffect(() => {
    if (!uid) return;
    loadResources();
  }, [uid, region, language]);

  async function loadResources() {
    try {
      const res = await apiFetch("/api/ai?action=bharat-learn-resources", {
        method: "POST",
        body: JSON.stringify({ userId: uid, region, language, subject }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setResources(data.resources || []);
    } catch {
      // Graceful fallback — feature may not be enabled yet
    }
  }

  async function startLearning() {
    if (!subject || !topic) {
      setError("Please select a subject and topic.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await apiFetch("/api/ai?action=generate-bharat-lesson", {
        method: "POST",
        body: JSON.stringify({
          userId: uid,
          region,
          language,
          subject,
          topic,
          grade,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to generate lesson.");
      }
      const data = await res.json();
      setNotice(`Lesson "${data.title || topic}" ready to study.`);
      setBusy(false);
    } catch (err) {
      setError(err.message || "Could not start learning. Try again.");
      setBusy(false);
    }
  }

  const isBeta = true;

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="flex flex-col items-center gap-4">
            <div className="relative grid place-items-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500 to-blue-600 shadow-lg shadow-emerald-500/30">
              <Globe size={28} className="text-white" />
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
              {isBeta ? "BETA" : "Live"}
            </span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight mb-3 text-transparent bg-clip-text bg-gradient-to-r from-slate-100 via-slate-200 to-slate-300 drop-shadow-lg">
            {t("bharatLearn.hero_title", "BharatLearn")}
          </h1>
          <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto leading-relaxed">
            {t("bharatLearn.hero_subtitle", "Learn in your language, your board, your way.")}
          </p>
          <p className="mt-4 text-sm text-slate-400 max-w-2xl mx-auto italic">
            Regional curriculum support for CBSE, ICSE, and State Boards in your preferred language.
          </p>
        </div>

        {/* Setup Panel */}
        <section className="rounded-3xl border border-border bg-surface p-6 sm:p-8 shadow-sm mb-8">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="grid place-items-center w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500">
                <Globe size={18} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-text-primary">Set Up Your Learning</h2>
                <p className="text-xs text-text-muted mt-0.5">Choose your board, language, and subject.</p>
              </div>
            </div>
            {isBeta && (
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
                Beta Feature
              </span>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-2">
                Board / Curriculum
              </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary/50"
              >
                {REGIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label} — {r.description}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-2">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary/50"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.value} value={l.value}>{l.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-2">
                Grade / Year
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary/50"
              >
                <option value="">Select grade</option>
                {[6, 7, 8, 9, 10, 11, 12].map((g) => (
                  <option key={g} value={String(g)}>
                    {g}th {g >= 11 ? "+2 / Senior" : ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-2">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary/50"
              >
                <option value="">Select subject</option>
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5">
            <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-2">
              Topic / Chapter
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Algebra, Cell Theory, Freedom Struggle"
              className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary/50"
            />
          </div>

          <div className="mt-8 flex items-center gap-3">
            <button
              type="button"
              onClick={startLearning}
              disabled={busy || !subject || !topic}
              className={`flex-1 py-4 rounded-2xl text-xl font-black tracking-tight transition-all disabled:opacity-50 disabled:pointer-events-none ${
                busy
                  ? "bg-emerald-500/30 text-slate-400"
                  : "bg-gradient-to-tr from-emerald-500 to-blue-600 text-white shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50"
              }`}
            >
              {busy ? "Preparing Lesson…" : "Start Learning"}
              <ArrowRight size={18} />
            </button>
            {notice && (
              <span className="px-3 py-1 rounded bg-success/10 border border-success/20 text-xs font-bold text-success">
                {notice}
              </span>
            )}
          </div>
          {error && (
            <p className="mt-3 text-xs font-bold text-error">{error}</p>
          )}
        </section>

        {/* Resources / Progress */}
        <section className="rounded-3xl border border-border bg-surface p-6 sm:p-8 shadow-sm">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen size={18} className="text-emerald-500" />
              <span className="font-bold text-text-primary">Your Resources</span>
            </div>
          </div>
          {resources.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Globe size={48} className="mx-auto text-slate-400 mb-6" />
              <h3 className="text-xl font-bold text-text-primary">No resources yet</h3>
              <p className="mt-2 text-sm text-text-secondary max-w-xs">
                Set your board, language, and subject above, then click Start Learning to generate your first lesson.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {resources.map((r) => (
                <div key={r.id} className="rounded-2xl border border-border bg-surface p-5 hover:border-emerald-500/30 transition-colors">
                  <h4 className="font-bold text-text-primary">{r.title}</h4>
                  <p className="text-xs text-text-secondary mt-1">{r.subject} · {r.language}</p>
                  <button
                    type="button"
                    className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-white text-sm font-bold hover:bg-emerald-600 transition-colors"
                  >
                    Open <ArrowRight size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
