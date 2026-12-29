import { useEffect, useRef } from "react";

const CHAR_SET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CAPTCHA_LENGTH = 8;
const CANVAS_WIDTH = 280;
const CANVAS_HEIGHT = 90;

export function CaptchaCanvas({ challengeId, onRefresh }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    drawCaptcha();
  }, [challengeId]);

  function drawCaptcha() {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const gradient = ctx.createLinearGradient(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    gradient.addColorStop(0, "#f8fafc");
    gradient.addColorStop(1, "#f1f5f9");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    let answer = "";
    for (let i = 0; i < CAPTCHA_LENGTH; i++) {
      answer += CHAR_SET.charAt(Math.floor(Math.random() * CHAR_SET.length));
    }

    const encoder = new TextEncoder();
    const data = encoder.encode(`${challengeId}:${answer}`);
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      hash = ((hash << 5) - hash + data.charCodeAt(i)) | 0;
    }
    canvas.dataset.answerHash = String(hash);
    canvas.dataset.challengeId = challengeId;

    const charSpacing = CANVAS_WIDTH / (CAPTCHA_LENGTH + 1);
    for (let i = 0; i < CAPTCHA_LENGTH; i++) {
      const char = answer[i];
      const x = charSpacing * (i + 1) + (Math.random() - 0.5) * 20;
      const y = 55 + (Math.random() - 0.5) * 20;
      const rotate = (Math.random() - 0.5) * 0.6;
      const fontSize = 30 + Math.random() * 10;
      const hue = 190 + Math.random() * 60;
      const saturation = 35 + Math.random() * 35;
      const lightness = 25 + Math.random() * 15;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotate);
      ctx.font = `bold ${fontSize}px "Inter", ui-sans-serif, system-ui`;
      ctx.fillStyle = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      ctx.fillText(char, 0, 0);
      ctx.restore();
    }

    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.random() * CANVAS_WIDTH, Math.random() * CANVAS_HEIGHT);
      ctx.lineTo(Math.random() * CANVAS_WIDTH, Math.random() * CANVAS_HEIGHT);
      ctx.strokeStyle = "hsla(200, 30%, 55%, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    for (let i = 0; i < 50; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * CANVAS_WIDTH, Math.random() * CANVAS_HEIGHT, Math.random() * 3, 0, Math.PI * 2);
      ctx.fillStyle = "hsla(200, 25%, 45%, 0.12)";
      ctx.fill();
    }
  }

  function refresh() {
    drawCaptcha();
    if (onRefresh) onRefresh();
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="rounded-xl border border-border bg-surface shadow-sm"
          aria-label="CAPTCHA security image"
          role="img"
          aria-busy="false"
        />
        <button
          type="button"
          onClick={refresh}
          className="absolute top-1 right-2 p-1.5 rounded-lg border border-border bg-surface text-text-muted hover:bg-background hover:text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
          aria-label="Refresh CAPTCHA image"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>
      <p className="text-[11px] font-bold uppercase tracking-widest text-text-muted">
        Enter the characters above
      </p>
    </div>
  );
}
