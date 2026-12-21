import {
  Layout, CalendarDays, Hammer, Clock, Trophy, User, ArrowRight, ChevronLeft,
  X, Sparkles, CheckCircle2,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";

const TOUR_STEPS = [
  {
    id: "sidebar",
    titleKey: "tour_step_sidebar",
    descKey: "tour_step_sidebar_desc",
    highlight: "sidebar",
    icon: Layout,
  },
  {
    id: "dashboard",
    titleKey: "tour_step_dashboard",
    descKey: "tour_step_dashboard_desc",
    highlight: "dashboard",
    icon: CalendarDays,
  },
  {
    id: "forge",
    titleKey: "tour_step_forge",
    descKey: "tour_step_forge_desc",
    highlight: "forge",
    icon: Hammer,
  },
  {
    id: "timetable",
    titleKey: "tour_step_timetable",
    descKey: "tour_step_timetable_desc",
    highlight: "timetable",
    icon: Clock,
  },
  {
    id: "profile",
    titleKey: "tour_step_profile",
    descKey: "tour_step_profile_desc",
    highlight: "profile",
    icon: User,
  },
];

export function OnboardingGuidedTour({ onComplete, onSkip }) {
  const { t } = useTranslation();
  const [stepIndex, setStepIndex] = useState(0);
  const [isExiting, setIsExiting] = useState(false);

  const step = TOUR_STEPS[stepIndex];
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") {
        setIsExiting(true);
        setTimeout(() => onSkip(), 200);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onSkip]);

  function handleNext() {
    if (isLast) {
      setIsExiting(true);
      setTimeout(() => onComplete(), 200);
    } else {
      setStepIndex((i) => i + 1);
    }
  }

  function handleBack() {
    setStepIndex((i) => Math.max(0, i - 1));
  }

  return (
    <main
      className={`fixed inset-0 z-50 bg-background/95 backdrop-blur-sm text-text-primary ${
        isExiting ? "opacity-0 transition-opacity duration-300" : ""
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={t("tour_title")}
    >
      {/* Close / Exit button */ }
      <button
        type="button"
        onClick={() => {
          setIsExiting(true);
          setTimeout(() => onSkip(), 200);
        }}
        className="absolute top-4 right-4 min-h-[44px] min-w-[44px] p-2 rounded-xl border border-border bg-surface text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary hover:bg-background transition-all"
        aria-label={t("tour_exit")}
      >
        <X size={20} />
      </button>

      {/* Step indicator */ }
      <div className="absolute top-4 left-4 z-10 flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-surface/90 backdrop-blur shadow-sm">
        <Sparkles size={16} className="text-primary" />
        <span className="text-xs font-bold text-text-primary uppercase tracking-wider">
          {t("tour_progress", { current: stepIndex + 1, total: TOUR_STEPS.length })}
        </span>
      </div>

      <div className="flex h-full w-full items-center justify-center p-4">
        {/* Tour card - dimmed overlay content */ }
        <div
          className={`w-full max-w-md card p-6 sm:p-8 shadow-2xl ${
            isExiting ? "opacity-0 transition-opacity duration-300" : ""
          }`}
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <step.icon size={24} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-text-secondary">
                {t("tour_title")}
              </p>
              <h2 className="text-xl font-black text-text-primary">{t(step.titleKey)}</h2>
            </div>
          </div>

          <p className="mb-8 text-sm leading-relaxed text-text-secondary">
            {t(step.descKey)}
          </p>

          {/* Visual representation of the highlighted area */ }
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <step.icon size={16} />
              </div>
              <span className="font-bold text-text-primary">{t(step.titleKey)}</span>
            </div>
            <p className="text-sm text-text-secondary leading-relaxed">
              {t(step.descKey)}
            </p>
          </div>

          <div className="mt-8 flex items-center justify-between gap-3">
            {!isLast ? (
              <button
                type="button"
                onClick={handleBack}
                disabled={stepIndex === 0}
                className={`min-h-[44px] px-4 text-sm font-semibold transition-all disabled:opacity-50 ${
                  stepIndex === 0
                    ? "text-text-muted"
                    : "text-text-primary hover:text-primary"
                }`}
              >
                <ChevronLeft size={17} /> {t("tour_back")}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsExiting(true);
                  setTimeout(() => onSkip(), 200);
                }}
                className="min-h-[44px] px-4 text-sm font-semibold text-text-muted transition-colors hover:text-text-primary"
              >
                {t("tour_skip")}
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="btn-primary min-w-[44px]"
            >
              {isLast ? t("tour_finish") : t("tour_next")}
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
