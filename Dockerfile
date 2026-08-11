# ---- 后端构建阶段 ----
FROM node:20-alpine AS backend-builder
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/
RUN npm ci --workspace=backend
COPY backend/ ./backend/
RUN npm run build --workspace=backend
WORKDIR /app/backend
RUN npm prune --omit=dev
WORKDIR /app
RUN npm cache clean --force

# ---- 后端运行阶段 ----
FROM node:20-alpine AS backend
WORKDIR /app
COPY --from=backend-builder /app/node_modules ./node_modules
COPY --from=backend-builder /app/backend/package.json ./package.json
COPY --from=backend-builder /app/backend/bootstrap.js ./
COPY --from=backend-builder /app/backend/seed.js ./
COPY --from=backend-builder /app/backend/dist ./dist
RUN mkdir -p uploads/tmp
EXPOSE 7001
CMD ["node", "bootstrap.js"]


# ---- 前端构建阶段 ----
FROM node:20-alpine AS frontend-builder
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/
RUN npm ci --workspace=frontend
COPY frontend/ ./frontend/
ARG BACKEND_URL=http://backend:7001
ENV BACKEND_URL=$BACKEND_URL
RUN npm run build --workspace=frontend

# ---- 前端运行阶段 ----
FROM node:20-alpine AS frontend
WORKDIR /app
COPY --from=frontend-builder /app/frontend/.next/standalone/frontend ./
COPY --from=frontend-builder /app/frontend/.next/standalone/node_modules ./node_modules
COPY --from=frontend-builder /app/frontend/.next/static ./.next/static
COPY --from=frontend-builder /app/frontend/public ./public
EXPOSE 3000
CMD ["node", "server.js"]
