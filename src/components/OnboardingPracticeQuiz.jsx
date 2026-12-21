import {
  CheckCircle2, AlertCircle, Clock, BookOpen, ArrowRight, X, Sparkles, Target,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

const PRACTICE_QUESTIONS = [
  {
    id: "q1",
    type: "multipleChoice",
    question: "What is the best way to start a revision session?",
    options: [
      "Pick one subject and focus on it for 25 minutes",
      "Read all your notes at once",
      "Wait until you feel motivated",
      "Study everything in one night",
    ],
    correctIndex: 0,
    explanation: "Short, focused sessions work better than long, unfocused ones. This is sometimes called the Pomodoro technique.",
  },
  {
    id: "q2",
    type: "multipleChoice",
    question: "If you feel stuck on a topic, what should you do first?",
    options: [
      "Skip it and never come back",
      "Ask a teacher, friend, or look up a simple explanation",
      "Pretend you already know it",
      "Study for 5 hours straight",
    ],
    correctIndex: 1,
    explanation: "Getting help early stops small confusion from becoming a big problem later.",
  },
  {
    id: "q3",
    type: "multipleChoice",
    question: "How does LockOnRevision help you track progress?",
    options: [
      "By showing XP, Energy, and completed lessons on your dashboard",
      "By sending emails every hour",
      "By comparing you to celebrities",
      "It doesn't track anything",
    ],
    correctIndex: 0,
    explanation: "Your dashboard shows your XP, streak, and subject progress so you can see improvement over time.",
  },
  {
    id: "q4",
    type: "multipleChoice",
    question: "What is a good study break length after 25 minutes of focus?",
    options: [
      "5 minutes",
      "2 hours",
      "No break at all",
      "30 minutes",
    ],
    correctIndex: 0,
    explanation: "A short 5-minute break helps your brain reset without losing momentum.",
  },
  {
    id: "q5",
    type: "shortAnswer",
    question: "Write one thing you'd like to improve about how you study.",
    placeholder: "e.g. I want to start revising earlier before exams",
    minLength: 3,
    exampleAnswer: "I want to make a timetable and stick to it.",
    explanation: "There's no wrong answer — setting a goal is the first step to better revision.",
  },
];

const QUIZ_DURATION_SECONDS = 3 * 60; // 3 minutes

export function OnboardingPracticeQuiz({ onComplete }) {
  const { t } = useTranslation();
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(QUIZ_DURATION_SECONDS);
  const [quizFinished, setQuizFinished] = useState(false);
  const timerRef = useRef(null);

  const question = PRACTICE_QUESTIONS[currentIndex];
  const isLast = currentIndex === PRACTICE_QUESTIONS.length - 1;
  const answered = currentIndex in answers;
  const correctCount = Object.values(answers).filter((a) => a.correct).length;

  useEffect(() => {
    if (quizFinished || submitted) return;
    timerRef.current = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setQuizFinished(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(timerRef.current);
  }, [quizFinished, submitted]);

  function selectOption(index) {
    const correct = index === question.correctIndex;
    setAnswers((prev) => ({ ...prev, [currentIndex]: { selected: index, correct } }));
  }

  function setShortAnswer(text) {
    const correct = text.trim().length >= question.minLength;
    setAnswers((prev) => ({ ...prev, [currentIndex]: { selected: text, correct } }));
  }

  function nextQuestion() {
    if (isLast) {
      setSubmitted(true);
      window.clearInterval(timerRef.current);
    } else {
      setCurrentIndex((i) => i + 1);
    }
  }

  function retryQuiz() {
    setAnswers({});
    setCurrentIndex(0);
    setSubmitted(false);
    setQuizFinished(false);
    setTimeLeft(QUIZ_DURATION_SECONDS);
    timerRef.current = window.setInterval(() => {
      setTimeLeft((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);
  }

  function finishQuiz() {
    window.clearInterval(timerRef.current);
    onComplete();
  }

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const timeStr = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;

  const isResults = submitted || quizFinished;

  return (
    <main className="fixed inset-0 z-50 grid place-items-center bg-gradient-to-br from-background via-surface to-secondary overflow-y-auto">
      <div className="w-full max-w-lg px-4 py-8">
        {/* Header */ }
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary shadow-lg shadow-secondary/20">
            <BookOpen size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-text-primary">{t("quiz_title")}</h1>
          <p className="mt-1 text-sm text-text-secondary">{t("quiz_desc")}</p>
        </div>

        {/* Quiz info bar */ }
        <div className="mb-6 flex items-center justify-between gap-3 px-3 py-2 rounded-xl border border-border bg-surface">
          <div className="flex items-center gap-2 text-sm font-bold text-text-primary">
            <Target size={14} className="text-primary" />
            <span>{t("quiz_subject")}</span>
          </div>
          <div className="flex items-center gap-2 text-sm font-bold text-text-primary">
            <Clock size={14} className="text-primary" />
            <span>{timeStr}</span>
          </div>
        </div>

        {isResults ? (
          <div className="card animate-fadeIn p-6 sm:p-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success text-white shadow-lg shadow-success/30">
              <CheckCircle2 size={32} />
            </div>
            <h2 className="text-2xl font-black text-text-primary">{t("quiz_complete")}</h2>
            <p className="mt-2 text-sm text-text-secondary leading-relaxed">
              {t("quiz_results", { correct: correctCount, total: PRACTICE_QUESTIONS.length })}
            </p>
            <p className="mt-4 text-xs text-text-muted">
              {quizFinished ? "Time's up — don't worry, this was just practice." : "Great job completing the practice quiz!"}
            </p>
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={retryQuiz}
                className="min-h-[44px] px-4 text-sm font-semibold text-text-muted transition-colors hover:text-text-primary"
              >
                {t("quiz_try_again")}
              </button>
              <button
                type="button"
                onClick={finishQuiz}
                className="btn-primary min-w-[44px]"
              >
                {t("quiz_done")}
                <Sparkles size={17} />
              </button>
            </div>
          </div>
        ) : (
          <div className="card animate-fadeIn p-6 sm:p-8">
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-widest text-text-secondary">
                {t("tour_progress", { current: currentIndex + 1, total: PRACTICE_QUESTIONS.length })}
              </p>
              <h2 className="mt-1 text-lg font-black text-text-primary">{question.question}</h2>
              {question.type === "shortAnswer" && (
                <p className="mt-1 text-xs text-text-secondary italic">
                  {t("quiz_long_answer_hint")}
                </p>
              )}
            </div>

            {question.type === "multipleChoice" ? (
              <div className="space-y-3 mb-6">
                {question.options.map((option, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => selectOption(i)}
                    disabled={answered}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-bold text-left transition-all ${
                      answered
                        ? i === question.correctIndex
                          ? "border-success bg-success/10 text-success"
                          : i === answers[currentIndex]?.selected
                            ? "border-status-error bg-status-error/10 text-status-error"
                            : "border-border bg-background text-text-secondary"
                        : "border-border bg-background text-text-secondary hover:border-primary/50 hover:text-text-primary"
                    }`}
                  >
                    <span>{option}</span>
                    {answered && i === question.correctIndex && (
                      <CheckCircle2 size={16} className="text-success" />
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mb-6">
                <textarea
                  value={answers[currentIndex]?.selected || ""}
                  onChange={(e) => setShortAnswer(e.target.value)}
                  placeholder={question.placeholder}
                  rows={4}
                  disabled={answered}
                  className={`field w-full min-h-[120px] text-sm ${answered ? "bg-background" : ""}`}
                />
                <p className="mt-2 text-xs text-text-secondary">
                  {answered
                    ? answers[currentIndex].correct
                      ? t("quiz_feedback_correct")
                      : t("quiz_feedback_partial")
                    : `Type at least ${question.minLength} characters`}
                </p>
              </div>
            )}

            {answered && (
              <div className="mb-6 rounded-xl border border-success/20 bg-success/10 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 size={16} className="text-success" />
                  <span className="text-xs font-bold text-success">{t("quiz_feedback_correct")}</span>
                </div>
                <p className="text-sm text-text-secondary">{question.explanation}</p>
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              {currentIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((i) => i - 1)}
                  disabled={answered}
                  className={`min-h-[44px] px-4 text-sm font-semibold transition-all disabled:opacity-50 ${
                    answered ? "text-text-muted" : "text-text-primary hover:text-primary"
                  }`}
                >
                  <ArrowRight size={17} className="-rotate-180" />
                </button>
              )}
              <button
                type="button"
                onClick={nextQuestion}
                disabled={!answered && question.type === "multipleChoice"}
                className={`btn-primary min-w-[44px] ${!answered ? "opacity-50 pointer-events-none" : ""}`}
              >
                {isLast ? t("quiz_complete") : t("tour_next")}
                <ArrowRight size={17} />
              </button>
            </div>

            {!answered && question.type === "shortAnswer" && (
              <p className="mt-3 text-xs text-text-warning italic">
                Type something above to continue.
              </p>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
