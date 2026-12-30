FROM node:24-alpine
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force && mkdir /data && chown node:node /data
WORKDIR /app/backend
COPY build/chat-catalog.json /app/chat-catalog.json
COPY src/data/chat.ts /app/src/data/chat.ts
COPY backend/*.ts ./
USER node
ENV CHAT_CATALOG_FILE=/app/chat-catalog.json LISTEN_HOST=0.0.0.0 DB_PATH=/data/chat.sqlite
CMD ["node", "server.ts"]
