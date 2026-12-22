import {
  Target, Clock, CheckCircle, AlertCircle, BookOpen, GraduationCap, ArrowRight,
  X, Sparkles, Trophy, Zap,
} from "lucide-react";
import { Navigate, useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext.jsx";
import { apiFetch } from "../utils/apiFetch.js";
import { EmptyState } from "../components/EmptyState.jsx";

const MOCK_TESTS = [
  {
    id: "math-10",
    title: "Mathematics Practice Test",
    subject: "Mathematics",
    level: "Grade 10",
    questions: 25,
    duration: 45,
    description: "Algebra, geometry, and arithmetic practice.",
  },
  {
    id: "science-10",
    title: "Science Practice Test",
    subject: "Science",
    level: "Grade 10",
    questions: 25,
    duration: 45,
    description: "Physics, chemistry, and biology practice.",
  },
  {
    id: "english-10",
    title: "English Practice Test",
    subject: "English",
    level: "Grade 10",
    questions: 20,
    duration: 30,
    description: "Grammar, comprehension, and vocabulary.",
  },
];

const SUBJECTS = ["Mathematics", "Science", "English", "Physics", "Chemistry", "Biology"];

export function FreeMockPage() {
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  const uid = user?.uid;

  const [selectedTest, setSelectedTest] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [results, setResults] = useState(null);
  const [timerRef, setTimerRef] = useState(null);
  const [completedTests, setCompletedTests] = useState([]);

  const isBeta = true;

  const test = MOCK_TESTS.find((t) => t.id === selectedTest);

  useEffect(() => {
    if (!uid) return;
    loadCompletedTests();
  }, [uid]);

  async function loadCompletedTests() {
    try {
      const res = await apiFetch("/api/ai?action=free-mock-history", {
        method: "POST",
        body: JSON.stringify({ userId: uid }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setCompletedTests(data.tests || []);
    } catch {
      // Graceful fallback
    }
  }

  function startTest(testItem) {
    setSelectedTest(testItem);
    setCurrentQuestion(0);
    setAnswers({});
    setSubmitted(false);
    setResults(null);
    setTimeLeft(testItem.duration * 60);
    if (timerRef.current) clearInterval(timerRef.current);
    const ref = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(ref);
          submitTest();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    setTimerRef(ref);
  }

  function answerQuestion(qIndex, optionIndex) {
    setAnswers((prev) => ({ ...prev, [qIndex]: optionIndex }));
  }

  function nextQuestion() {
    if (currentQuestion < (test?.questions || 0) - 1) {
      setCurrentQuestion((p) => p + 1);
    }
  }

  function prevQuestion() {
    setCurrentQuestion((p) => Math.max(0, p - 1));
  }

  async function submitTest() {
    if (timerRef.current) clearInterval(timerRef.current);
    setSubmitted(true);
    setBusy(true);
    try {
      const res = await apiFetch("/api/ai?action=free-mock-submit", {
        method: "POST",
        body: JSON.stringify({
          userId: uid,
          testId: selectedTest?.id,
          answers,
          timeSpent: (selectedTest?.duration || 0) * 60 - timeLeft,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Submission failed.");
      }
      const data = await res.json();
      setResults(data.results || { score: 0, total: test?.questions || 0, correct: 0 });
      setCompletedTests((prev) => [...prev, selectedTest.id]);
      setNotice("Test submitted successfully.");
    } catch (err) {
      setError(err.message || "Could not submit test. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const timeStr = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;

  const score = results
    ? Math.round((results.correct / results.total) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="flex flex-col items-center gap-4">
            <div className="relative grid place-items-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-violet-500 to-purple-600 shadow-lg shadow-violet-500/30">
              <Target size={28} className="text-white" />
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-violet-500/10 border border-violet-500/20 px-3 py-1 text-xs font-bold text-violet-300">
              {isBeta ? "BETA" : "Live"}
            </span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight mb-3 text-transparent bg-clip-text bg-gradient-to-r from-slate-100 via-slate-200 to-slate-300 drop-shadow-lg">
            {t("freeMock.hero_title", "FreeMock")}
          </h1>
          <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto leading-relaxed">
            {t("freeMock.hero_subtitle", "Practice with mock tests and track your progress.")}
          </p>
          <p className="mt-4 text-sm text-slate-400 max-w-2xl mx-auto italic">
            Take timed practice tests across subjects and see where you stand.
          </p>
        </div>

        {/* Test Selection */}
        {!selectedTest && !submitted && (
          <section className="rounded-3xl border border-border bg-surface p-6 sm:p-8 shadow-sm mb-8">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target size={18} className="text-primary" />
                <span className="font-bold text-text-primary">Choose a Practice Test</span>
              </div>
              {isBeta && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-violet-500/10 border border-violet-500/20 text-violet-300">
                  Beta Feature
                </span>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {MOCK_TESTS.map((t) => {
                const alreadyDone = completedTests.includes(t.id);
                return (
                  <div
                    key={t.id}
                    className={`rounded-2xl border border-border bg-surface p-6 hover:border-violet-500/30 transition-colors ${
                      alreadyDone ? "bg-success/5 border-success/20" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <h4 className="font-bold text-text-primary">{t.title}</h4>
                      {alreadyDone && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-success/10 text-success border border-success/20">
                          Completed
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-text-secondary mb-3">
                      {t.subject} · {t.level} · {t.description}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-text-secondary mb-4">
                      <Clock size={14} /> {t.questions} questions · {t.duration} min
                    </div>
                    <button
                      type="button"
                      onClick={() => startTest(t)}
                      disabled={alreadyDone || busy}
                      className={`w-full py-3 rounded-xl text-sm font-bold transition-colors ${
                        alreadyDone
                          ? "bg-success/10 border border-success/20 text-success"
                          : "bg-gradient-to-tr from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-500/30 hover:shadow-violet-500/50"
                      }`}
                    >
                      {alreadyDone ? "View Results" : "Start Test"}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Active Test */}
        {selectedTest && !submitted && (
          <section className="rounded-3xl border border-border bg-surface p-6 sm:p-8 shadow-sm mb-8">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <BookOpen size={18} className="text-primary" />
                  <div>
                    <h3 className="font-bold text-text-primary">{test.title}</h3>
                    <p className="text-xs text-text-secondary">{test.subject} · {test.level}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2">
                  <Clock size={14} className="text-text-muted" />
                  <span className="font-mono text-sm font-bold text-text-primary">{timeStr}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={submitTest}
                className="rounded-xl bg-error text-white px-4 py-2.5 text-sm font-bold hover:bg-error/90 transition-colors"
              >
                Submit Test
              </button>
            </div>

            <div className="flex flex-col lg:flex-row gap-6">
              {/* Question */}
              <div className="flex-1 lg:w-2/3">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                    Question {currentQuestion + 1} of {test.questions}
                  </span>
                  <span className="text-sm font-bold text-text-primary">
                    {Math.round(((currentQuestion + 1) / test.questions) * 100)}% complete
                  </span>
                </div>
                <div className="rounded-2xl border border-border bg-surface p-6">
                  <p className="text-lg font-bold text-text-primary mb-6">
                    Sample question {currentQuestion + 1}: What is 2 + 2?
                  </p>
                  <div className="space-y-3">
                    {["A", "B", "C", "D"].map((opt, i) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => answerQuestion(currentQuestion, i)}
                        className={`w-full text-left rounded-xl border p-4 text-sm transition-colors ${
                          answers[currentQuestion] === i
                            ? "bg-primary/10 border-primary text-primary"
                            : "bg-surface border-border text-text-secondary hover:border-primary/50 hover:text-text-primary"
                        }`}
                      >
                        {opt}. Sample answer option {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between gap-3">
                  {currentQuestion > 0 && (
                    <button
                      type="button"
                      onClick={prevQuestion}
                      className="rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-bold text-text-primary hover:border-primary hover:text-primary transition-colors"
                    >
                      <X size={16} className="-rotate-90" /> Previous
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={nextQuestion}
                    disabled={currentQuestion in answers}
                    className={`flex-1 rounded-xl py-2.5 text-sm font-bold transition-colors disabled:opacity-50 disabled:pointer-events-none ${
                      currentQuestion in answers
                        ? "bg-gradient-to-tr from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-500/30"
                        : "bg-surface border border-border text-text-secondary"
                    }`}
                  >
                    {currentQuestion === (test?.questions || 0) - 1 ? "Finish Test" : "Next Question"}
                    <ArrowRight size={17} />
                  </button>
                </div>
              </div>

              {/* Progress */}
              <div className="lg:w-1/3">
                <div className="rounded-2xl border border-border bg-surface p-6">
                  <h4 className="font-bold text-text-primary mb-4">Progress</h4>
                  <div className="space-y-4">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <div key={i} className="flex items-center gap-3">
                        <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                          i <= currentQuestion
                            ? "bg-primary text-white"
                            : "bg-surface border border-border text-text-muted"
                        }`}>
                          {i + 1}
                        </span>
                        {answers[i] !== undefined ? (
                          <CheckCircle size={14} className="text-success" />
                        ) : (
                          <span className="text-xs text-text-muted">—</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Results */}
        {submitted && results && (
          <section className="rounded-3xl border border-border bg-surface p-6 sm:p-8 shadow-sm mb-8">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Trophy size={18} className="text-warning" />
                <span className="font-bold text-text-primary">Results</span>
              </div>
            </div>
            <div className="grid gap-6 sm:grid-cols-3">
              <div className="rounded-2xl border border-border bg-surface p-6 text-center">
                <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">Score</span>
                <div className="flex items-baseline gap-1 mt-2">
                  <span className="text-4xl font-black text-text-primary">{score}%</span>
                  <span className="text-sm text-text-secondary">of 100%</span>
                </div>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-6 text-center">
                <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">Correct</span>
                <div className="flex items-baseline gap-1 mt-2">
                  <span className="text-4xl font-black text-text-primary">{results.correct}</span>
                  <span className="text-sm text-text-secondary">of {results.total}</span>
                </div>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-6 text-center">
                <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">Time Spent</span>
                <div className="flex items-baseline gap-1 mt-2">
                  <span className="text-4xl font-black text-text-primary">
                    {Math.floor(((selectedTest?.duration || 0) * 60 - timeLeft) / 60)}m
                    {((selectedTest?.duration || 0) * 60 - timeLeft) % 60}s
                  </span>
                </div>
              </div>
            </div>
            <div className="mt-8 flex items-center gap-3">
              <button
                type="button"
                onClick={() => startTest(selectedTest)}
                className="flex-1 rounded-xl py-3 text-sm font-bold border border-border bg-surface text-text-primary hover:border-primary hover:text-primary transition-colors"
              >
                Retry Test
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedTest(null);
                  setSubmitted(false);
                  setResults(null);
                }}
                className="flex-1 rounded-xl py-3 text-sm font-bold border border-primary text-primary hover:bg-primary hover:text-white transition-colors"
              >
                Choose Another Test
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
