import { useState } from "react";

export function CaptchaInput({ value, onChange, error, disabled }) {
  return (
    <div className="flex flex-col gap-2 w-full">
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        disabled={disabled}
        maxLength={8}
        placeholder="Type 8 characters"
        autoComplete="off"
        spellCheck="false"
        className="field w-full text-center text-lg font-mono font-bold text-text-primary uppercase"
        aria-label="CAPTCHA answer"
      />
      {error && (
        <p className="text-xs font-bold text-error">{error}</p>
      )}
      <p className="text-[10px] font-bold text-text-muted">
        Attempts remaining: <span className="text-text-primary">{error ? "0" : "10"}</span>
      </p>
    </div>
  );
}
