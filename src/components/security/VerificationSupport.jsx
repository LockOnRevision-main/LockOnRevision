import { AlertCircle, Mail } from "lucide-react";

export function VerificationSupport() {
  return (
    <section className="rounded-2xl border border-error/20 bg-error/10 p-6 sm:p-8 shadow-sm">
      <div className="flex items-start gap-3">
        <AlertCircle size={24} className="text-error mt-0.5" />
        <div>
          <h3 className="font-bold text-error text-lg">Verification assistance required</h3>
          <p className="text-sm text-text-secondary mt-1">
            Your annual security verification could not be completed. Please contact us for assistance.
          </p>
          <div className="mt-3">
            <p className="text-xs font-bold uppercase tracking-widest text-text-secondary">Contact</p>
            <a href="mailto:lockonrevision@gmail.com" className="mt-1 inline-flex items-center gap-2 text-primary underline hover:text-primary-hover" target="_blank" rel="noopener noreferrer">
              <Mail size={16} />{" lockonrevision@gmail.com"}
            </a>
          </div>
        </div>
      </div>
      <p className="mt-4 text-xs text-text-muted">
        Your account access remains restricted until an administrator resolves this issue.
        Account data is preserved — no information is deleted.
      </p>
    </section>
  );
}
