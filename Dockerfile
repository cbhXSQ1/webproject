# ---- 后端构建阶段 ----
FROM node:20-alpine AS backend-builder
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build

# ---- 后端运行阶段 ----
FROM node:20-alpine AS backend
WORKDIR /app
COPY --from=backend-builder /app/backend/package*.json ./
COPY --from=backend-builder /app/backend/bootstrap.js ./
COPY --from=backend-builder /app/backend/seed.js ./
COPY --from=backend-builder /app/backend/dist ./dist
RUN npm ci --omit=dev
RUN mkdir -p uploads/tmp
EXPOSE 7001
CMD ["node", "bootstrap.js"]


# ---- 前端构建阶段 ----
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
ARG BACKEND_URL=http://backend:7001
ENV BACKEND_URL=$BACKEND_URL
RUN npm run build

# ---- 前端运行阶段 ----
FROM node:20-alpine AS frontend
WORKDIR /app
COPY --from=frontend-builder /app/frontend/package*.json ./
COPY --from=frontend-builder /app/frontend/.next ./.next
COPY --from=frontend-builder /app/frontend/public ./public
COPY --from=frontend-builder /app/frontend/next.config.ts ./next.config.ts
RUN npm ci --omit=dev
EXPOSE 3000
CMD ["npx", "next", "start"]