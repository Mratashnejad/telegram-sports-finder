# Telegram Finder

Dependency-free Node.js dashboard for public Telegram channel research, with a Persian interface, language filters, a strict subscriber threshold above 15,000, deduplicated results, and CSV/JSON export.

## Search

- Any keyword can be searched; broad sports and film searches expand to related terms. Persian discovery also uses English terms to find channels described in English by the index. The selected channel-language filter applies to every query.
- Each query advances through its available catalog pages, including pages where every record is filtered out. Requests are sequential and can be stopped between pages, then resumed.
- The interface reports scanned records, unique eligible channels, and records excluded by subscriber count or language. Record counts may include the same channel encountered across multiple queries.
- Each query is bounded to 34 pages of 30 records. If the reported total exceeds that bound, the result is explicitly marked incomplete.
- Results and the next query/page are checkpointed in the current tab's session storage. Refresh restores them; enter the access key again and select Continue. Access keys and Telegram post bodies are never saved in the checkpoint. Storage being unavailable does not prevent searching.

## Run locally

Use Node.js 22. `npm start` serves the dashboard on `http://127.0.0.1:3000`; `PORT` overrides the port. No dependency installation is required. `npm test` runs the test suite. The local server listens on loopback only.

## Hosted access

Configure `APP_ACCESS_KEY` in hosting. Hosted API requests fail closed without it. The interface sends the supplied key in a request header. Do not commit access keys. The existing project is deployed from its GitHub main branch to Vercel.

## Data quality

Discovery uses the public tgden catalog, not an exhaustive Telegram search. Subscriber counts, category assignments, language labels and average posting rates are provider estimates and may be stale or incorrect. Search matches require manual relevance review.

Average posts per day does not establish recent activity or posting on every day. Optional verification inspects the public `t.me/s/username` preview and requires matching handles and post timestamps. It looks for posts in each of the seven preceding complete UTC calendar days; missing dates remain unknown because previews are limited.

Betting detection uses deterministic text and link patterns. A sample without detected signals does not establish that the channel has no betting advertisements. Image/video advertisements and older posts may be missed. Bulk verification processes up to ten previously unchecked visible channels; subsequent batches advance to unchecked channels. Individual row actions can repeat a check.

Rate limits stop the scan; existing results and the pending page are retained. A resumed request does not bypass provider limits.

## Verification

The automated suite covers strict member and language filtering, exclusion counts, pagination past empty filtered pages, bilingual query expansion, preview date windows, betting patterns, CSV escaping and access validation. Live browser checks verified authenticated sports and film searches and checkpoint recovery after refresh. Actual result counts change with the provider's catalog.
