import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { updateUserProfile } from "../services/userService.js";
import { OnboardingProfileSetup } from "./OnboardingProfileSetup.jsx";
import { OnboardingGuidedTour } from "./OnboardingGuidedTour.jsx";
import { OnboardingPracticeQuiz } from "./OnboardingPracticeQuiz.jsx";
import { ArrowRight, Sparkles, X, CheckCircle2 } from "lucide-react";

const PLACEHOLDER_NAME = "Lock-on Learner";

const ONBOARDING_STEPS = [
  { id: "welcome", labelKey: "onboarding.welcome" },
  { id: "profile", labelKey: "profile_setup_title" },
  { id: "tour", labelKey: "tour_title" },
  { id: "quiz", labelKey: "quiz_title" },
  { id: "complete", labelKey: "setup_complete_title" },
];

export function OnboardingWizard() {
  const { t } = useTranslation();
  const { profile, user } = useAuth();
  const [phase, setPhase] = useState("welcome");
  const [saving, setSaving] = useState(false);

  // If user already completed onboarding, exit immediately
  const alreadyCompleted =
    profile?.onboardingCompleted === true && profile?.name && profile.name !== PLACEHOLDER_NAME;

  function handleProfileComplete() {
    setPhase("tour");
  }

  function handleTourComplete() {
    setPhase("quiz");
  }

  function handleQuizComplete() {
    setPhase("complete");
  }

  async function handleSkip() {
    setSaving(true);
    try {
      await updateUserProfile(user.uid, { onboardingCompleted: true });
    } catch {
      // Silently fail — onboarding should not block the user
    } finally {
      setSaving(false);
    }
  }

  async function handleFinish() {
    setSaving(true);
    try {
      await updateUserProfile(user.uid, { onboardingCompleted: true });
      window.location.href = "/app";
    } catch {
      // Silently fail
    } finally {
      setSaving(false);
    }
  }

  if (alreadyCompleted) return null;

  return (
    <main className="fixed inset-0 z-50 grid place-items-center bg-gradient-to-br from-background via-surface to-secondary overflow-y-auto">
      <div className="w-full max-w-lg px-4 py-8">
        {/* Header branding */ }
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary shadow-lg shadow-secondary/20">
            <Sparkles size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-text-primary">{t("app.name")}</h1>
        </div>

        {/* Step indicator */ }
        <div className="mb-8 flex items-center justify-center gap-2">
          {ONBOARDING_STEPS.map((s, i) => {
            const isActive = phase === s.id;
            const isCompleted =
              (phase === "profile" && i < 1) ||
              (phase === "tour" && i < 2) ||
              (phase === "quiz" && i < 3) ||
              (phase === "complete" && i < 4);
            return (
              <div key={s.id} className="flex items-center gap-1">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-black transition-all ${
                    isActive
                      ? "bg-primary text-white shadow-md shadow-primary/30 scale-110"
                      : isCompleted
                        ? "bg-status-success/20 text-status-success"
                        : "bg-background text-text-muted border border-border"
                  }`}
                >
                  {isCompleted ? <CheckCircle2 size={14} /> : i + 1}
                </div>
                {i < ONBOARDING_STEPS.length - 1 && (
                  <div
                    className={`h-0.5 w-6 rounded transition-all duration-300 ${
                      isCompleted || isActive ? "bg-status-success" : "bg-border"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Phase: Welcome */ }
        {phase === "welcome" && (
          <div className="card animate-fadeIn p-6 sm:p-8 text-center">
            <h2 className="text-xl font-black text-text-primary">{t("onboarding.welcome")}</h2>
            <p className="mt-2 text-sm text-text-secondary leading-relaxed">
              {t("onboarding.welcome_desc", { name: (profile?.name && profile.name !== PLACEHOLDER_NAME ? profile.name : "") || user?.email?.split("@")[0] || "Learner" })}
            </p>
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setPhase("profile")}
                disabled={saving}
                className="btn-primary min-w-[44px]"
              >
                {saving ? t("common.saving") : t("lesson.continue")}
                <ArrowRight size={17} />
              </button>
              <button
                type="button"
                onClick={handleSkip}
                disabled={saving}
                className="min-h-[44px] px-4 text-sm font-semibold text-text-muted transition-colors hover:text-text-primary disabled:opacity-50"
              >
                {t("onboarding.skip")}
              </button>
            </div>
          </div>
        )}

        {/* Phase: Profile Setup */ }
        {phase === "profile" && (
          <OnboardingProfileSetup onComplete={handleProfileComplete} />
        )}

        {/* Phase: Guided Tour */ }
        {phase === "tour" && (
          <OnboardingGuidedTour onComplete={handleTourComplete} onSkip={handleTourComplete} />
        )}

        {/* Phase: Practice Quiz */ }
        {phase === "quiz" && (
          <OnboardingPracticeQuiz onComplete={handleQuizComplete} />
        )}

        {/* Phase: Complete */ }
        {phase === "complete" && (
          <div className="card animate-fadeIn p-6 sm:p-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success text-white shadow-lg shadow-success/30">
              <CheckCircle2 size={32} />
            </div>
            <h2 className="text-2xl font-black text-text-primary">{t("setup_complete_title")}</h2>
            <p className="mt-2 text-sm text-text-secondary leading-relaxed">
              {t("setup_complete_desc")}
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleFinish}
                disabled={saving}
                className="btn-primary min-w-[44px]"
              >
                {saving ? t("common.saving") : t("setup_start_studying")}
                <ArrowRight size={17} />
              </button>
              <button
                type="button"
                onClick={handleFinish}
                disabled={saving}
                className="min-h-[44px] px-4 text-sm font-semibold text-text-muted transition-colors hover:text-text-primary disabled:opacity-50"
              >
                {t("setup_later")}
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
