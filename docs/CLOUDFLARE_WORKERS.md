# AXON VOICE — Cloudflare Workers

Target: https://axon-voice.duedubackes.workers.dev/

## Safe deployment path

The repository now includes a **manual-only** GitHub Actions workflow:
`.github/workflows/cloudflare-workers.yml`. It does not deploy on every commit.

Before running it:

1. In Cloudflare, create an account API token for the existing Worker only. Prefer the **Workers Editor** role scoped to the individual Worker `axon-voice`; Cloudflare documents this as sufficient to deploy an existing Worker. If the dashboard only offers the legacy permission template, use **Edit Cloudflare Workers** and restrict the account/resource scope as tightly as possible. Do not grant billing permissions and do not use the Global API Key. [Cloudflare permission guide](https://developers.cloudflare.com/workers/authorization/).
2. In GitHub, open **Settings → Secrets and variables → Actions → New repository secret**.
3. Add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Never paste either value into chat, source files, issues, or commits.
4. Open **Actions → Deploy AXON to Cloudflare Workers → Run workflow** and choose `feature/local-voice-engine`.
5. Wait for the deployment and public health verification to finish.

The workflow validates the static assets, deploys the Worker configured by the root `wrangler.jsonc`, and checks both `/` and `/health.json`. It will stop if either secret is missing. It does not create a paid plan, database, GPU, or other paid resource. Keep the Cloudflare account on its Free plan and review any Cloudflare confirmation screen before approving.

## Current architecture and limits

The root `wrangler.jsonc` serves `web-free/` as static assets. This deployment does **not** deploy the Node/Piper/FFmpeg backend, enable generative AI, or configure social OAuth / automatic publishing. The neural Piper proof runs in CI; it is not yet a public hosted voice service.

Do not overwrite an unrelated Worker. Confirm the Worker name is `axon-voice` before deployment. Do not add billing, paid bindings, or paid products without explicit approval.
