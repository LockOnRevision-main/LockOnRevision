import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext.jsx";
import { AnnualCaptcha } from "../components/security/AnnualCaptcha.jsx";
import { VerificationSuccess } from "../components/security/VerificationSuccess.jsx";
import { VerificationSupport } from "../components/security/VerificationSupport.jsx";
import { checkAnnualVerification } from "../services/annualVerificationService.js";

export function AnnualVerificationPage({ children }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [status, setStatus] = useState(null);
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    if (!user) return;
    checkAnnualVerification(user.uid).then((result) => {
      setStatus(result);
      if (!result.required) {
        setShowContent(true);
      }
    });
  }, [user]);

  if (!status) {
    return (
      <main className="grid min-h-screen place-items-center bg-background p-6 text-text-primary">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
        </div>
      </main>
    );
  }

  if (!status.required && showContent) {
    return <Navigate to="/app" replace />;
  }

  return (
    <main className="min-h-screen bg-background text-text-primary">
      <div className="mx-auto max-w-md px-4 sm:px-6 py-8">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-black text-text-primary">
            {t("annualVerification.title")}
          </h1>
          <p className="mt-2 text-sm text-text-secondary leading-relaxed">
            {t("annualVerification.description")}
          </p>
        </div>

        {status.supportRequired || status.blocked ? (
          <VerificationSupport />
        ) : (
          <AnnualCaptcha onVerified={() => setShowContent(true)} />
        )}

        {showContent && (
          <VerificationSuccess onComplete={() => {
            setShowContent(false);
            window.location.href = "/app";
          }} />
        )}
      </div>
    </main>
  );
}
