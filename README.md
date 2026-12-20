# MusicFlow Media API

A separately deployed API service adapted from [universalDownloader](https://github.com/milancodess/universalDownloader). This fork is maintained for MusicFlow and deliberately excludes Spotify.

## Supported platform routes

Each route accepts `GET /api/{platform}/download?url={encoded-url}` and requires an `Authorization: Bearer {DOWNLOADER_API_KEY}` header.

- Bluesky, CapCut, Dailymotion, Douyin, Kuaishou, LinkedIn
- Facebook and Instagram (`meta`)
- Pinterest, Reddit, Snapchat, SoundCloud, Terabox, Threads
- TikTok, Tumblr, X/Twitter, YouTube

## Required environment

- `DOWNLOADER_API_KEY`: random secret of at least 32 characters. Required for every API route.
- `ALLOWED_ORIGINS`: comma-separated browser origins allowed by CORS. MusicFlow should call this API server-side, not from the browser.
- `VIDSSAVE_AUTH`: optional provider credential for YouTube resolution.
- `URLMP4_TOKEN` and `URLMP4_HASH`: optional provider credentials for SoundCloud resolution.

Do not commit secrets. Provider credentials previously embedded in the upstream source have been removed from this fork; rotate them with their respective providers if you control those credentials.

## Security controls

- Bearer-key authentication on all `/api/*` routes.
- Per-instance request throttling (30 requests per 15 minutes per client IP).
- HTTPS-only input URLs, URL length limits, rejection of local/private hostnames, and platform-specific host allowlists.
- Generic server error responses; request logs do not include query strings.
- Spotify route and implementation removed.

The in-memory limiter is a best-effort per-instance control on serverless infrastructure, not a globally shared quota. Use a managed rate-limit store before exposing this API to untrusted clients at scale.

## Run locally

```bash
npm install
DOWNLOADER_API_KEY='replace-with-a-long-random-secret' npm start
```

Example:

```bash
curl -H 'Authorization: Bearer YOUR_KEY' \
  'http://localhost:3000/api/youtube/download?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DVIDEO_ID'
```

## Deployment

Deploy as a separate Vercel project from this repository. Set the environment variables above in Vercel Project Settings. Keep `DOWNLOADER_API_KEY` server-side; MusicFlow must proxy requests through a server route and must never expose this value in a `NEXT_PUBLIC_*` variable.
