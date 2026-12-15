import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.APP_ORIGIN ? process.env.APP_ORIGIN.split(',') : true }));
app.use(express.json({ limit: '2mb' }));
app.use(morgan('tiny'));
app.use('/api/', rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false }));

const RUNWAY_BASE = 'https://api.dev.runwayml.com/v1';
const RUNWAY_VERSION = '2024-11-06';
function runwayHeaders() {
  if (!process.env.RUNWAYML_API_SECRET) throw new Error('Runway API key is not configured on the server.');
  return { Authorization: `Bearer ${process.env.RUNWAYML_API_SECRET}`, 'Content-Type': 'application/json', 'X-Runway-Version': RUNWAY_VERSION };
}
async function runwayPost(endpoint, body) {
  const r = await fetch(`${RUNWAY_BASE}/${endpoint}`, { method: 'POST', headers: runwayHeaders(), body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data?.error || data?.message || `Runway request failed (${r.status})`);
  return data;
}

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'AI Video Studio', integrations: { runway: Boolean(process.env.RUNWAYML_API_SECRET), elevenlabs: Boolean(process.env.ELEVENLABS_API_KEY) } }));

app.post('/api/video/generate', async (req, res) => {
  try {
    const { mode = 'text', prompt, imageUrl, videoUrl, model = 'gen4_turbo', ratio = '16:9', duration = 5 } = req.body || {};
    if (!prompt?.trim()) return res.status(400).json({ error: 'Please enter a prompt.' });
    if (!Number.isInteger(Number(duration)) || Number(duration) < 2 || Number(duration) > 10) return res.status(400).json({ error: 'Duration must be between 2 and 10 seconds for this starter workflow.' });
    let endpoint, body;
    if (mode === 'image') {
      if (!imageUrl || !/^https:\/\//i.test(imageUrl)) return res.status(400).json({ error: 'Image-to-video needs a publicly reachable HTTPS image URL.' });
      endpoint = 'image_to_video'; body = { model, promptText: prompt, promptImage: imageUrl, duration: Number(duration), ratio };
    } else if (mode === 'video') {
      if (!videoUrl || !/^https:\/\//i.test(videoUrl)) return res.status(400).json({ error: 'Video-to-video needs a publicly reachable HTTPS video URL.' });
      endpoint = 'video_to_video'; body = { model, promptText: prompt, videoUri: videoUrl, duration: Number(duration), ratio };
    } else {
      endpoint = 'text_to_video'; body = { model, promptText: prompt, duration: Number(duration), ratio };
    }
    const task = await runwayPost(endpoint, body);
    res.json({ ok: true, provider: 'Runway', task });
  } catch (e) { res.status(502).json({ error: e.message }); }
});

app.get('/api/video/task/:id', async (req, res) => {
  try {
    const r = await fetch(`${RUNWAY_BASE}/tasks/${encodeURIComponent(req.params.id)}`, { headers: runwayHeaders() });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return res.status(r.status).json({ error: data?.error || data?.message || 'Could not read task status.' });
    res.json(data);
  } catch (e) { res.status(502).json({ error: e.message }); }
});

app.post('/api/voice/speak', async (req, res) => {
  try {
    if (!process.env.ELEVENLABS_API_KEY) return res.status(503).json({ error: 'ElevenLabs API key is not configured on the server.' });
    const { text, voiceId = process.env.ELEVENLABS_VOICE_ID, modelId = 'eleven_multilingual_v2' } = req.body || {};
    if (!text?.trim()) return res.status(400).json({ error: 'Please enter text to speak.' });
    if (!voiceId) return res.status(400).json({ error: 'Set a voice ID in the app or ELEVENLABS_VOICE_ID on the server.' });
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
      method: 'POST', headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: modelId, output_format: 'mp3_44100_128', voice_settings: { stability: 0.5, similarity_boost: 0.75 } })
    });
    if (!r.ok) { const message = await r.text(); return res.status(r.status).json({ error: message || 'Voice generation failed.' }); }
    res.setHeader('Content-Type', 'audio/mpeg'); res.setHeader('Content-Disposition', 'attachment; filename="ai-voice.mp3"');
    const bytes = Buffer.from(await r.arrayBuffer()); res.send(bytes);
  } catch (e) { res.status(502).json({ error: e.message }); }
});

// Serve built frontend in production.
app.use(express.static(path.join(root, 'dist')));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(root, 'dist', 'index.html'), err => { if (err) res.status(404).send('Build the frontend first with npm run build.'); });
});
const port = process.env.PORT || 10000;
app.listen(port, '0.0.0.0', () => console.log(`AI Video Studio running on ${port}`));
