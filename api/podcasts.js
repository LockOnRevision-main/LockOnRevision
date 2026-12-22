import { createLogger } from './_lib/forge-integrity.js';
import { requireAuth } from './_lib/auth.js';

const log = createLogger('podcasts');

const PODCASTS = [
  {
    id: 'pod-1',
    title: 'Revision Techniques That Stick',
    description: 'Proven active recall and spaced repetition strategies for exam prep.',
    duration: '24:12',
    cover: '/assets/podcasts/pod-1.jpg',
    audioUrl: '/assets/podcasts/pod-1.mp3',
    publishedAt: '2026-11-10T08:00:00Z',
  },
  {
    id: 'pod-2',
    title: 'Mastering Active Recall',
    description: 'How to use flashcards and self-testing to lock knowledge in long-term memory.',
    duration: '18:45',
    cover: '/assets/podcasts/pod-2.jpg',
    audioUrl: '/assets/podcasts/pod-2.mp3',
    publishedAt: '2026-11-17T08:00:00Z',
  },
  {
    id: 'pod-3',
    title: 'Spaced Repetition Explained',
    description: 'The science behind reviewing material at increasing intervals.',
    duration: '21:30',
    cover: '/assets/podcasts/pod-3.jpg',
    audioUrl: '/assets/podcasts/pod-3.mp3',
    publishedAt: '2026-11-24T08:00:00Z',
  },
];

export default requireAuth(async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    return res.status(200).json({
      podcasts: PODCASTS,
      count: PODCASTS.length,
    });
  } catch (error) {
    log.error('Failed to fetch podcasts', error);
    return res.status(500).json({ error: 'Failed to load podcasts' });
  }
});
