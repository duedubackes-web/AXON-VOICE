FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv ffmpeg fonts-dejavu-core ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --chown=node:node . .
RUN mkdir -p /app/models /app/data /app/.venv && chown node:node /app/models /app/data /app/.venv
USER node
RUN python3 -m venv /app/.venv && /app/.venv/bin/python -m pip install --no-cache-dir piper-tts==1.3.0
RUN cd /app/models && /app/.venv/bin/python -m piper.download_voices pt_BR-faber-medium
ENV HOST=0.0.0.0 PORT=3000 AXON_DATA_DIR=/app/data AXON_PIPER_PYTHON=/app/.venv/bin/python AXON_PIPER_MODEL=/app/models/pt_BR-faber-medium.onnx
EXPOSE 3000
VOLUME ["/app/data"]
CMD ["node","server.js"]
