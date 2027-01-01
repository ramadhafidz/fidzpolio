# Generate the published chat catalog from content YAML inside the build,
# so a plain `docker compose up --build` on fidzhome needs no prior step.
FROM node:24-alpine AS catalog
WORKDIR /app
COPY package*.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund && npm cache clean --force
COPY content/ ./content/
COPY public/ ./public/
COPY scripts/content.mjs ./scripts/content.mjs
COPY src/data/ ./src/data/
RUN node --experimental-strip-types scripts/content.mjs catalog

FROM node:24-alpine
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force && mkdir /data && chown node:node /data
WORKDIR /app/backend
COPY --from=catalog /app/build/chat-catalog.json /app/chat-catalog.json
COPY src/data/chat.ts /app/src/data/chat.ts
COPY backend/*.ts ./
USER node
ENV CHAT_CATALOG_FILE=/app/chat-catalog.json LISTEN_HOST=0.0.0.0 DB_PATH=/data/chat.sqlite
CMD ["node", "server.ts"]
