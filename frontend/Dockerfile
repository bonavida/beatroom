# Development image: compose.yaml mounts the source code on top of it.
FROM node:22-alpine

RUN npm install --global pnpm@12.31.0

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
CMD ["pnpm", "dev", "--host", "0.0.0.0"]
