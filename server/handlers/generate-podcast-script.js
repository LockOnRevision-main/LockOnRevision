/**
 * POST /api/ai?action=generate-podcast-script
 * Generates a structured podcast script from study material using Gemini.
 * Body: { sourceText, sourceTitle, subject, topic, format, duration, difficulty, language, grade, preferredLanguage }
 * Returns: { podcastId?, title, description, subject, topic, language, durationEstimate, segments: [{speaker, text}] }
 */
import { GoogleGenAI } from '@google/genai';
import { createLogger, withTimeout, retry } from '../lib/forge-integrity.js';
import { requireAuth } from '../lib/auth.js';
import { checkAiGuard, geminiUnavailable, aiFailed } from '../lib/aiLimits.js';
import { assertString, assertEnum } from '../lib/validation.js';
import { getAdminDb } from '../lib/schoolServer.js';
import { canAccessFeature } from '../../shared/featureFlags.js';

const log = createLogger('generate-podcast-script');

let googleAI;
let geminiModel;
let initError = null;

try {
  const key = process.env.GEMINI_API_KEY;
  geminiModel = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
  if (!key) {
    initError = 'GEMINI_API_KEY not set';
    log.warn(initError);
  } else {
    googleAI = new GoogleGenAI({ apiKey: key });
    log.info('Gemini initialized', { model: geminiModel });
  }
} catch (e) {
  initError = e.message;
  log.error('Init error', e);
}

function isConfigured() { return !!googleAI; }

const FORMATS = ['single', 'two-host'];
const DURATIONS = ['3', '5', '10', '15'];
const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];
const LANGUAGES = ['en', 'hi', 'kn'];

function parseGeminiJson(text) {
  const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
  try { return JSON.parse(cleaned); } catch {
    const m = text.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    throw new Error('Failed to parse Gemini JSON');
  }
}

function validatePodcastScript(data) {
  if (!data || typeof data !== 'object') throw new Error('Invalid response object');
  if (!data.title || typeof data.title !== 'string') throw new Error('Missing title');
  if (!data.description || typeof data.description !== 'string') throw new Error('Missing description');
  if (!data.subject || typeof data.subject !== 'string') throw new Error('Missing subject');
  if (!data.topic || typeof data.topic !== 'string') throw new Error('Missing topic');
  if (!data.language || typeof data.language !== 'string') throw new Error('Missing language');
  if (!Array.isArray(data.segments) || data.segments.length === 0) throw new Error('Missing segments');
  for (const seg of data.segments) {
    if (!seg.speaker || typeof seg.speaker !== 'string') throw new Error('Segment missing speaker');
    if (!seg.text || typeof seg.text !== 'string' || seg.text.trim().length === 0) throw new Error('Segment missing text');
  }
  return data;
}

export default requireAuth(async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!checkAiGuard(req, res, 'generate-podcast-script')) return;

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
    const {
      sourceText, sourceTitle, subject, topic, format, duration,
      difficulty, language, grade, preferredLanguage,
    } = req.body || {};

    assertString(sourceText, 'sourceText', { max: 80000 });
    if (sourceTitle !== undefined) assertString(sourceTitle, 'sourceTitle', { max: 200 });
    assertString(subject, 'subject', { max: 100 });
    assertString(topic, 'topic', { max: 100 });
    assertEnum(format, 'format', FORMATS);
    assertEnum(duration, 'duration', DURATIONS);
    assertEnum(difficulty, 'difficulty', DIFFICULTIES);
    assertEnum(language, 'language', LANGUAGES);
    if (grade !== undefined) assertString(grade, 'grade', { max: 50 });

    if (!isConfigured()) {
      return res.status(503).json(geminiUnavailable());
    }

    const lang = preferredLanguage || 'en';
    const formatLabel = format === 'two-host' ? 'two-host educational conversation' : 'single narrator';
    const langNames = { en: 'English', hi: 'Hindi', kn: 'Kannada' };
    const durationMinutes = Number(duration);

    const prompt = `You are an expert educational podcast producer for LockOnRevision, an AI-powered revision platform. Create a podcast script for a student.

STUDY MATERIAL:
Title: ${sourceTitle || 'Untitled'}
Subject: ${subject}
Topic: ${topic}
Grade: ${grade || 'Not specified'}
Language: ${langNames[language] || language}
Format: ${formatLabel}
Duration: ${durationMinutes} minutes
Difficulty: ${difficulty}

SOURCE MATERIAL:
${sourceText}

REQUIREMENTS:
1. Create an engaging, educational podcast script that explains concepts from the source material accurately.
2. Use language appropriate for the selected grade level.
3. Explain difficult terms clearly.
4. Include relevant examples.
5. Create engaging explanations that keep the student interested.
6. Include short knowledge-check questions.
7. End with a recap of important concepts.
8. Respond ONLY in the language: ${langNames[language] || language}.

FORMAT SPECIFICS:
- Single narrator: One host explains the material throughout.
- Two-host: Host A (main presenter) and Host B (curious student who asks questions and requests simpler explanations).

Return ONLY valid JSON (no markdown, no code fences):
{
  "title": "engaging podcast title",
  "description": "brief description of what the podcast covers",
  "subject": "${subject}",
  "topic": "${topic}",
  "language": "${language}",
  "durationEstimate": ${durationMinutes},
  "segments": [
    {"speaker": "Host A", "text": "opening segment text"},
    {"speaker": "Host B", "text": "question or response text"}
  ]
}

IMPORTANT: Only use facts from the provided source material. If information is not in the source, clearly mark it as general explanation, not source fact. Do not invent details.`;

    const result = await withTimeout(
      retry(() => googleAI.models.generateContent({ model: geminiModel, contents: prompt }), { logger: log }),
      60000
    );
    const text = result.text;
    if (!text || !text.trim()) throw new Error('Gemini returned empty response');
    log.info('Gemini podcast script received', { length: text.length });

    const parsed = parseGeminiJson(text);
    const validated = validatePodcastScript(parsed);

    return res.status(200).json({
      ok: true,
      title: validated.title,
      description: validated.description,
      subject: validated.subject,
      topic: validated.topic,
      language: validated.language,
      durationEstimate: validated.durationEstimate,
      segments: validated.segments,
      provider: 'Google Gemini',
      model: geminiModel,
      configured: true,
    });
  } catch (error) {
    log.error('Podcast script generation failed', { message: error.message });
    const msg = error.message || 'Failed to generate podcast script';
    if (/Gemini API is not configured/.test(msg)) {
      return res.status(503).json(geminiUnavailable());
    }
    return res.status(500).json(aiFailed('Failed to generate podcast script. Please try again.'));
  }
});
