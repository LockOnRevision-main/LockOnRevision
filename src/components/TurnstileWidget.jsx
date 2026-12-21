import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const SITE_KEY = '0x4AAAAAAGyuIwic3VFsmR6e';
const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js';

let scriptLoaded = false;
let scriptLoadPromise = null;

function waitForTurnstile(timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = () => {
      if (window.turnstile && typeof window.turnstile.render === 'function') return resolve();
      if (Date.now() - start > timeoutMs) return reject(new Error('Turnstile library failed to load'));
      setTimeout(tick, 100);
    };
    tick();
  });
}

function loadScript() {
  if (scriptLoaded) return Promise.resolve();
  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]');
    if (existing) {
      scriptLoaded = true;
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      scriptLoaded = true;
      resolve();
    };
    script.onerror = () => reject(new Error('Failed to load Turnstile script'));
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

const TurnstileWidget = forwardRef(
  ({
    className = '',
    disabled = false,
    loading = false,
    errorMessage = '',
    onVerify,
    onExpire,
    onError,
  }, ref) => {
    const { t } = useTranslation();
    const widgetRef = useRef(null);
    const widgetIdRef = useRef(null);
    const [widgetReady, setWidgetReady] = useState(false);
    const [scriptError, setScriptError] = useState(null);

    const removeWidget = useCallback(() => {
      if (widgetIdRef.current !== null && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {}
      }
      widgetIdRef.current = null;
      if (widgetRef.current) widgetRef.current.innerHTML = '';
      setWidgetReady(false);
    }, []);

    const renderWidget = useCallback(() => {
      if (!widgetRef.current) return;
      if (widgetIdRef.current !== null) return;
      if (!window.turnstile) return;

      // Defensive: clear any leftover widget/child nodes before rendering so
      // StrictMode remounts or re-renders never produce a duplicate render.
      try {
        widgetRef.current.innerHTML = '';
      } catch {}

      const id = window.turnstile.render(widgetRef.current, {
        sitekey: SITE_KEY,
        size: 'normal',
        theme: 'light',
        callback: (token) => {
          if (onVerify) onVerify(token);
        },
        'expired-callback': () => {
          widgetIdRef.current = null;
          if (onExpire) onExpire();
        },
        'error-callback': () => {
          widgetIdRef.current = null;
          if (onError) onError();
        },
      });
      widgetIdRef.current = id;
      setWidgetReady(true);
    }, [onVerify, onExpire, onError]);

    const clearWidget = useCallback(() => {
      removeWidget();
    }, [removeWidget]);

    useImperativeHandle(
      ref,
      () => ({
        reset: () => {
          if (widgetIdRef.current !== null && window.turnstile) {
            window.turnstile.reset(widgetIdRef.current);
          }
        },
        clear: clearWidget,
      }),
      [clearWidget],
    );

    useEffect(() => {
      let mounted = true;
      loadScript()
        .then(() => waitForTurnstile())
        .then(() => {
          if (mounted) renderWidget();
        })
        .catch((error) => {
          if (mounted) setScriptError(error.message);
        });

      return () => {
        mounted = false;
        removeWidget();
      };
    }, [renderWidget, removeWidget]);

    const widgetClassName = `
      ${className}
      ${widgetReady ? 'opacity-100' : 'opacity-50'}
      ${(disabled || loading) && !scriptError ? 'pointer-events-none opacity-60' : ''}
    `.trim();

    return (
      <div className={widgetClassName}>
        <div className="rounded-xl border border-border px-3 py-2 flex items-center justify-between gap-2 bg-surface shadow-sm transition-all">
          {scriptError ? (
            <div className="flex items-center gap-2 px-2 py-1 text-xs font-bold text-status-error bg-status-error/10 rounded-lg border border-status-error/20">
              {t('common.error')}: {scriptError}
            </div>
          ) : null}
          {!widgetReady && !scriptError ? (
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-current border-r-transparent animate-spin" />
          ) : null}
          <div ref={widgetRef} className="min-h-[56px] flex-1" />
          {errorMessage ? (
            <p className="mt-1.5 text-xs font-bold text-status-error leading-none">{errorMessage}</p>
          ) : null}
          {(disabled || loading) && !scriptError ? (
            <div className="flex items-center gap-2 px-2 py-1 text-xs font-bold text-text-muted bg-surface/50 rounded-lg border border-border/50">
              <Loader2 size={12} className="animate-spin" />
              {loading ? t('common.processing') : t('common.loading')}
            </div>
          ) : null}
        </div>
      </div>
    );
  },
);

TurnstileWidget.displayName = 'TurnstileWidget';

export default TurnstileWidget;
