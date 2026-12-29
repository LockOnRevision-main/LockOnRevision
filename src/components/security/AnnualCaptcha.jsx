import { useState, useCallback } from "react";
import { CaptchaCanvas } from "./CaptchaCanvas.jsx";
import { CaptchaInput } from "./CaptchaInput.jsx";
import { apiFetch } from "../../utils/apiFetch.js";

const MAX_ATTEMPTS = 10;

export function AnnualCaptcha({ onVerified, onError, userId, autoStart = true }) {
  const [challengeId, setChallengeId] = useState(null);
  const [answer, setAnswer] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [locked, setLocked] = useState(false);
  const [verified, setVerified] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const loadChallenge = useCallback(async () => {
    try {
      const res = await apiFetch("/api/annual-verification-challenge", {
        method: "POST",
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) throw new Error("Failed to load verification challenge");
      const data = await res.json();
      setChallengeId(data.challengeId);
      setAnswer("");
      setError("");
    } catch (err) {
      setError(err.message || "Failed to load verification challenge");
    }
  }, [userId]);

  const handleVerify = useCallback(async () => {
    if (!challengeId || !answer || locked || busy || verified) return;

    setBusy(true);
    setError("");

    try {
      const res = await apiFetch("/api/annual-verification-verify", {
        method: "POST",
        body: JSON.stringify({
          challengeId,
          answer,
          userId,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const attemptsRemaining = data.remainingAttempts ?? MAX_ATTEMPTS - attempts - 1;

        if (attemptsRemaining <= 0) {
          setLocked(true);
          setError("Verification assistance required");
          setAnswer("");
          return;
        }

        setAttempts((a) => a + 1);
        setError(data.error || "Incorrect code. Please try again.");
        setAnswer("");
        return;
      }

      const data = await res.json();
      if (data.verified) {
        setVerified(true);
        if (onVerified) onVerified(data);
      }
    } catch (err) {
      setError(err.message || "Verification failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }, [challengeId, answer, attempts, locked, busy, verified, userId, onVerified]);

  const handleAnswerChange = (val) => {
    setAnswer(val);
    if (error) setError("");
  };

  useEffect(() => {
    if (autoStart && !initialized) {
      loadChallenge();
      setInitialized(true);
    }
  }, [autoStart, initialized, loadChallenge, userId]);

  if (verified) return null;

  return (
    <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-sm">
      <div className="flex items-center gap-3 mb-4">
        <span className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
          <span className="w-5 h-5">🔒</span>
        </span>
        <div>
          <h3 className="font-bold text-text-primary text-lg">Annual Security Verification</h3>
          <p className="text-sm text-text-secondary">
            Help us keep LockOn Revision safe and secure. Complete your annual verification to continue.
          </p>
        </div>
      </div>

      {locked ? (
        <div className="rounded-xl border border-error/20 bg-error/10 p-4">
          <div className="flex items-start gap-3">
            <span className="text-2xl text-error">⚠️</span>
            <div>
              <p className="font-bold text-error text-lg">Verification assistance required</p>
              <p className="text-sm text-text-secondary mt-1">
                Your annual security verification could not be completed. Please contact us for assistance.
              </p>
              <p className="mt-2 text-sm">
                <a
                  href="mailto:lockonrevision@gmail.com"
                  className="text-primary underline hover:text-primary-hover"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  lockonrevision@gmail.com
                </a>
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <CaptchaCanvas challengeId={challengeId} onRefresh={loadChallenge} />
          <CaptchaInput
            value={answer}
            onChange={handleAnswerChange}
            error={error}
            disabled={busy || locked || attempts >= MAX_ATTEMPTS}
          />
          <div className="flex items-center justify-between pt-2">
            <span className="text-[11px] font-bold text-text-secondary">
              {attempts} / {MAX_ATTEMPTS} incorrect attempts
            </span>
            {busy ? (
              <span className="text-[11px] text-text-muted">Verifying...</span>
            ) : (
              <button
                type="button"
                onClick={handleVerify}
                disabled={!challengeId || !answer || attempts >= MAX_ATTEMPTS || busy}
                className="btn-primary disabled:opacity-50 disabled:pointer-events-none"
              >
                Verify
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
