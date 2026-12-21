import {
  GraduationCap, BookText, BookOpen, Palette, Users, ArrowRight, ChevronLeft,
  Sparkles, CheckCircle2, AlertCircle,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext.jsx";
import { updateUserProfile } from "../services/userService.js";

const GRADE_OPTIONS = [
  "Year 7", "Year 8", "Year 9", "Year 10", "Year 11", "Year 12", "Year 13",
  "Grade 6", "Grade 7", "Grade 8", "Grade 9", "Grade 10", "Grade 11", "Grade 12",
  "GCSE", "A-Level", "IB", "CBSE", "ICSE", "Other",
];

const SUBJECT_OPTIONS = [
  "Mathematics", "Physics", "Chemistry", "Biology", "English",
  "History", "Geography", "Computer Science", "Economics", "Other",
];

export function OnboardingProfileSetup({ onComplete }) {
  const { t } = useTranslation();
  const { profile, user } = useAuth();
  const [step, setStep] = useState("welcome");
  const [name, setName] = useState(profile?.name || "");
  const [grade, setGrade] = useState(profile?.grade || "");
  const [curriculum, setCurriculum] = useState(profile?.curriculum || "");
  const [subjects, setSubjects] = useState(Array.isArray(profile?.favoriteSubjects) ? profile.favoriteSubjects : []);
  const [theme, setTheme] = useState(profile?.theme || "system");
  const [referral, setReferral] = useState(profile?.referralSource || "");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!name && user?.email) {
      setName(user.email.split("@")[0] || "");
    }
  }, [user?.email]);

  const totalSteps = 5;
  const currentStepIndex = {
    welcome: 1, profile: 2, subjects: 3, theme: 4, referral: 5,
  }[step] || 1;

  async function saveProfile() {
    const updates = {};
    if (name && name.trim()) updates.name = name.trim();
    if (grade) updates.grade = grade;
    if (curriculum) updates.curriculum = curriculum;
    if (subjects.length > 0) updates.favoriteSubjects = subjects;
    updates.theme = theme;
    if (referral) updates.referralSource = referral;
    updates.onboardingCompleted = true;

    setSaving(true);
    setErrors({});
    try {
      await updateUserProfile(user.uid, updates);
      onComplete();
    } catch (err) {
      setErrors({ submit: err.message || "Could not save your profile. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  function toggleSubject(subject) {
    setSubjects(prev =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject]
    );
  }

  function nextStep() {
    if (step === "welcome") { setStep("profile"); return; }
    if (step === "profile") { setStep("subjects"); return; }
    if (step === "subjects") { setStep("theme"); return; }
    if (step === "theme") { setStep("referral"); return; }
    if (step === "referral") { saveProfile(); }
  }

  function prevStep() {
    if (step === "profile") { setStep("welcome"); return; }
    if (step === "subjects") { setStep("profile"); return; }
    if (step === "theme") { setStep("subjects"); return; }
    if (step === "referral") { setStep("theme"); return; }
  }

  return (
    <main className="fixed inset-0 z-50 grid place-items-center bg-gradient-to-br from-background via-surface to-secondary overflow-y-auto">
      <div className="w-full max-w-lg px-4 py-8">
        {/* Header branding */ }
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary shadow-lg shadow-secondary/20">
            <Sparkles size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-text-primary">{t("app.name")}</h1>
          <p className="mt-1 text-sm text-text-secondary">{t("profile_setup_desc")}</p>
        </div>

        {/* Step indicator */ }
        <div className="mb-8 flex items-center justify-center gap-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center gap-1">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-black transition-all ${
                  currentStepIndex === i
                    ? "bg-primary text-white shadow-md shadow-primary/30 scale-110"
                    : currentStepIndex > i
                      ? "bg-status-success/20 text-status-success"
                      : "bg-background text-text-muted border border-border"
                }`}
              >
                {currentStepIndex > i ? <CheckCircle2 size={14} /> : i}
              </div>
              {i < 5 && (
                <div className={`h-0.5 w-6 rounded transition-all duration-300 ${currentStepIndex > i ? "bg-status-success" : "bg-border"}`} />
              )}
            </div>
          ))}
          <span className="ml-3 text-xs font-bold text-text-muted">
            {t("tour_progress", { current: currentStepIndex, total: totalSteps })}
          </span>
        </div>

        {/* Step 1: Welcome */ }
        {step === "welcome" && (
          <div className="card animate-fadeIn p-6 sm:p-8 text-center">
            <h2 className="text-xl font-black text-text-primary">{t("profile_setup_title")}</h2>
            <p className="mt-2 text-sm text-text-secondary leading-relaxed">
              {t("profile_name_desc")}
            </p>
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => { setName(profile?.name || user?.email?.split("@")[0] || ""); setStep("profile"); }}
                disabled={saving}
                className="btn-primary min-w-[44px]"
              >
                {saving ? t("common.saving") : t("lesson.continue")}
                <ArrowRight size={17} />
              </button>
              <button
                type="button"
                onClick={() => onComplete()}
                className="min-h-[44px] px-4 text-sm font-semibold text-text-muted transition-colors hover:text-text-primary disabled:opacity-50"
              >
                {t("onboarding.skip")}
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Name + Grade + Curriculum */ }
        {step === "profile" && (
          <div className="card animate-fadeIn p-6 sm:p-8">
            <div className="mb-6">
              <p className="eyebrow">{t("profile_setup_title")}</p>
              <h2 className="mt-1 text-text-primary">{t("profile_name")}</h2>
              <p className="mt-1 text-xs text-text-secondary">{t("profile_name_desc")}</p>
            </div>

            <div className="mb-5">
              <label className="sr-only" htmlFor="onboard-name">{t("profile.display_name")}</label>
              <input
                id="onboard-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={user?.email?.split("@")[0] || "Learner"}
                className="field !py-3 !text-base font-semibold"
                autoFocus
                onKeyDown={(e) => e.key === "Enter" && !saving && nextStep()}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2 mb-5">
              <div>
                <label className="block text-xs font-bold text-text-secondary mb-2">
                  {t("profile_grade")}
                  <span className="ml-1 text-xs text-text-muted">{t("profile_optional")}</span>
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="field py-3 text-sm"
                >
                  <option value="">{t("settings.grade_placeholder")}</option>
                  {GRADE_OPTIONS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-text-secondary">{t("profile_grade_desc")}</p>
              </div>
              <div>
                <label className="block text-xs font-bold text-text-secondary mb-2">
                  {t("profile_curriculum")}
                  <span className="ml-1 text-xs text-text-muted">{t("profile_optional")}</span>
                </label>
                <select
                  value={curriculum}
                  onChange={(e) => setCurriculum(e.target.value)}
                  className="field py-3 text-sm"
                >
                  <option value="">{t("settings.curriculum_placeholder")}</option>
                  {GRADE_OPTIONS.filter((g) =>
                    ["GCSE", "A-Level", "IB", "CBSE", "ICSE", "Other"].includes(g)
                  ).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-text-secondary">{t("profile_curriculum_desc")}</p>
              </div>
            </div>

            <div className="mt-8 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={prevStep}
                disabled={saving}
                className="min-h-[44px] px-4 text-sm font-semibold text-text-muted transition-colors hover:text-text-primary disabled:opacity-50"
              >
                <ChevronLeft size={17} /> {t("tour_back")}
              </button>
              <button
                type="button"
                onClick={nextStep}
                disabled={saving}
                className="btn-primary min-w-[44px]"
              >
                {saving ? t("common.saving") : t("tour_next")}
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Subjects */ }
        {step === "subjects" && (
          <div className="card animate-fadeIn p-6 sm:p-8">
            <div className="mb-6">
              <p className="eyebrow">{t("profile_setup_title")}</p>
              <h2 className="mt-1 text-text-primary">{t("profile_subjects")}</h2>
              <p className="mt-1 text-xs text-text-secondary">{t("profile_subjects_desc")}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 mb-6">
              {SUBJECT_OPTIONS.map((subject) => (
                <button
                  key={subject}
                  type="button"
                  onClick={() => toggleSubject(subject)}
                  className={`rounded-xl border px-4 py-3 text-sm font-bold text-left transition-all ${
                    subjects.includes(subject)
                      ? "border-primary bg-primary/10 text-primary shadow-sm"
                      : "border-border bg-background text-text-secondary hover:border-primary/50 hover:text-text-primary"
                  }`}
                >
                  {subject}
                </button>
              ))}
            </div>
            <p className="text-xs text-text-muted mb-6">
              {subjects.length > 0
                ? `${subjects.length} selected`
                : t("onboarding.name_empty_hint")}
            </p>

            <div className="mt-8 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={prevStep}
                disabled={saving}
                className="min-h-[44px] px-4 text-sm font-semibold text-text-muted transition-colors hover:text-text-primary disabled:opacity-50"
              >
                <ChevronLeft size={17} /> {t("tour_back")}
              </button>
              <button
                type="button"
                onClick={nextStep}
                disabled={saving}
                className="btn-primary min-w-[44px]"
              >
                {saving ? t("common.saving") : t("tour_next")}
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Theme */ }
        {step === "theme" && (
          <div className="card animate-fadeIn p-6 sm:p-8">
            <div className="mb-6">
              <p className="eyebrow">{t("profile_setup_title")}</p>
              <h2 className="mt-1 text-text-primary">{t("profile_theme")}</h2>
              <p className="mt-1 text-xs text-text-secondary">{t("profile_theme_desc")}</p>
            </div>

            <div className="grid gap-3 mb-6">
              {[
                { value: "light", label: t("profile_theme_light"), icon: Palette },
                { value: "dark", label: t("profile_theme_dark"), icon: Palette },
                { value: "system", label: t("profile_theme_system"), icon: Palette },
              ].map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setTheme(value)}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-bold transition-all ${
                    theme === value
                      ? "border-primary bg-primary/10 text-primary shadow-sm"
                      : "border-border bg-background text-text-secondary hover:border-primary/50 hover:text-text-primary"
                  }`}
                >
                  <Icon size={16} />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="mt-8 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={prevStep}
                disabled={saving}
                className="min-h-[44px] px-4 text-sm font-semibold text-text-muted transition-colors hover:text-text-primary disabled:opacity-50"
              >
                <ChevronLeft size={17} /> {t("tour_back")}
              </button>
              <button
                type="button"
                onClick={nextStep}
                disabled={saving}
                className="btn-primary min-w-[44px]"
              >
                {saving ? t("common.saving") : t("tour_next")}
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        )}

        {/* Step 5: Referral (optional) */ }
        {step === "referral" && (
          <div className="card animate-fadeIn p-6 sm:p-8">
            <div className="mb-6">
              <p className="eyebrow">{t("referral_optional")}</p>
              <h2 className="mt-1 text-text-primary">{t("onboarding.referral_title")}</h2>
              <p className="mt-1 text-xs text-text-secondary">{t("onboarding.referral_desc")}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 mb-6">
              {["Friend", "School", "Teacher", "Google Search", "Other"].map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setReferral(option)}
                  className={`rounded-xl border px-4 py-3 text-sm font-bold text-left transition-all ${
                    referral === option
                      ? "border-primary bg-primary/10 text-primary shadow-sm"
                      : "border-border bg-background text-text-secondary hover:border-primary/50 hover:text-text-primary"
                  }`}
                >
                  {option}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setReferral("")}
                className={`rounded-xl border px-4 py-3 text-sm font-bold text-left transition-all ${
                  !referral
                    ? "border-primary bg-primary/10 text-primary shadow-sm"
                    : "border-border bg-background text-text-secondary hover:border-primary/50 hover:text-text-primary"
                }`}
              >
                {t("onboarding.skip")}
              </button>
            </div>

            <div className="mt-8 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={prevStep}
                disabled={saving}
                className="min-h-[44px] px-4 text-sm font-semibold text-text-muted transition-colors hover:text-text-primary disabled:opacity-50"
              >
                <ChevronLeft size={17} /> {t("tour_back")}
              </button>
              <button
                type="button"
                onClick={saveProfile}
                disabled={saving}
                className="btn-primary min-w-[44px]"
              >
                {saving ? t("common.saving") : t("setup_complete_title")}
                <Sparkles size={17} />
              </button>
            </div>
            {errors.submit && (
              <p className="mt-4 flex items-center gap-1.5 text-xs font-bold text-status-error">
                <AlertCircle size={12} /> {errors.submit}
              </p>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
