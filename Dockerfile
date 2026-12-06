# FIXED Dockerfile — drop-in replacement for the repo's Dockerfile.
# Two changes vs the original, both about the better-sqlite3 native binding
# that killed the Portainer deploy at commit 5194454 (see FIX.md):
#
# 1. Pin the base image to an exact Node version (was: node:24-bookworm-slim,
#    a floating tag). A floating tag lets the base image move under a cached
#    `npm install` layer, which can strand a native binding built for a
#    different Node.
# 2. `npm ci` instead of `npm install` (the lockfile is in sync — verified),
#    and a smoke test right after the native rebuild: if the binding is not
#    there, the Docker build fails HERE with a clear message instead of
#    dying later, cryptically, inside `npm run build` at page-data
#    collection for /api/orderflow/absorption.
#
# Everything else is identical to the original Dockerfile.

FROM node:24.22.1-bookworm-slim

WORKDIR /app

RUN apt-get update && apt-get install -y python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci

COPY . .

RUN npm rebuild better-sqlite3 --build-from-source \
    && test -f node_modules/better-sqlite3/build/Release/better_sqlite3.node \
    && node -e "require('better-sqlite3'); console.log('better-sqlite3 binding OK')"
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["npm", "start"]
