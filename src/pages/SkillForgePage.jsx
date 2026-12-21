import {
  Mic, Play, Pause, RotateCcw, RotateCw, Download, Trash2,
  Save, Clock, GraduationCap, FileText, MicOff, Volume2, VolumeX,
  Sparkles, Headphones, BookOpen, Zap, ArrowRight, ChevronRight,
  Code2, Layout, Terminal,
} from "lucide-react";
import { Navigate, useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext.jsx";
import { apiFetch } from "../utils/apiFetch.js";
import { EmptyState } from "../components/EmptyState.jsx";

export function SkillForgePage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const uid = user?.uid;

  const [tab, setTab] = useState("create");
  const [skill, setSkill] = useState("html");
  const [lessons, setLessons] = useState([]);
  const [currentLesson, setCurrentLesson] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const SKILLS = [
    { id: "html", title: "HTML", icon: "html", description: "Learn HTML fundamentals" },
    { id: "css", title: "CSS", icon: "css", description: "Style your web pages" },
    { id: "javascript", title: "JavaScript", icon: "javascript", description: "Add interactivity to web pages" },
    { id: "python", title: "Python", icon: "python", description: "Learn programming fundamentals" },
  ];

  useEffect(() => {
    if (!uid) return;
    loadLessons();
  }, [uid]);

  async function loadPodcasts() {
    try {
      const res = await apiFetch("/api/list-podcasts", {
        method: "POST",
        body: JSON.stringify({ userId: uid, page: 1, pageSize: 50 }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setLessons(data.podcasts || []);
    } catch { /* silent */ }
  }

  async function handleGenerate() {
    setError("");
    setNotice("");
    setBusy(true);
    setProgress(20);
    setStage("generating_script");

    try {
      const res = await apiFetch("/api/generate-podcast-script", {
        method: "POST",
        body: JSON.stringify({
          sourceText: `Learn ${skill} from basics to advanced. Include topics, exercises, and key concepts.`,
          sourceTitle: `${skill} SkillForge Lesson`,
          subject: skill,
          topic: skill,
          format: "single",
          duration: "5",
          difficulty: "beginner",
          language: "en",
          preferredLanguage: "en",
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || t("podcast.error_generate"));
      }
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || t("podcast.error_generate"));

      setScript({
        id: `skill_${Date.now()}`,
        title: data.title,
        description: data.description,
        subject: data.subject,
        topic: data.topic,
        language: data.language,
        durationEstimate: data.durationEstimate,
        segments: data.segments,
        sourceText: "",
        sourceTitle: finalTitle,
        format,
        duration,
        difficulty,
        createdAt: new Date().toISOString(),
      });
      setProgress(60);
      setStage("generating_audio");

      const audioRes = await apiFetch("/api/generate-podcast-audio", {
        method: "POST",
        body: JSON.stringify({
          podcastId: `temp_${Date.now()}`,
          segments: data.segments,
          format: "single",
        }),
      });
      if (!audioRes.ok) {
        const err = await audioRes.json().catch(() => ({}));
        throw new Error(err.error || t("podcast.error_audio"));
      }
      const audioData = await audioRes.json();
      if (!audioData.ok) throw new Error(audioData.error || t("podcast.error_audio"));

      setAudio({
        id: audioData.audioId,
        podcastId: `temp_${Date.now()}`,
        segments: audioData.segments,
        durationEstimate: audioData.durationEstimate,
        provider: audioData.provider,
      });
      setProgress(100);
      setStage("ready");
      setNotice(t("podcast.generated_success"));
      setTab("my_podcasts");
    } catch (err) {
      setError(err.message || t("podcast.error_generate"));
    } finally {
      setBusy(false);
    }
  }

  const TABS = [
    { id: "create", label: t("podcast.create"), icon: Zap },
    { id: "my_podcasts", label: t("podcast.my_podcasts"), icon: BookOpen },
    { id: "recently_played", label: t("podcast.recently_played"), icon: Clock },
    { id: "saved_podcasts", label: t("podcast.saved_podcasts"), icon: Save },
  ];

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
        <div className="mb-10 text-center">
          <div className="flex flex-col items-center gap-4">
            <div className="relative grid place-items-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-500 to-violet-600 shadow-lg shadow-blue-500/30">
              <Code2 size={28} className="text-white" />
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-midnight-800/60 border border-midnight-700/50 px-3 py-1 text-xs font-bold tracking-wider text-blue-300 backdrop-blur-sm">
              {t("podcast.studio")}
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-600/30 text-blue-100 border border-blue-400/20">
                {t("admin.beta_access")}
              </span>
            </span>
          </div>
          <h1 className="text-5xl sm:text-6xl font-black tracking-tight mb-3 text-transparent bg-clip-text bg-gradient-to-r from-slate-100 via-slate-200 to-slate-300 drop-shadow-lg">
            {t("skillForge.hero_title")}
          </h1>
          <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto leading-relaxed">
            {t("bharatLearn.hero_subtitle")}
          </p>
          <p className="mt-5 text-sm text-slate-400 max-w-2xl mx-auto italic">
            {t("admin.beta_disclaimer", "You&apos;re exploring an experimental LockOn Revision feature. Your feedback helps us improve it before public release.")}
          </p>
        </div>

        <div className="flex items-center gap-1 mb-10">
          {TABS.map((tabItem) => {
            const isActive = tab === tabItem.id;
            const Icon = tabItem.icon;
            return (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => setTab(tabItem.id)}
                className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold transition-all duration-200 ${
                  isActive
                    ? "bg-gradient-to-tr from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-500/25"
                    : "bg-midnight-800/40 border border-midnight-700/50 text-slate-400 hover:bg-midnight-800 hover:text-white hover:border-midnight-600"
                }`}
              >
                <Icon size={16} />
                <span>{tabItem.label}</span>
              </button>
            );
          })}
        </div>

        {tab === "create" && (
          <section className="rounded-3xl border border-midnight-700/50 bg-gradient-to-b from-midnight-800/60 to-midnight-900/40 p-6 sm:p-8 shadow-2xl shadow-blue-500/10">
            <div className="mb-8 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="grid place-items-center w-10 h-10 rounded-xl bg-midnight-700/50 border border-midnight-700/30">
                  <Code2 size={16} className="text-blue-400" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white drop-shadow-sm">{t("podcast.create")}</h2>
                  <p className="text-xs text-slate-400 mt-0.5">{t("podcast.create_desc")}</p>
                </div>
              </div>
              {fileError && (
                <span className="flex items-center gap-2 rounded-full bg-red-500/10 border border-red-500/20 px-3 py-1.5 text-xs font-bold text-red-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                  {fileError}
                </span>
              )}
            </div>

            <div className="grid gap-6 sm:grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="space-y-3">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                    {t("podcast.source_material")}
                  </label>
                  <textarea
                    value={sourceText}
                    onChange={(e) => setSourceText(e.target.value)}
                    placeholder={t("podcast.paste_notes")}
                    rows={8}
                    className="w-full rounded-xl border border-midnight-700 bg-midnight-900/40 p-5 text-sm text-slate-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50 outline-none transition-all"
                  />
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="space-y-5">
                  <div className="grid gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">{t("podcast.subject")}</label>
                      <select
                        value={skill}
                        onChange={(e) => setSkill(e.target.value)}
                        className="w-full rounded-xl border border-midnight-700 bg-midnight-900/40 px-4 py-2.5 text-sm text-slate-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50 outline-none transition-all"
                      >
                        {SKILLS.map((s) => (
                          <option key={s.id} value={s.id}>{s.title}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-10">
              <button
                type="button"
                disabled={busy || !sourceText.trim() || !subject.trim() || !topic.trim()}
                onClick={handleGenerate}
                className={`w-full py-5 rounded-2xl text-xl font-black tracking-tight transition-all disabled:opacity-50 disabled:pointer-events-none ${
                  busy
                    ? "bg-gradient-to-tr from-midnight-700 to-midnight-800 text-slate-400"
                    : "bg-gradient-to-tr from-blue-600 via-blue-700 to-violet-600 text-white shadow-xl shadow-blue-600/30 hover:shadow-blue-600/50 hover:scale-[1.02]"
                  }`}
                >
                  <div className="flex items-center justify-center gap-3">
                    {busy ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <Sparkles size={18} className="text-white" />
                    )}
                    {busy ? t("podcast.generating_script") : t("podcast.generate")}
                  </div>
                </button>
                {stage && <p className="mt-4 text-xs text-slate-300 text-center font-medium">{stage}</p>}
                {progress > 0 && (
                  <div className="mt-4 h-2 rounded-full bg-midnight-700 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-500 to-violet-600 w-full transition-all duration-500" style={{ width: `${progress}%` }} />
                  </div>
                )}
              </div>
            </section>
          )}

          {tab === "my_podcasts" && script && (
            <section className="rounded-3xl border border-midnight-700/50 bg-gradient-to-b from-midnight-800/60 to-midnight-900/40 p-6 sm:p-8 shadow-2xl shadow-blue-500/10 mb-8">
              <div className="mb-8 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid place-items-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-500 to-violet-600 shadow-lg shadow-blue-500/40">
                    <Headphones size={20} className="text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white drop-shadow-sm">{script.title}</h2>
                    <p className="text-sm text-slate-300 mt-0.5">{script.subject} · {script.topic} · {script.durationEstimate} {t("common.minutes")}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("my_podcasts")}
                  className="rounded-full bg-midnight-800/40 border border-midnight-700/50 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-midnight-800 hover:text-white transition-all"
                >
                  <ArrowRight size={14} className="-mr-1" /> {t("podcast.back_to_library")}
                </button>
              </div>

              <div className="rounded-2xl border border-midnight-700/30 bg-gradient-to-b from-midnight-900/80 to-black/60 p-6 sm:p-8 shadow-xl shadow-blue-500/5 mb-8">
                <div className="flex items-center gap-4 mb-4">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="flex-shrink-0 rounded-full bg-gradient-to-tr from-blue-600 to-violet-600 p-4 text-white shadow-lg shadow-blue-600/30 hover:shadow-blue-600/50 transition-all"
                    aria-label={isPlaying ? t("podcast.pause") : t("podcast.play")}
                  >
                    {isPlaying ? <Pause size={22} className="text-white" /> : <Play size={24} className="text-white ml-1" />}
                  </button>
                  <div className="flex-1">
                    <div className="flex justify-between text-xs text-slate-300 mb-1 font-mono">
                      <span>{formatTime(currentTime)}</span>
                      <span>{formatTime(durationTime)}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max={durationTime || 100}
                      value={currentTime}
                      onChange={(e) => {
                        if (audioRef.current) audioRef.current.currentTime = Number(e.target.value);
                      }}
                      className="w-full accent-blue-500 h-1 bg-midnight-700 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>
                  <div className="flex gap-3 text-slate-300">
                    <button type="button" onClick={() => skip(-15)} className="p-2 rounded-xl bg-midnight-800 hover:bg-midnight-700 hover:text-white transition-all" aria-label={t("podcast.skip_backward")}>
                      <RotateCcw size={18} />
                    </button>
                    <button type="button" onClick={() => skip(15)} className="p-2 rounded-xl bg-midnight-800 hover:bg-midnight-700 hover:text-white transition-all" aria-label={t("podcast.skip_forward")}>
                      <RotateCw size={18} />
                    </button>
                  </div>
                </div>
                <audio ref={audioRef} src={audioRef.current ? audioRef.current.src : ""} />
              </div>

              <div className="space-y-3">
                {script.segments.map((seg, i) => (
                  <div key={i} className="rounded-xl border border-midnight-700/30 bg-midnight-900/40 p-5 transition-all hover:border-blue-500/30 hover:bg-midnight-800/30 group">
                    <div className="flex items-center gap-3 mb-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                        seg.speaker === "Host A"
                          ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                          : "bg-violet-500/20 text-violet-300 border border-violet-500/30"
                      }`}>
                        {seg.speaker}
                      </span>
                      <span className="text-[10px] font-bold text-slate-500">#{i + 1}</span>
                    </div>
                    <p className="text-slate-200 leading-relaxed">{seg.text}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {tab === "my_podcasts" && !script && (
            <section className="rounded-3xl border border-midnight-700/50 bg-gradient-to-b from-midnight-800/60 to-midnight-900/40 p-6 sm:p-8 shadow-2xl shadow-blue-500/10 mb-8">
              <div className="mb-8 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid place-items-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-500 to-violet-600 shadow-lg shadow-blue-500/40">
                    <Headphones size={20} className="text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white drop-shadow-sm">{t("podcast.my_podcasts")}</h2>
                    <p className="text-xs text-slate-400 mt-0.5">{t("podcast.my_podcasts_desc")}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("my_podcasts")}
                  className="rounded-full bg-midnight-800/40 border border-midnight-700/50 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-midnight-800 hover:text-white transition-all"
                >
                  <ArrowRight size={14} className="-mr-1" /> {t("podcast.back_to_library")}
                </button>
              </div>
              {podcasts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <MicOff size={48} className="mx-auto text-slate-600 mb-6" />
                  <h3 className="text-xl font-bold text-white">{t("podcast.no_podcasts")}</h3>
                  <p className="mt-2 text-sm text-slate-400 max-w-xs">{t("podcast.no_podcasts_desc")}</p>
                  <button
                    type="button"
                    onClick={() => setTab("create")}
                    className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-tr from-blue-600 to-violet-600 text-white font-bold shadow-lg shadow-blue-500/30 hover:shadow-blue-600/50 transition-all"
                  >
                    <Sparkles size={16} /> {t("podcast.create_first")}
                  </button>
                </div>
              ) : (
                <div className="grid gap-4">
                  {podcasts.map((p) => (
                    <div key={p.id} className="group rounded-2xl border border-midnight-700 bg-midnight-900/40 p-5 flex items-center justify-between transition-all hover:border-blue-500/30 hover:bg-midnight-800/30 hover:shadow-xl hover:shadow-blue-500/10">
                      <div className="flex-1 flex items-center gap-4">
                        <div className="relative grid place-items-center w-14 h-12 rounded-2xl bg-gradient-to-tr from-blue-500/20 to-violet-600/20 border border-blue-500/20">
                          <Play size={14} className="relative z-10 text-blue-400 font-bold" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-white group-hover:text-blue-300 transition-colors">{p.title}</h3>
                          <p className="text-xs text-slate-400 mt-1">{p.subject} · {p.topic} · {p.durationEstimate} {t("common.minutes")}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => playPodcast(p)}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-tr from-blue-600 to-violet-600 text-white font-bold shadow-lg shadow-blue-600/30 hover:shadow-blue-600/50 transition-all"
                      >
                        {t("podcast.play")}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === "recently_played" && (
            <section className="rounded-3xl border border-midnight-700/50 bg-gradient-to-b from-midnight-800/60 to-midnight-900/40 p-6 sm:p-8 shadow-2xl shadow-blue-500/10 mb-8">
              <div className="mb-8 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid place-items-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-500 to-violet-600 shadow-lg shadow-blue-500/40">
                    <Clock size={20} className="text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white drop-shadow-sm">{t("podcast.recently_played")}</h2>
                    <p className="text-xs text-slate-400 mt-0.5">{t("podcast.recently_played_desc")}</p>
                  </div>
                </div>
              </div>
              {recent.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Clock size={48} className="mx-auto text-slate-600 mb-6" />
                  <h3 className="text-xl font-bold text-white">{t("podcast.no_recent")}</h3>
                  <p className="mt-2 text-sm text-slate-400 max-w-xs">{t("podcast.no_recent_desc")}</p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {recent.map((p) => (
                    <div key={p.id} className="group rounded-2xl border border-midnight-700 bg-midnight-900/40 p-5 flex items-center justify-between transition-all hover:border-blue-500/30 hover:bg-midnight-800/30 hover:shadow-xl hover:shadow-blue-500/10">
                      <div className="flex-1 flex items-center gap-4">
                        <div className="relative grid place-items-center w-14 h-12 rounded-xl bg-gradient-to-tr from-blue-500/20 to-violet-600/20 border border-blue-500/20">
                          <Play size={14} className="relative z-10 text-blue-400 font-bold" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-white group-hover:text-blue-300 transition-colors">{p.title}</h3>
                          <p className="text-xs text-slate-400 mt-1">{p.subject} · {p.topic}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => playPodcast(p)}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-tr from-blue-600 to-violet-600 text-white font-bold shadow-lg shadow-blue-600/30 hover:shadow-blue-600/50 transition-all"
                      >
                        {t("podcast.play")}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === "saved_podcasts" && (
            <section className="rounded-3xl border border-midnight-700/50 bg-gradient-to-b from-midnight-800/60 to-midnight-900/40 p-6 sm:p-8 shadow-2xl shadow-blue-500/10 mb-8">
              <div className="mb-8 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid place-items-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-500 to-violet-600 shadow-lg shadow-blue-500/40">
                    <Save size={20} className="text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white drop-shadow-sm">{t("podcast.saved_podcasts")}</h2>
                    <p className="text-xs text-slate-400 mt-0.5">{t("podcast.saved_podcasts_desc")}</p>
                  </div>
                </div>
              </div>
              {saved.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Save size={48} className="mx-auto text-slate-600 mb-6" />
                  <h3 className="text-xl font-bold text-white">{t("podcast.no_saved")}</h3>
                  <p className="mt-2 text-sm text-slate-400 max-w-xs">{t("podcast.no_saved_desc")}</p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {saved.map((p) => (
                    <div key={p.id} className="group rounded-2xl border border-midnight-700 bg-midnight-900/40 p-5 flex items-center justify-between transition-all hover:border-blue-500/30 hover:bg-midnight-800/30 hover:shadow-xl hover:shadow-blue-500/10">
                      <div className="flex-1">
                        <h3 className="font-bold text-white group-hover:text-blue-300 transition-colors">{p.title}</h3>
                        <p className="text-xs text-slate-400 mt-1">{p.subject} · {p.topic}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="px-3 py-2 rounded-xl text-slate-300 hover:text-red-400 transition-all"
                          onClick={() => {}}
                        >
                          <Trash2 size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => playPodcast(p)}
                          className="px-4 py-2 rounded-xl bg-gradient-to-tr from-blue-600 to-violet-600 text-white font-bold shadow-lg shadow-blue-600/30 hover:shadow-blue-600/50 transition-all"
                        >
                          {t("podcast.play")}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

export default SkillForgePage;