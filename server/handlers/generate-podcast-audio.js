/**
 * POST /api/ai?action=generate-podcast-audio
 * Generates text-to-speech audio for a podcast script.
 * Body: { podcastId, segments: [{speaker, text}], format, voiceConfig? }
 * Returns: { audioUrl, audioId, durationEstimate, segments: [{speaker, text, audioSegment}] }
 *
 * TTS Provider abstraction: OPENAI_TTS or ELEVENLABS via env var TTS_PROVIDER.
 * API keys never exposed to frontend.
 */
import { getAdminDb } from '../lib/schoolServer.js';
import { createLogger } from '../lib/forge-integrity.js';
import { requireAuth } from '../lib/auth.js';
import { checkAiGuard, aiFailed } from '../lib/aiLimits.js';
import { assertString } from '../lib/validation.js';
import { canAccessFeature } from '../../shared/featureFlags.js';

const log = createLogger('generate-podcast-audio');

const TTS_PROVIDER = process.env.TTS_PROVIDER || 'openai'; // 'openai' | 'elevenlabs'
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
const OPENAI_TTS_MODEL = process.env.OPENAI_TTS_MODEL || 'tts-1';
const OPENAI_TTS_VOICE_A = process.env.OPENAI_TTS_VOICE_A || 'alloy';
const OPENAI_TTS_VOICE_B = process.env.OPENAI_TTS_VOICE_B || 'nova';
const ELEVENLABS_VOICE_A = process.env.ELEVENLABS_VOICE_A || '21m00Tcm4TlvDq8ikWAM';
const ELEVENLABS_VOICE_B = process.env.ELEVENLABS_VOICE_B || 'EXAVITQu4vr4xnSDxMaL';

const MAX_SEGMENT_CHARS = 4000;

function isConfigured() {
  if (TTS_PROVIDER === 'openai') return !!OPENAI_API_KEY;
  if (TTS_PROVIDER === 'elevenlabs') return !!ELEVENLABS_API_KEY;
  return false;
}

async function synthesizeOpenAI(text, voice) {
  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: OPENAI_TTS_MODEL,
      input: text,
      voice,
      response_format: 'mp3',
    }),
  });
  if (!res.ok) {
    const err = await res.text().catch(() => '');
    throw new Error(`OpenAI TTS failed: ${res.status} ${err.slice(0, 200)}`);
  }
  return res.arrayBuffer();
}

async function synthesizeElevenLabs(text, voiceId) {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
    method: 'POST',
    headers: {
      'xi-api-key': ELEVENLABS_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text,
      model_id: 'eleven_multilingual_v2',
      voice_settings: { stability: 0.5, similarity_boost: 0.75 },
    }),
  });
  if (!res.ok) {
    const err = await res.text().catch(() => '');
    throw new Error(`ElevenLabs TTS failed: ${res.status} ${err.slice(0, 200)}`);
  }
  return res.arrayBuffer();
}

async function synthesizeText(text, speaker, format) {
  const voice = format === 'two-host'
    ? (speaker === 'Host A' ? (TTS_PROVIDER === 'openai' ? OPENAI_TTS_VOICE_A : ELEVENLABS_VOICE_A) : (TTS_PROVIDER === 'openai' ? OPENAI_TTS_VOICE_B : ELEVENLABS_VOICE_B))
    : (TTS_PROVIDER === 'openai' ? OPENAI_TTS_VOICE_A : ELEVENLABS_VOICE_A);

  if (TTS_PROVIDER === 'openai') {
    return synthesizeOpenAI(text, voice);
  }
  return synthesizeElevenLabs(text, voice);
}

function arrayBufferToBase64(buf) {
  let binary = '';
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export default requireAuth(async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!checkAiGuard(req, res, 'generate-podcast-audio')) return;

  const user = req.user;
  if (!user) return;

  // Feature flag enforcement: only admins and testers can access podcasts
  const db = await getAdminDb();
  const userSnap = await db.collection("users").doc(user.uid).get();
  if (!userSnap.exists) {
    return res.status(404).json({ error: "User not found." });
  }
  const userData = userSnap.data() || {};
  if (!canAccessFeature(userData, "podcasts")) {
    return res.status(403).json({ error: "Feature not available." });
  }

  try {
    const { podcastId, segments, format } = req.body || {};

    assertString(podcastId, 'podcastId', { max: 128 });
    if (!Array.isArray(segments) || segments.length === 0) {
      return res.status(400).json({ error: 'Invalid segments array.' });
    }
    if (format !== undefined) assertString(format, 'format', { max: 20 });

    if (!isConfigured()) {
      return res.status(503).json(aiFailed('TTS provider is not configured. Please try again later.'));
    }

    const db = await getAdminDb();

    // Verify podcast exists and belongs to user
    const podcastSnap = await db.collection('podcasts').doc(podcastId).get();
    if (!podcastSnap.exists) {
      return res.status(404).json({ error: 'Podcast not found.' });
    }
    const podcastData = podcastSnap.data() || {};
    if (podcastData.userId !== req.user.uid) {
      return res.status(403).json({ error: 'You do not own this podcast.' });
    }

    // Split long segments and synthesize each
    const audioSegments = [];
    let totalMs = 0;

    for (const seg of segments) {
      const speaker = seg.speaker || 'Host A';
      const text = seg.text || '';
      if (!text.trim()) continue;

      // Split long text into chunks
      const chunks = [];
      let remaining = text;
      while (remaining.length > MAX_SEGMENT_CHARS) {
        const splitAt = remaining.lastIndexOf('.', MAX_SEGMENT_CHARS);
        const cut = splitAt > 0 ? splitAt + 1 : MAX_SEGMENT_CHARS;
        chunks.push(remaining.slice(0, cut));
        remaining = remaining.slice(cut);
      }
      if (remaining.trim()) chunks.push(remaining);

      const chunkBuffers = [];
      for (const chunk of chunks) {
        const buf = await synthesizeText(chunk, speaker, format);
        chunkBuffers.push(buf);
      }

      // Combine chunks for this segment
      const totalLength = chunkBuffers.reduce((sum, b) => sum + b.byteLength, 0);
      const combined = new Uint8Array(totalLength);
      let offset = 0;
      for (const b of chunkBuffers) {
        combined.set(new Uint8Array(b), offset);
        offset += b.byteLength;
      }

      const b64 = arrayBufferToBase64(combined);
      // Rough duration estimate: ~150 chars per minute of speech at normal pace
      const estMs = Math.round((text.length / 150) * 60 * 1000);
      totalMs += estMs;

      audioSegments.push({
        speaker,
        text,
        audioBase64: b64,
        durationMs: estMs,
      });
    }

    // Store audio reference in Firestore (only metadata, not base64)
    const audioId = `audio_${Date.now()}`;
    const now = new Date().toISOString();
    await db.collection('podcasts').doc(podcastId).update({
      audioId,
      audioSegments: audioSegments.map((s, i) => ({
        index: i,
        speaker: s.speaker,
        durationMs: s.durationMs,
        hasAudio: true,
      })),
      audioGeneratedAt: now,
      updatedAt: now,
      status: 'audio_ready',
    });

    return res.status(200).json({
      ok: true,
      audioId,
      podcastId,
      durationEstimate: Math.round(totalMs / 1000),
      segments: audioSegments,
      provider: TTS_PROVIDER,
      configured: true,
    });
  } catch (error) {
    log.error('Podcast audio generation failed', { message: error.message });
    return res.status(500).json(aiFailed('Failed to generate audio. Please try again.'));
  }
});
