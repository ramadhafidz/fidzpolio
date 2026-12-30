FROM node:24-alpine
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force && mkdir /data && chown node:node /data
WORKDIR /app/backend
COPY content/projects/ /app/content/projects/
COPY src/data/ /app/src/data/
COPY backend/*.ts ./
USER node
ENV LISTEN_HOST=0.0.0.0 DB_PATH=/data/chat.sqlite
CMD ["node", "server.ts"]
