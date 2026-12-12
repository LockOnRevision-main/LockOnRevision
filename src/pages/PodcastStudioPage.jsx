import {
  Mic, Play, Pause, RotateCcw, RotateCw, Download, Trash2,
  Save, Clock, GraduationCap, FileText, MicOff, Volume2, VolumeX,
} from "lucide-react";
import { Navigate, useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext.jsx";
import { apiFetch } from "../utils/apiFetch.js";
import { canAccessFeature } from "../lib/featureFlags.js";

const FORMATS = [
  { value: "single", label: "format_single" },
  { value: "two-host", label: "format_two_host" },
];
const DURATIONS = ["3", "5", "10", "15"];
const DIFFICULTIES = ["beginner", "intermediate", "advanced"];
const LANGUAGES = [
  { value: "en", label: "language_en" },
  { value: "hi", label: "language_hi" },
  { value: "kn", label: "language_kn" },
];
const MAX_FILE_SIZE = 20 * 1024 * 1024;

export function PodcastStudioPage() {
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  const uid = user?.uid;

  if (!canAccessFeature(profile, "podcasts")) {
    return <Navigate to="/app" replace />;
  }

  const [tab, setTab] = useState("create");
  const [sourceText, setSourceText] = useState("");
  const [sourceTitle, setSourceTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [format, setFormat] = useState("single");
  const [duration, setDuration] = useState("5");
  const [difficulty, setDifficulty] = useState("beginner");
  const [language, setLanguage] = useState("en");
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");

  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("");
  const [progress, setProgress] = useState(0);

  const [script, setScript] = useState(null);
  const [audio, setAudio] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [podcasts, setPodcasts] = useState([]);
  const [recent, setRecent] = useState([]);
  const [saved, setSaved] = useState([]);

  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [durationTime, setDurationTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [activePodcast, setActivePodcast] = useState(null);

  useEffect(() => {
    if (!uid) return;
    loadPodcasts();
  }, [uid]);

  async function loadPodcasts() {
    try {
      const res = await apiFetch("/api/podcasts", {
        method: "POST",
        body: JSON.stringify({ userId: uid, page: 1, pageSize: 50 }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setPodcasts(data.podcasts || []);
      setRecent((data.recent || []).slice(0, 4));
      setSaved((data.saved || []).slice(0, 4));
    } catch {
      // silent - podcasts list is non-critical
    }
  }

  async function handleFileChange(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFileError("");
    if (f.size > MAX_FILE_SIZE) {
      setFileError(t("podcast.file_too_large"));
      setFile(null);
      return;
    }
    if (!f.name.toLowerCase().endsWith(".pdf")) {
      setFileError(t("podcast.invalid_file"));
      setFile(null);
      return;
    }
    setFile(f);
    setSourceTitle(f.name.replace(/\.pdf$/i, ""));
  }

  async function extractPdfText(f) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        // For text-extractable PDFs, FileReader gives raw bytes; we attempt
        // a best-effort text extraction. Real PDF parsing requires a library.
        const result = reader.result;
        if (typeof result === "string") {
          resolve(result);
        } else {
          resolve(`[PDF: ${f.name}]\nThis PDF was uploaded but text extraction requires server-side processing. Please paste the text content below or regenerate with pasted notes.`);
        }
      };
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsText(f);
    });
  }

  async function handleGenerate() {
    setError("");
    setNotice("");
    if (!sourceText.trim() && !file) {
      setError(t("podcast.min_text"));
      return;
    }

    let finalText = sourceText.trim();
    let finalTitle = sourceTitle.trim() || "Untitled Podcast";

    if (file) {
      try {
        setStage("extracting");
        setProgress(10);
        const extracted = await extractPdfText(file);
        finalText = extracted;
        if (!sourceTitle) finalTitle = file.name.replace(/\.pdf$/i, "");
      } catch {
        setError(t("podcast.error_upload"));
        return;
      }
    }

    if (finalText.length < 50) {
      setError(t("podcast.min_text"));
      return;
    }

    setBusy(true);
    setProgress(20);
    setStage("generating_script");

    try {
      const res = await apiFetch("/api/generate-podcast-script", {
        method: "POST",
        body: JSON.stringify({
          sourceText: finalText,
          sourceTitle: finalTitle,
          subject,
          topic,
          format,
          duration,
          difficulty,
          language,
          preferredLanguage: language,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || t("podcast.error_generate"));
      }
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || t("podcast.error_generate"));

      setScript({
        id: `script_${Date.now()}`,
        title: data.title,
        description: data.description,
        subject: data.subject,
        topic: data.topic,
        language: data.language,
        durationEstimate: data.durationEstimate,
        segments: data.segments,
        sourceText: finalText,
        sourceTitle: finalTitle,
        format,
        duration,
        difficulty,
        createdAt: new Date().toISOString(),
      });
      setProgress(60);
      setStage("generating_audio");

      // Generate audio
      const audioRes = await apiFetch("/api/generate-podcast-audio", {
        method: "POST",
        body: JSON.stringify({
          podcastId: `temp_${Date.now()}`,
          segments: data.segments,
          format,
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
      setNotice("Podcast generated successfully!");
      setTab("my_podcasts");
    } catch (err) {
      setError(err.message || t("podcast.error_generate"));
    } finally {
      setBusy(false);
    }
  }

  // ---- Audio Player ----

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.ontimeupdate = () => setCurrentTime(audioRef.current.currentTime);
    audioRef.current.onended = () => setIsPlaying(false);
    audioRef.current.onloadedmetadata = () => setDurationTime(audioRef.current.duration);
  }, []);

  function togglePlay() {
    if (!audioRef.current) return;
    if (isPlaying) audioRef.current.pause();
    else audioRef.current.play();
    setIsPlaying(!isPlaying);
  }

  function skip(seconds) {
    if (!audioRef.current) return;
    audioRef.current.currentTime = Math.max(0, Math.min(audioRef.current.duration || 0, audioRef.current.currentTime + seconds));
  }

  function formatTime(s) {
    if (!s || isNaN(s)) return "0:00";
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, "0")}`;
  }

  function playPodcast(p) {
    setActivePodcast(p);
    setScript(p.script || null);
    setAudio(p.audio || null);
    setIsPlaying(true);
    if (audioRef.current) {
      audioRef.current.src = p.audioUrl;
      audioRef.current.play();
    }
  }

  // ---- Render ----

  const activeTabLabel = t(`podcast.${tab}`);

  return (
    <div className="min-h-screen bg-midnight-900 text-slate-100">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
        {/* Hero */}
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 rounded-xl bg-midnight-800/50 border border-midnight-700 px-4 py-2 mb-6">
            <Mic size={18} className="text-blue-400" />
            <span className="text-blue-400 font-bold uppercase tracking-wider text-xs">{t("podcast.studio")}</span>
            <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-600/20 text-blue-300">
              {t("admin.beta_access")}
            </span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight mb-3 drop-shadow-md">{t("podcast.hero_title")}</h1>
          <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto">{t("podcast.hero_subtitle")}</p>
          <p className="mt-4 text-sm text-slate-400 max-w-2xl mx-auto">
            {t("admin.beta_disclaimer", "You&apos;re exploring an experimental LockOn Revision feature. Your feedback helps us improve it before public release.")}
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-8">
          {["create", "my_podcasts", "recently_played", "saved_podcasts"].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-6 py-3 rounded-xl text-sm font-bold transition-all ${
                tab === key
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20"
                  : "bg-midnight-800/50 border border-midnight-700 text-slate-300 hover:bg-midnight-800 hover:text-white"
              }`}
            >
              {t(`podcast.${key}`)}
            </button>
          ))}
        </div>

        {/* Create Tab */}
        {tab === "create" && (
          <section className="rounded-2xl border border-midnight-700 bg-midnight-800/50 p-6 sm:p-8 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-white drop-shadow-sm">{t("podcast.create")}</h2>
              {fileError && <span className="text-sm font-bold text-red-400">{fileError}</span>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  {t("podcast.source_material")}
                </label>
                <textarea
                  value={sourceText}
                  onChange={(e) => setSourceText(e.target.value)}
                  placeholder={t("podcast.paste_notes")}
                  rows={8}
                  className="w-full rounded-xl border border-midnight-700 bg-midnight-900/50 p-4 text-sm text-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                />
                <div className="mt-3 flex gap-2">
                  <label className="cursor-pointer flex items-center gap-2 rounded-xl border border-midnight-700 bg-midnight-900/50 px-4 py-3 text-sm text-slate-300 hover:bg-midnight-800 transition-all">
                    <FileText size={16} className="text-blue-400" />
                    <span>{t("podcast.upload_pdf")}</span>
                    <input type="file" accept=".pdf" onChange={handleFileChange} className="hidden" />
                  </label>
                  {file && (
                    <span className="px-3 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs font-bold text-blue-300">
                      {file.name}
                    </span>
                  )}
                </div>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <div className="grid gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">{t("podcast.subject")}</label>
                    <input
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder={t("podcast.subject_placeholder")}
                      className="w-full rounded-xl border border-midnight-700 bg-midnight-900/50 px-3 py-2 text-sm text-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">{t("podcast.topic")}</label>
                    <input
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      placeholder={t("podcast.topic_placeholder")}
                      className="w-full rounded-xl border border-midnight-700 bg-midnight-900/50 px-3 py-2 text-sm text-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">{t("podcast.format")}</label>
                    <div className="flex gap-2">
                      {FORMATS.map((f) => (
                        <button
                          key={f.value}
                          type="button"
                          onClick={() => setFormat(f.value)}
                          className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${
                            format === f.value
                              ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20"
                              : "bg-midnight-900 border border-midnight-700 text-slate-300 hover:bg-midnight-800 hover:text-white"
                          }`}
                        >
                          {t(f.label)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">{t("podcast.duration")}</label>
                    <div className="flex gap-2">
                      {DURATIONS.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDuration(d)}
                          className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${
                            duration === d
                              ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20"
                              : "bg-midnight-900 border border-midnight-700 text-slate-300 hover:bg-midnight-800 hover:text-white"
                          }`}
                        >
                          {d} {t("common.minutes")}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">{t("podcast.difficulty")}</label>
                    <div className="flex gap-2">
                      {DIFFICULTIES.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDifficulty(d)}
                          className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${
                            difficulty === d
                              ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20"
                              : "bg-midnight-900 border border-midnight-700 text-slate-300 hover:bg-midnight-800 hover:text-white"
                          }`}
                        >
                          {t(`podcast.difficulty_${d}`)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">{t("podcast.language")}</label>
                    <div className="flex gap-2">
                      {LANGUAGES.map((l) => (
                        <button
                          key={l.value}
                          type="button"
                          onClick={() => setLanguage(l.value)}
                          className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${
                            language === l.value
                              ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20"
                              : "bg-midnight-900 border border-midnight-700 text-slate-300 hover:bg-midnight-800 hover:text-white"
                          }`}
                        >
                          {t(l.label)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8">
              <button
                type="button"
                disabled={busy || !sourceText.trim() || !subject.trim() || !topic.trim()}
                onClick={handleGenerate}
                className={`w-full py-4 rounded-xl text-xl font-black tracking-tight transition-all disabled:opacity-50 disabled:pointer-events-none ${
                  busy
                    ? "bg-midnight-700 text-slate-300"
                    : "bg-gradient-to-r from-blue-600 to-violet-600 text-white hover:from-blue-500 hover:to-violet-500 shadow-lg shadow-blue-500/25"
                }`}
              >
                {busy ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-blue-400 rounded-full animate-spin" />
                    {t("podcast.generating_script")}
                  </span>
                ) : t("podcast.generate")}
              </button>
              {stage && <p className="mt-3 text-xs text-slate-300 text-center">{stage}</p>}
              {progress > 0 && (
                <div className="mt-2 h-1.5 rounded-full bg-midnight-700 overflow-hidden">
                  <div className="h-full bg-blue-500 w-full transition-all duration-300" style={{ width: `${progress}%` }} />
                </div>
              )}
            </div>
          </section>
        )}

        {/* Script Preview & Audio Tab */}
        {tab === "my_podcasts" && script && (
          <section className="rounded-2xl border border-midnight-700 bg-midnight-800/50 p-6 sm:p-8 shadow-xl mb-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white drop-shadow-sm">{script.title}</h2>
                <p className="text-sm text-slate-300">{script.subject} · {script.topic} · {script.durationEstimate} {t("common.minutes")}</p>
              </div>
            </div>

            {/* Audio Player */}
            <div className="rounded-xl border border-midnight-700 bg-midnight-900 p-6 mb-6">
              <div className="flex items-center gap-4 mb-4">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="rounded-full bg-blue-600 p-3 text-white hover:bg-blue-500 transition-all"
                  aria-label={isPlaying ? t("podcast.pause") : t("podcast.play")}
                >
                  {isPlaying ? <Pause size={20} /> : <Play size={20} />}
                </button>
                <div className="flex-1">
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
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
                <div className="flex gap-2 text-slate-300">
                  <button type="button" onClick={() => skip(-15)} className="p-2 hover:text-white transition-colors" aria-label={t("podcast.skip_backward")}>
                    <RotateCcw size={18} />
                  </button>
                  <button type="button" onClick={() => skip(15)} className="p-2 hover:text-white transition-colors" aria-label={t("podcast.skip_forward")}>
                    <RotateCw size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlaybackRate(r => r === 2 ? 0.75 : r + 0.25)}
                    className="p-2 hover:text-white transition-colors" aria-label={t("podcast.playback_speed")}
                  >
                    {playbackRate}x
                  </button>
                  <button type="button" onClick={() => setVolume(v => v === 0 ? 1 : 0)} className="p-2 hover:text-white transition-colors" aria-label={t("podcast.volume")}>
                    {volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
                  </button>
                  <button type="button" onClick={() => { if (audioRef.current && audio.currentTime) audioRef.current.download() }} className="p-2 hover:text-blue-400 transition-colors" aria-label={t("podcast.download")}>
                    <Download size={18} />
                  </button>
                </div>
              </div>
              <audio ref={audioRef} src={audioRef.current ? audioRef.current.src : ""} />
            </div>

            {/* Script Segments */}
            <div className="space-y-3">
              {script.segments.map((seg, i) => (
                <div key={i} className="rounded-lg border border-midnight-700 bg-midnight-900/50 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                      seg.speaker === "Host A" ? "bg-blue-600/20 text-blue-300" : "bg-violet-600/20 text-violet-300"
                    }`}>
                      {seg.speaker}
                    </span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">{seg.text}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* My Podcasts List */}
        {tab === "my_podcasts" && !script && (
          <section className="rounded-2xl border border-midnight-700 bg-midnight-800/50 p-6 sm:p-8 shadow-xl">
            <h2 className="text-xl font-bold text-white drop-shadow-sm mb-6">{t("podcast.my_podcasts")}</h2>
            {podcasts.length === 0 ? (
              <div className="text-center py-12">
                <MicOff size={48} className="mx-auto text-slate-500 mb-4" />
                <p className="text-slate-300">{t("podcast.no_podcasts")}</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {podcasts.map((p) => (
                  <div key={p.id} className="rounded-xl border border-midnight-700 bg-midnight-900/50 p-4 flex items-center justify-between group">
                    <div className="flex-1">
                      <h3 className="font-bold text-white group-hover:text-blue-400 transition-colors">{p.title}</h3>
                      <p className="text-xs text-slate-300">{p.subject} · {p.topic} · {p.durationEstimate} {t("common.minutes")}</p>
                    </div>
                    <button
                      type="button"
                      className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-500 transition-all"
                      onClick={() => playPodcast(p)}
                    >
                      {t("podcast.play")}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Recently Played */}
        {tab === "recently_played" && (
          <section className="rounded-2xl border border-midnight-700 bg-midnight-800/50 p-6 sm:p-8 shadow-xl">
            <h2 className="text-xl font-bold text-white drop-shadow-sm mb-6">{t("podcast.recently_played")}</h2>
            {recent.length === 0 ? (
              <div className="text-center py-12">
                <Clock size={48} className="mx-auto text-slate-500 mb-4" />
                <p className="text-slate-300">{t("podcast.no_recent")}</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {recent.map((p) => (
                  <div key={p.id} className="rounded-xl border border-midnight-700 bg-midnight-900/50 p-4 flex items-center justify-between group">
                    <div className="flex-1">
                      <h3 className="font-bold text-white group-hover:text-blue-400 transition-colors">{p.title}</h3>
                      <p className="text-xs text-slate-300">{p.subject} · {p.topic}</p>
                    </div>
                    <button
                      type="button"
                      className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-500 transition-all"
                      onClick={() => playPodcast(p)}
                    >
                      {t("podcast.play")}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Saved Podcasts */}
        {tab === "saved_podcasts" && (
          <section className="rounded-2xl border border-midnight-700 bg-midnight-800/50 p-6 sm:p-8 shadow-xl">
            <h2 className="text-xl font-bold text-white drop-shadow-sm mb-6">{t("podcast.saved_podcasts")}</h2>
            {saved.length === 0 ? (
              <div className="text-center py-12">
                <Save size={48} className="mx-auto text-slate-500 mb-4" />
                <p className="text-slate-300">{t("podcast.no_saved")}</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {saved.map((p) => (
                  <div key={p.id} className="rounded-xl border border-midnight-700 bg-midnight-900/50 p-4 flex items-center justify-between group">
                    <div className="flex-1">
                      <h3 className="font-bold text-white group-hover:text-blue-400 transition-colors">{p.title}</h3>
                      <p className="text-xs text-slate-300">{p.subject} · {p.topic}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="px-3 py-2 rounded-xl text-slate-300 hover:text-red-400 transition-colors"
                        onClick={() => {}}
                      >
                        <Trash2 size={16} />
                      </button>
                      <button
                        type="button"
                        className="px-3 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-500 transition-all"
                        onClick={() => playPodcast(p)}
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

        {error && (
          <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm font-bold text-red-400">{error}</div>
        )}
        {notice && (
          <div className="mt-6 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm font-bold text-green-400">{notice}</div>
        )}
      </div>
    </div>
  );
}
