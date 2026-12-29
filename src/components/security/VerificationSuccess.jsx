import { CheckCircle } from "lucide-react";

export function VerificationSuccess({ onComplete }) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-sm text-center">
      <div className="flex items-center justify-center mb-4">
        <div className="w-16 h-16 rounded-full bg-success text-white flex items-center justify-center shadow-lg shadow-success/30">
          <CheckCircle size={32} />
        </div>
      </div>
      <h3 className="font-bold text-text-primary text-lg mb-2">Verification successful</h3>
      <p className="text-sm text-text-secondary">
        You can continue creating your account.
      </p>
      {onComplete && (
        <button
          type="button"
          onClick={onComplete}
          className="mt-6 btn-primary"
        >
          Continue
        </button>
      )}
    </section>
  );
}
