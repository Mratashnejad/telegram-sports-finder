# Telegram Sports Finder — v0.2.0

A dependency-free Node.js 22 dashboard for research into public Telegram sports channels. Persian interface with Persian and English keywords, strict membership > 15,000, language filters, single-keyword pagination, bounded batch discovery (10 terms per run), keyword attribution, unique-channel merging, optional public-preview checks, and CSV/JSON export. No Telegram login, no private channels, no messaging, no database.

## Run locally

Node.js 22 is required. `npm start` serves the dashboard on `http://127.0.0.1:3000` (override `PORT` if needed). No install or package download is required. `npm test` runs automated tests with mocked upstream responses and sample HTML. Local access is loopback-only.

## Deploy on Vercel

Use a new project and a hosting plan compatible with your usage. Configure `APP_ACCESS_KEY` as a strong random secret in both Preview and Production environments. Do not put secrets in GitHub. The hosted APIs fail closed without a configured key. The UI requests the key for API access. No existing project is modified. Git-based deployment requires an authorized repository and team. The free Vercel Hobby plan is for personal, non-commercial use only. Verify current hosting terms before deployment.

## Data quality and limits

- Discovery is through TGDirectory, not an exhaustive Telegram search. Membership and initial activity statistics are provider-reported and may be stale. The live provider response schema has not been verified in this environment because external DNS is unavailable.
- Initial daily-likely status means at least seven posts per week, a last post within 24 hours, and a stats update within 48 hours; it is not proof of daily posting.
- Optional verification requests the channel's public `t.me/s/username` preview. The parser requires matching channel handles and explicit post timestamps. It checks the seven preceding complete UTC calendar days; a missing date remains unknown because public previews are limited. Ads are evaluated from available post text and links using deterministic keyword patterns. No matches in a sample do not prove a channel is ad-free. Image/video ads, obfuscated links, inaccessible previews and older posts may be missed. No post bodies are stored or exported. Review results manually when needed.
- Provider requests are bounded, cached best-effort, and stop on rate limits. Batch discovery processes at most 10 terms per run, one page per term. Bulk preview verification is capped at 10 visible channels per run. No bypass, unlimited background crawler, or paid requests. Respect applicable provider and Telegram terms; pause if rate limited.
- Automated tests cover membership filtering, activity calculations, sample date handling, betting patterns, CSV escaping and mocked API behavior. Live network integration and actual Vercel deployment remain unverified. Local static HTTP response and API validation have been smoke-tested.

Provider documentation: https://telegramchannels.io/developers

## General search (v0.5)
The search now queries the documented tgden REST catalog for any topic, in any supported script. Each page scans up to 30 indexed records, applies the public-channel, >15,000 subscriber and selected language filters, and returns the raw count separately. A maximum of 34 pages is available. Indexed counts and average posts/day are estimates; public Telegram previews remain an optional separate audit. No Telegram user credentials are required. The index does not cover all Telegram channels. Provider docs: https://glama.ai/mcp/servers/JustJuice55/tgden-api
