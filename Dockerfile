# 화면을 빌드하고, 백엔드 한 곳에서 화면과 API 를 함께 켠다.
FROM node:24-slim AS screen
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY backend/package.json backend/package-lock.json backend/
RUN npm --prefix backend ci --omit=dev
COPY . .
COPY --from=screen /app/dist dist
ENV NODE_ENV=production
CMD ["node", "backend/dev/deploy.ts"]
