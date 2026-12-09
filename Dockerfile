FROM node:22-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends postgresql-client ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV NITRO_PRESET=node
ENV HOST=0.0.0.0
ENV PORT=8080
RUN npm run build
EXPOSE 8080
CMD ["node", ".output/server/index.mjs"]
