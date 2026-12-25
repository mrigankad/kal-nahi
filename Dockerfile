# The whole app in one box: docker run -p 3040:3040 -e SARVAM_API_KEY=... ghcr.io/mrigankad/kal-nahi
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN BUILD_FOR=box npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3040 HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
USER node
EXPOSE 3040
CMD ["node", "server.js"]
