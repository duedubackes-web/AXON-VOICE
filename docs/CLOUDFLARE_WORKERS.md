# AXON VOICE — Workers

Existing target: https://axon-voice.duedubackes.workers.dev/

Use the existing axon-voice Worker, Git repository duedubackes-web/AXON-VOICE, branch feature/local-voice-engine, repository root, no build command, deploy command `npx wrangler@4 deploy`. The root wrangler.jsonc serves web-free as static assets. Review existing Worker bindings and configuration before deploying; do not overwrite an unrelated Worker. Keep the free plan and do not enable paid resources. Verify / and /health.json after deployment. This does not deploy the Node/Piper/FFmpeg backend or enable social OAuth.
