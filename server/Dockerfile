FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

COPY tsconfig.json prisma.config.ts ./
COPY src ./src
COPY migrations ./migrations

RUN npx tsc --noEmit

EXPOSE 5000

CMD ["npx", "tsx", "src/server.ts"]