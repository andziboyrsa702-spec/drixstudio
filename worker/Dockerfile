FROM node:20-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg fonts-dejavu-core ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY worker/package*.json ./
RUN npm install
COPY worker/tsconfig.json ./
COPY worker/src ./src
RUN npm run build && npm prune --omit=dev

ENV NODE_ENV=production
ENV PORT=8080 WORKER_HEALTH_PORT=8080
EXPOSE 8080
USER node
CMD ["npm", "start"]
