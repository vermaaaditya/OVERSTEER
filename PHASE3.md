# Frostpeak progression

Every completed stage contributes to the current daily goal. Its UTC day is fixed when the run begins. The difficulty cycle is seven days. The device stores the ten best times, last result, daily wins and cumulative clean and total finish counts under oversteer:frostpeak:career1. The previous Frostpeak best, if present, seeds the device ranking.

The Results tab shares plain text and the deployed game URL using the OS share sheet, clipboard or a selectable text fallback. Scores stay local until the player chooses World, supplies an alias and selects Post time. No input history, ghost data or settings are submitted.

## Optional world board

The Node function at api/leaderboard.js needs a Redis REST database. In the Vercel project's server-side environment, set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN, or KV_REST_API_URL and KV_REST_API_TOKEN. Use the write-capable token without a VITE_ prefix. Redeploy to load the settings. Offline builds and projects without credentials keep their complete device leaderboard.

Each alias keeps its best time. The server checks types and bounds, retains the fastest 100 aliases and displays the top ten. It does not verify player identity or replay the physics, so the world board is for casual, player-reported times. Consider replay verification, moderation and rate limits before a competitive event.
