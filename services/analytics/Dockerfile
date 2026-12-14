# Build from the repo root: docker build -f services/analytics/Dockerfile .

# Stage 1: install everything and compile TypeScript
FROM node:22-alpine AS build
# The Prisma CLI (used for migrations) needs OpenSSL
RUN apk add --no-cache openssl
WORKDIR /app
# Copy package files first, so Docker can cache the npm ci layer
COPY package.json package-lock.json ./
COPY services/api/package.json services/api/
COPY services/analytics/package.json services/analytics/
RUN npm ci
COPY prisma.config.ts ./
COPY prisma prisma
RUN npx prisma generate
COPY tsconfig.base.json ./
COPY services/analytics services/analytics
RUN npm run build -w services/analytics

# Stage 2: only what is needed to run
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY services/api/package.json services/api/
COPY services/analytics/package.json services/analytics/
RUN npm ci --omit=dev -w services/analytics && npm cache clean --force
# The generated Prisma client is not part of npm ci, so copy it from stage 1
COPY --from=build /app/node_modules/.prisma node_modules/.prisma
COPY --from=build /app/services/analytics/dist services/analytics/dist
# Do not run as root
USER node
EXPOSE 4001
CMD ["node", "services/analytics/dist/index.js"]
