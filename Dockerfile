FROM node:22-slim AS web_build
WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend ./
RUN npm run build

FROM node:22-slim AS api_deps
WORKDIR /build/backend
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY backend/package*.json ./
RUN npm install --omit=dev

FROM node:22-slim AS app
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0
ENV DB_PATH=/app/data/expenses.db
ENV STATIC_DIR=/app/public

COPY --from=api_deps /build/backend/node_modules ./node_modules
COPY backend/package.json backend/db.js backend/server.js ./
COPY --from=web_build /build/frontend/dist ./public

RUN mkdir -p /app/data && chown -R node:node /app
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
