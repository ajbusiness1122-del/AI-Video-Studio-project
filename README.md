# AI Video Studio

A bilingual (Urdu/English) React + Express starter application with a dark premium interface, PWA shell, server-side Runway video task integration, and ElevenLabs text-to-speech integration.

## Important scope notes

This is a deployable integration starter, not a fully tested commercial video editor. The app provides a working UI and server-side API adapters. Provider model availability, request schemas, upload flows, output resolution, voice cloning eligibility, pricing, and language quality depend on your provider account and current plan. Never promise guaranteed 1080p: it is offered only where the selected provider model/account supports it. The current UI defaults to Runway Gen-4 Turbo; verify the model ID and request body against the current Runway API docs before production use.

Image/video input fields currently accept publicly reachable HTTPS URLs. A production version should add authenticated media uploads to object storage, user accounts, database-backed job history, payment/billing, moderation, and a proper editor/timeline.

## Requirements

- Node.js 20+
- Runway Developer API key for video generation
- ElevenLabs API key and a voice ID for speech generation
- Provider credits / billing as required by each provider

## Run locally

1. Extract the ZIP.
2. Open this folder in a computer terminal.
3. Run `npm install`.
4. Copy `.env.example` to `.env` and add API keys there.
5. Run `npm run dev`.
6. Open the local Vite address shown in the terminal.

Do not put secrets in frontend files or commit `.env` to GitHub.

## Deploy with GitHub + Render

1. Upload the contents of this project folder to the root of your GitHub repository (not the ZIP file itself).
2. On Render choose **New → Web Service**, connect the GitHub repository.
3. Build command: `npm install && npm run build`.
4. Start command: `npm start`.
5. Add environment variables in Render: `RUNWAYML_API_SECRET`, `ELEVENLABS_API_KEY`, and optionally `ELEVENLABS_VOICE_ID`.
6. Deploy. Add `APP_ORIGIN` only if you want to restrict allowed browser origins.

## API routes

- `GET /api/health` — checks whether provider keys are configured (does not reveal keys).
- `POST /api/video/generate` — starts a Runway text/image/video generation task.
- `GET /api/video/task/:id` — reads provider task status.
- `POST /api/voice/speak` — generates MP3 speech using ElevenLabs.

## Security and production checklist

- Use a paid production hosting tier if cold starts or job reliability matter.
- Add authentication and per-user quotas before public launch.
- Add a database and object storage for projects and media.
- Add upload validation, file-size limits, malware scanning, and content moderation.
- Keep provider API keys only in server environment variables.
- Use only voices you own or have explicit permission to clone; retain consent records.
- Check provider terms, pricing, supported countries, models, and resolution before enabling paid usage.

## Official docs

- Runway API: https://docs.dev.runwayml.com/api/
- ElevenLabs API: https://elevenlabs.io/docs/overview/intro
- Render Node/Express deploy: https://render.com/docs/deploy-node-express-app
