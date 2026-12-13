# AXON VOICE — Cloudflare + Supabase deployment design

## Target topology

- **Cloudflare Workers Static Assets:** serve the web interface, HTTPS entry point, edge routing and lightweight request checks.
- **Supabase Auth:** individual user sign-in and session tokens.
- **Supabase Postgres:** projects, asset metadata, render-job records, campaigns and revisions, protected by RLS.
- **Supabase Storage:** private user media under `<auth.uid()>/...`, never public by default.
- **AXON render engine:** the existing Node.js + FFmpeg renderer remains a separate compatible runtime or local engine. It is not deployed as a normal Cloudflare Worker.

## Why the renderer stays separate

The current Node server uses FFmpeg through child-process execution and stores durable jobs/files on disk. Cloudflare Workers provide a serverless runtime, not a general-purpose Linux host. The Node compatibility documentation lists `node:child_process` among non-functional stub modules, so the existing FFmpeg process cannot simply be moved into a Worker. A Worker can still serve the interface and proxy authenticated API requests to Supabase or a compatible render service.

Reference: [Cloudflare Node.js compatibility](https://developers.cloudflare.com/workers/runtime-apis/nodejs/).

## Free-first guardrails

- Keep Cloudflare and Supabase organizations on their Free plans.
- Do not enable paid bindings, paid AI providers, GPU services, custom paid add-ons, or paid subscriptions.
- Do not create a new Supabase project until the existing project is identified.
- Do not use the Supabase service-role/secret key in browser code.
- Do not put Cloudflare tokens, Supabase secrets, social tokens or provider API keys in Git.
- Set request and upload limits; display quota status before long-running work.
- Stop or reject new work when a free quota is exhausted rather than silently upgrading.

Cloudflare Workers Free currently documents a daily request quota and a 10 ms CPU limit per request; check the live limits before enabling features that may increase usage. Reference: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/).

## Deployment status

The public Worker currently responds, but the repository's health probe detects that it serves an older page instead of the current AXON workspace. No new deployment has been made from this branch. The current full workspace is a Node/FFmpeg application; serving only its static files would leave its API endpoints unavailable. Deployment must wait until the authenticated Supabase API adapter and Cloudflare routing are implemented together.

## Next implementation sequence

1. Confirm which Supabase project belongs to AXON VOICE.
2. Resume the Free project only after the owner confirms it is the correct project.
3. Apply and verify the RLS/storage migration.
4. Deploy the authenticated Supabase Edge Function API using JWT verification and user-scoped queries.
5. Connect the browser UI to Supabase Auth and the Edge Function; preserve a local/offline mode.
6. Add the Cloudflare Worker static-assets configuration and API proxy.
7. Keep the FFmpeg render engine local or on a separately approved compatible host.
8. Verify sign-in, two-user isolation, uploads, project CRUD, campaigns, and the public health endpoint before changing the live Worker.
