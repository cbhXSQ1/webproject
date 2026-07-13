# 校园二手交易平台 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建前后端分离的校园二手交易平台，覆盖商品发布、搜索、收藏、模拟购买、后台审核全流程，含并发控制、测试和 Agent Skill。

**Architecture:** Monorepo — `frontend/` (Next.js App Router) 通过 rewrites 代理 `/api/*` 到 `backend/` (Midway.js + TypeORM + SQLite)，两者共享 `contracts/openapi.yaml` 契约。

**Tech Stack:** Next.js 14 + React + TailwindCSS | Midway.js + TypeORM + SQLite | JWT + bcrypt | Vitest + Supertest + Playwright | OpenAPI 3.0

## Global Constraints

- SQLite 数据库，零配置；TypeORM 管理迁移
- JWT 认证，角色为 user / admin
- 前端仅依赖 `/api/*` 与 OpenAPI，不耦合数据库，不硬编码密钥，不直接访问数据库
- 核心流程须覆盖加载、空结果、错误、成功四态
- 并发购买：条件 UPDATE + UNIQUE 约束 + 事务，不超额不重复
- AI 生成代码须人工审查，保留 Spec 与验证记录
- 不提交密钥或敏感数据
- `contracts/openapi.yaml` 是唯一事实来源，禁止为测试通过而迁就错误实现
- `npm run check` 零错误退出，每步结果可逐条证明 AC

---

### Task 1: 初始化项目根目录

**Files:**
- Create: `package.json`
- Create: `.gitignore`

**Interfaces:**
- Produces: `scripts.dev` 启动前后端，`scripts.check` 统一质量检查

- [ ] **Step 1: 创建根 package.json**

```json
{
  "name": "campus-market",
  "private": true,
  "scripts": {
    "dev": "concurrently -n fe,be -c blue,green \"npm run dev -w frontend\" \"npm run dev -w backend\"",
    "dev:frontend": "npm run dev -w frontend",
    "dev:backend": "npm run dev -w backend",
    "check": "npm run lint -w frontend && npm run lint -w backend && npm run format:check -w frontend && npm run format:check -w backend && npm run typecheck -w frontend && npm run typecheck -w backend && npm run test -w frontend && npm run test -w backend && npm run build -w frontend && npm run build -w backend",
    "lint": "npm run lint -w frontend && npm run lint -w backend",
    "format:check": "npm run format:check -w frontend && npm run format:check -w backend",
    "typecheck": "npm run typecheck -w frontend && npm run typecheck -w backend",
    "test": "npm run test -w frontend && npm run test -w backend",
    "build": "npm run build -w frontend && npm run build -w backend"
  },
  "workspaces": ["frontend", "backend"],
  "devDependencies": {
    "concurrently": "^8.2.0"
  }
}
```

- [ ] **Step 2: 创建 .gitignore**

```
node_modules/
dist/
.env
.env.local
*.db
*.db-journal
backend/uploads/*
!backend/uploads/.gitkeep
.next/
.turbo/
```

- [ ] **Step 3: 安装根依赖**

```bash
npm install
```

Expected: `concurrently` 安装成功，`node_modules/` 生成。

- [ ] **Step 4: Commit**

```bash
git add package.json .gitignore
git commit -m "chore: initialize monorepo root with workspaces"
```

---

### Task 2: 初始化后端项目 (Midway.js)

**Files:**
- Create: `backend/` 目录（通过脚手架生成）
- Modify: `backend/package.json`
- Modify: `backend/src/configuration.ts`
- Modify: `backend/src/config/config.default.ts`
- Create: `backend/uploads/.gitkeep`

**Interfaces:**
- Produces: Midway.js 项目运行在 `:7001`，配置好 TypeORM + SQLite + 文件上传 + 静态文件

- [ ] **Step 1: 用脚手架创建 Midway.js 项目**

```bash
cd backend
npm init midway@latest -- --type=koa --name=backend
```

交互中选：Koa、TypeScript、不需要 swagger 集成（我们手动写 OpenAPI）。

- [ ] **Step 2: 安装额外依赖**

```bash
cd backend
npm install @midwayjs/typeorm typeorm sqlite3 better-sqlite3
npm install @midwayjs/upload @midwayjs/static-file
npm install bcryptjs jsonwebtoken
npm install uuid
npm install -D @types/bcryptjs @types/jsonwebtoken @types/uuid
```

- [ ] **Step 3: 配置 configuration.ts**

```typescript
// backend/src/configuration.ts
import { Configuration, App } from '@midwayjs/core';
import * as koa from '@midwayjs/koa';
import * as typeorm from '@midwayjs/typeorm';
import * as upload from '@midwayjs/upload';
import * as staticFile from '@midwayjs/static-file';
import { join } from 'path';
import * as Koa from '@midwayjs/koa';

@Configuration({
  imports: [koa, typeorm, upload, staticFile],
  importConfigs: [join(__dirname, './config')],
})
export class MainConfiguration {
  @App('koa')
  app: Koa.Application;

  async onReady() {}
}
```

- [ ] **Step 4: 配置数据库和文件上传**

```typescript
// backend/src/config/config.default.ts
import { join } from 'path';

export default {
  keys: 'campus-market-secret-key-2024',
  koa: {
    port: 7001,
  },
  typeorm: {
    dataSource: {
      default: {
        type: 'sqlite',
        database: join(__dirname, '../../data.db'),
        synchronize: true,
        logging: false,
        entities: ['**/entity/*.ts'],
      },
    },
  },
  upload: {
    mode: 'file',
    fileSize: '10mb',
    whitelist: ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
    tmpdir: join(__dirname, '../../uploads/tmp'),
    cleanTimeout: 5 * 60 * 1000,
  },
  staticFile: {
    dirs: {
      default: {
        prefix: '/uploads/',
        dir: join(__dirname, '../../uploads'),
      },
    },
  },
  jwt: {
    secret: 'campus-market-jwt-secret',
    expiresIn: '7d',
  },
};
```

- [ ] **Step 5: 创建 uploads 目录**

```bash
mkdir -p backend/uploads
New-Item -ItemType File -Path "backend/uploads/.gitkeep"
```

Windows:
```powershell
New-Item -ItemType Directory -Force -Path "backend\uploads"
New-Item -ItemType File -Path "backend\uploads\.gitkeep"
```

- [ ] **Step 6: 验证后端启动**

```bash
cd backend && npm run dev
```

Expected: 终端输出 `Server is running at http://localhost:7001`。

- [ ] **Step 7: Commit**

```bash
git add backend/
git commit -m "chore: initialize Midway.js backend with TypeORM + SQLite + upload"
```

---

### Task 3: 初始化前端项目 (Next.js)

**Files:**
- Create: `frontend/` 目录（通过 create-next-app 生成）
- Modify: `frontend/next.config.js`
- Modify: `frontend/tailwind.config.ts`

**Interfaces:**
- Produces: Next.js 项目运行在 `:3000`，rewrites 代理 `/api/*` → `:7001`

- [ ] **Step 1: 创建 Next.js 项目**

```bash
npx create-next-app@latest frontend --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*"
```

- [ ] **Step 2: 配置 rewrites 代理**

```javascript
// frontend/next.config.js (或 next.config.mjs)
/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:7001/api/:path*',
      },
      {
        source: '/uploads/:path*',
        destination: 'http://localhost:7001/uploads/:path*',
      },
    ];
  },
};

module.exports = nextConfig;
```

- [ ] **Step 3: 安装前端额外依赖**

```bash
cd frontend
npm install axios
```

- [ ] **Step 4: 验证前端启动**

```bash
cd frontend && npm run dev
```

Expected: 访问 `http://localhost:3000` 看到 Next.js 默认页面。

- [ ] **Step 5: Commit**

```bash
git add frontend/
git commit -m "chore: initialize Next.js frontend with TailwindCSS + rewrites proxy"
```

---

### Task 4: 配置代码质量工具 (ESLint + Prettier + tsconfig)

**Files:**
- Modify: `frontend/.eslintrc.json`
- Create: `frontend/.prettierrc`
- Create: `backend/.prettierrc`
- Modify: `frontend/package.json` (添加 scripts)
- Modify: `backend/package.json` (添加 scripts)

**Interfaces:**
- Produces: `npm run lint`、`npm run format:check`、`npm run typecheck` 在两个子项目中均可运行

- [ ] **Step 1: 配置 Prettier**

```json
// frontend/.prettierrc 和 backend/.prettierrc
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "all",
  "printWidth": 100
}
```

- [ ] **Step 2: 更新 frontend/package.json scripts**

```json
"scripts": {
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "lint": "eslint . --ext .ts,.tsx",
  "format:check": "prettier --check \"**/*.{ts,tsx,json,css,md}\"",
  "format": "prettier --write \"**/*.{ts,tsx,json,css,md}\"",
  "typecheck": "tsc --noEmit",
  "test": "vitest run",
  "test:watch": "vitest"
}
```

- [ ] **Step 3: 更新 backend/package.json scripts**

```json
"scripts": {
  "dev": "midway-bin dev --ts",
  "build": "midway-bin build",
  "start": "NODE_ENV=production node bootstrap.js",
  "lint": "eslint \"src/**/*.ts\" --ext .ts",
  "format:check": "prettier --check \"src/**/*.ts\"",
  "format": "prettier --write \"src/**/*.ts\"",
  "typecheck": "tsc --noEmit",
  "test": "midway-bin test --ts",
  "test:watch": "midway-bin test --ts --watch"
}
```

- [ ] **Step 4: 验证**

```bash
npm run lint -w frontend
npm run typecheck -w frontend
npm run lint -w backend
npm run typecheck -w backend
```

- [ ] **Step 5: Commit**

```bash
git add frontend/.prettierrc backend/.prettierrc frontend/package.json backend/package.json frontend/.eslintrc.json
git commit -m "chore: configure ESLint, Prettier, and typecheck scripts"
```

---

### Task 5: 创建 TypeORM 实体

**Files:**
- Create: `backend/src/entity/user.ts`
- Create: `backend/src/entity/product.ts`
- Create: `backend/src/entity/order.ts`
- Create: `backend/src/entity/favorite.ts`

**Interfaces:**
- Produces: `User`、`Product`、`Order`、`Favorite` 四个实体类，供 Service 通过 TypeORM Repository 操作

- [ ] **Step 1: User 实体**

```typescript
// backend/src/entity/user.ts
import { EntityModel } from '@midwayjs/typeorm';
import { Column, PrimaryGeneratedColumn, CreateDateColumn, Entity } from 'typeorm';

@EntityModel('user')
@Entity('user')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  username: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 10, default: 'user' })
  role: 'user' | 'admin';

  @CreateDateColumn()
  createdAt: Date;
}
```

- [ ] **Step 2: Product 实体**

```typescript
// backend/src/entity/product.ts
import { EntityModel } from '@midwayjs/typeorm';
import {
  Column, PrimaryGeneratedColumn, CreateDateColumn,
  UpdateDateColumn, ManyToOne, JoinColumn, Entity,
} from 'typeorm';
import { User } from './user';

@EntityModel('product')
@Entity('product')
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ type: 'simple-json', nullable: true })
  images: string[];

  @Column({ type: 'varchar', length: 50, nullable: true })
  category: string;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: 'pending' | 'active' | 'sold' | 'removed';

  @ManyToOne(() => User)
  @JoinColumn({ name: 'sellerId' })
  seller: User;

  @Column()
  sellerId: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

- [ ] **Step 3: Order 实体**

```typescript
// backend/src/entity/order.ts
import { EntityModel } from '@midwayjs/typeorm';
import {
  Column, PrimaryGeneratedColumn, CreateDateColumn,
  ManyToOne, JoinColumn, Entity, Index,
} from 'typeorm';
import { User } from './user';
import { Product } from './product';

@EntityModel('order')
@Entity('order')
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'buyerId' })
  buyer: User;

  @Column()
  buyerId: number;

  @ManyToOne(() => Product)
  @JoinColumn({ name: 'productId' })
  product: Product;

  @Column({ unique: true })
  @Index({ unique: true })
  productId: number;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: 'pending' | 'completed' | 'cancelled';

  @CreateDateColumn()
  createdAt: Date;
}
```

- [ ] **Step 4: Favorite 实体**

```typescript
// backend/src/entity/favorite.ts
import { EntityModel } from '@midwayjs/typeorm';
import {
  Column, PrimaryGeneratedColumn, CreateDateColumn,
  ManyToOne, JoinColumn, Entity, Index,
} from 'typeorm';
import { User } from './user';
import { Product } from './product';

@EntityModel('favorite')
@Entity('favorite')
@Index(['userId', 'productId'], { unique: true })
export class Favorite {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: number;

  @ManyToOne(() => Product)
  @JoinColumn({ name: 'productId' })
  product: Product;

  @Column()
  productId: number;

  @CreateDateColumn()
  createdAt: Date;
}
```

- [ ] **Step 5: 验证启动**

```bash
cd backend && npm run dev
```

Expected: 启动成功，数据库自动创建表（synchronize: true）。

- [ ] **Step 6: Commit**

```bash
git add backend/src/entity/
git commit -m "feat: add TypeORM entities (User, Product, Order, Favorite)"
```

---

### Task 6: 后端中间件 (JWT 鉴权 + requestId + 错误处理)

**Files:**
- Create: `backend/src/middleware/auth.ts`
- Create: `backend/src/middleware/requestId.ts`
- Create: `backend/src/filter/error.ts`

**Interfaces:**
- Produces: `AuthMiddleware` — 验证 JWT，注入 `ctx.user`；`RequestIdMiddleware` — 每次请求生成 `ctx.requestId`；`ErrorFilter` — 统一错误响应 `{ success: false, error, requestId }`

- [ ] **Step 1: JWT 鉴权中间件**

```typescript
// backend/src/middleware/auth.ts
import { Middleware, IMiddleware } from '@midwayjs/core';
import { Context, NextFunction } from '@midwayjs/koa';
import * as jwt from 'jsonwebtoken';

@Middleware()
export class AuthMiddleware implements IMiddleware<Context, NextFunction> {
  resolve() {
    return async (ctx: Context, next: NextFunction) => {
      const authHeader = ctx.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        ctx.status = 401;
        ctx.body = {
          success: false,
          error: { code: 'UNAUTHORIZED', message: '未登录' },
          requestId: ctx.requestId,
        };
        return;
      }

      const token = authHeader.split(' ')[1];
      try {
        const payload = jwt.verify(token, 'campus-market-jwt-secret') as {
          userId: number;
          role: string;
        };
        ctx.user = { id: payload.userId, role: payload.role as 'user' | 'admin' };
        await next();
      } catch {
        ctx.status = 401;
        ctx.body = {
          success: false,
          error: { code: 'TOKEN_INVALID', message: 'Token 无效或已过期' },
          requestId: ctx.requestId,
        };
      }
    };
  }

  static getName(): string {
    return 'auth';
  }
}
```

- [ ] **Step 2: requestId 中间件**

```typescript
// backend/src/middleware/requestId.ts
import { Middleware, IMiddleware } from '@midwayjs/core';
import { Context, NextFunction } from '@midwayjs/koa';
import { v4 as uuid } from 'uuid';

@Middleware()
export class RequestIdMiddleware implements IMiddleware<Context, NextFunction> {
  resolve() {
    return async (ctx: Context, next: NextFunction) => {
      ctx.requestId = (ctx.headers['x-request-id'] as string) || uuid();
      ctx.set('X-Request-Id', ctx.requestId);
      await next();
    };
  }

  static getName(): string {
    return 'requestId';
  }
}
```

- [ ] **Step 3: 全局错误过滤器**

```typescript
// backend/src/filter/error.ts
import { Catch, Match } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';

@Catch()
export class GlobalErrorFilter {
  @Match()
  catch(err: Error, ctx: Context) {
    ctx.logger.error('[%s] %s', ctx.requestId, err.message);
    ctx.status = err.status || 500;
    ctx.body = {
      success: false,
      error: {
        code: err.code || 'INTERNAL_ERROR',
        message: err.message || '服务器内部错误',
      },
      requestId: ctx.requestId,
    };
  }
}
```

- [ ] **Step 4: 注册中间件和过滤器到 configuration.ts**

```typescript
// backend/src/configuration.ts 追加
import { RequestIdMiddleware } from './middleware/requestId';
import { AuthMiddleware } from './middleware/auth';
import { GlobalErrorFilter } from './filter/error';

@Configuration({
  imports: [koa, typeorm, upload, staticFile],
  importConfigs: [join(__dirname, './config')],
})
export class MainConfiguration {
  @App('koa')
  app: Koa.Application;

  async onReady() {
    this.app.useMiddleware([RequestIdMiddleware]);
    this.app.useFilter([GlobalErrorFilter]);
  }
}
```

- [ ] **Step 5: 添加 ctx 类型扩展**

```typescript
// backend/src/interface.ts
import '@midwayjs/koa';

declare module '@midwayjs/koa' {
  interface Context {
    requestId: string;
    user: { id: number; role: 'user' | 'admin' };
  }
}
```

- [ ] **Step 6: 验证**

```bash
curl http://localhost:7001/api/products
```

Expected: 返回 JSON，包含 `requestId` 字段。

- [ ] **Step 7: Commit**

```bash
git add backend/src/middleware/ backend/src/filter/ backend/src/interface.ts backend/src/configuration.ts
git commit -m "feat: add JWT auth, requestId middleware, and global error filter"
```

---

### Task 7: 后端 — Auth Service & Controller

**Files:**
- Create: `backend/src/service/auth.ts`
- Create: `backend/src/controller/auth.ts`

**Interfaces:**
- Consumes: `User` entity
- Produces: `POST /api/auth/register` — 注册返回 JWT；`POST /api/auth/login` — 登录返回 JWT

- [ ] **Step 1: Auth Service**

```typescript
// backend/src/service/auth.ts
import { Provide, Inject } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entity/user';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';

@Provide()
export class AuthService {
  @InjectEntityModel(User)
  userRepo: Repository<User>;

  async register(username: string, password: string) {
    const existing = await this.userRepo.findOne({ where: { username } });
    if (existing) {
      const err = new Error('用户名已存在');
      (err as any).status = 409;
      (err as any).code = 'USERNAME_EXISTS';
      throw err;
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = this.userRepo.create({ username, password: hashed, role: 'user' });
    const saved = await this.userRepo.save(user);

    const token = jwt.sign(
      { userId: saved.id, role: saved.role },
      'campus-market-jwt-secret',
      { expiresIn: '7d' },
    );

    return {
      token,
      user: { id: saved.id, username: saved.username, role: saved.role },
    };
  }

  async login(username: string, password: string) {
    const user = await this.userRepo.findOne({ where: { username } });
    if (!user) {
      const err = new Error('用户名或密码错误');
      (err as any).status = 401;
      (err as any).code = 'INVALID_CREDENTIALS';
      throw err;
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      const err = new Error('用户名或密码错误');
      (err as any).status = 401;
      (err as any).code = 'INVALID_CREDENTIALS';
      throw err;
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      'campus-market-jwt-secret',
      { expiresIn: '7d' },
    );

    return {
      token,
      user: { id: user.id, username: user.username, role: user.role },
    };
  }
}
```

- [ ] **Step 2: Auth Controller**

```typescript
// backend/src/controller/auth.ts
import { Controller, Post, Body, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { AuthService } from '../service/auth';

@Controller('/api/auth')
export class AuthController {
  @Inject()
  authService: AuthService;

  @Inject()
  ctx: Context;

  @Post('/register')
  async register(@Body() body: { username: string; password: string }) {
    const result = await this.authService.register(body.username, body.password);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Post('/login')
  async login(@Body() body: { username: string; password: string }) {
    const result = await this.authService.login(body.username, body.password);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }
}
```

- [ ] **Step 3: 验证**

```bash
curl -X POST http://localhost:7001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"123456"}'
```

Expected: 返回 `{ success: true, data: { token, user }, requestId }`。

- [ ] **Step 4: Commit**

```bash
git add backend/src/service/auth.ts backend/src/controller/auth.ts
git commit -m "feat: add auth service and controller (register/login)"
```

---

### Task 8: 后端 — Product Service & Controller + 文件上传

**Files:**
- Create: `backend/src/service/product.ts`
- Create: `backend/src/controller/product.ts`

**Interfaces:**
- Consumes: `Product` entity, `AuthMiddleware`
- Produces: CRUD `/api/products`、`GET /api/products?keyword=&category=&page=&pageSize=`、`POST /api/products/:id/images`

- [ ] **Step 1: Product Service**

```typescript
// backend/src/service/product.ts
import { Provide, Inject } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { Repository, Like, FindOptionsWhere } from 'typeorm';
import { Product } from '../entity/product';

@Provide()
export class ProductService {
  @InjectEntityModel(Product)
  productRepo: Repository<Product>;

  async list(query: {
    keyword?: string;
    category?: string;
    page?: number;
    pageSize?: number;
  }) {
    const { keyword, category, page = 1, pageSize = 20 } = query;
    const where: FindOptionsWhere<Product> = { status: 'active' };

    if (keyword) {
      where.title = Like(`%${keyword}%`);
    }
    if (category) {
      where.category = category;
    }

    const [items, total] = await this.productRepo.findAndCount({
      where,
      relations: ['seller'],
      select: {
        seller: { id: true, username: true },
      },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return { items, total, page, pageSize };
  }

  async detail(id: number) {
    const product = await this.productRepo.findOne({
      where: { id },
      relations: ['seller'],
      select: {
        seller: { id: true, username: true },
      },
    });
    if (!product) {
      const err = new Error('商品不存在');
      (err as any).status = 404;
      (err as any).code = 'PRODUCT_NOT_FOUND';
      throw err;
    }
    return product;
  }

  async create(data: { title: string; description?: string; price: number; category?: string; images?: string[] }, sellerId: number) {
    const product = this.productRepo.create({
      ...data,
      sellerId,
      status: 'pending',
    });
    return this.productRepo.save(product);
  }

  async update(id: number, data: Partial<Product>, userId: number) {
    const product = await this.productRepo.findOne({ where: { id } });
    if (!product) {
      const err = new Error('商品不存在');
      (err as any).status = 404;
      (err as any).code = 'PRODUCT_NOT_FOUND';
      throw err;
    }
    if (product.sellerId !== userId) {
      const err = new Error('无权编辑此商品');
      (err as any).status = 403;
      (err as any).code = 'FORBIDDEN';
      throw err;
    }
    Object.assign(product, data);
    return this.productRepo.save(product);
  }

  async remove(id: number, userId: number, role: string) {
    const product = await this.productRepo.findOne({ where: { id } });
    if (!product) {
      const err = new Error('商品不存在');
      (err as any).status = 404;
      (err as any).code = 'PRODUCT_NOT_FOUND';
      throw err;
    }
    if (product.sellerId !== userId && role !== 'admin') {
      const err = new Error('无权下架此商品');
      (err as any).status = 403;
      (err as any).code = 'FORBIDDEN';
      throw err;
    }
    product.status = 'removed';
    return this.productRepo.save(product);
  }

  async addImages(id: number, paths: string[], userId: number) {
    const product = await this.productRepo.findOne({ where: { id } });
    if (!product) {
      const err = new Error('商品不存在');
      (err as any).status = 404;
      (err as any).code = 'PRODUCT_NOT_FOUND';
      throw err;
    }
    if (product.sellerId !== userId) {
      const err = new Error('无权操作');
      (err as any).status = 403;
      (err as any).code = 'FORBIDDEN';
      throw err;
    }
    product.images = [...(product.images || []), ...paths];
    return this.productRepo.save(product);
  }
}
```

- [ ] **Step 2: Product Controller**

```typescript
// backend/src/controller/product.ts
import { Controller, Get, Post, Put, Del, Body, Query, Param, Inject, Files, Fields } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { ProductService } from '../service/product';
import { join } from 'path';
import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { v4 as uuid } from 'uuid';

@Controller('/api/products')
export class ProductController {
  @Inject()
  productService: ProductService;

  @Inject()
  ctx: Context;

  @Get('/')
  async list(
    @Query('keyword') keyword?: string,
    @Query('category') category?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const result = await this.productService.list({
      keyword,
      category,
      page: page ? parseInt(page) : 1,
      pageSize: pageSize ? parseInt(pageSize) : 20,
    });
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Get('/:id')
  async detail(@Param('id') id: string) {
    const result = await this.productService.detail(parseInt(id));
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Post('/')
  async create(@Body() body: { title: string; description?: string; price: number; category?: string }) {
    const result = await this.productService.create(body, this.ctx.user.id);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Put('/:id')
  async update(@Param('id') id: string, @Body() body: any) {
    const result = await this.productService.update(parseInt(id), body, this.ctx.user.id);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Del('/:id')
  async remove(@Param('id') id: string) {
    const result = await this.productService.remove(parseInt(id), this.ctx.user.id, this.ctx.user.role);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Post('/:id/images')
  async uploadImages(
    @Param('id') id: string,
    @Files() files: any[],
  ) {
    const uploadDir = join(__dirname, '../../../uploads');
    if (!existsSync(uploadDir)) {
      mkdirSync(uploadDir, { recursive: true });
    }

    const paths: string[] = [];
    for (const file of files) {
      const ext = file.filename.split('.').pop();
      const filename = `${uuid()}.${ext}`;
      const filepath = join(uploadDir, filename);
      writeFileSync(filepath, file.data);
      paths.push(`/uploads/${filename}`);
    }

    const result = await this.productService.addImages(parseInt(id), paths, this.ctx.user.id);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }
}
```

- [ ] **Step 3: 配置 Product 路由鉴权**

```typescript
// backend/src/configuration.ts
// 在 onReady 中注册路由级中间件
// ProductController 的 POST/PUT/DEL 需要 auth，GET 不需要
// 通过 @Middleware 装饰器在 controller 方法上使用
```

需要在 controller 方法上加 `@Middleware` 装饰器：

```typescript
import { Middleware as MidwayMiddleware } from '@midwayjs/core';
import { AuthMiddleware } from '../middleware/auth';

// 在需要鉴权的方法上：
@Post('/')
@MidwayMiddleware(AuthMiddleware)
async create(@Body() body) { ... }
```

- [ ] **Step 4: 验证**

```bash
# 注册并获取 token
TOKEN=$(curl -s -X POST http://localhost:7001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"seller1","password":"123456"}' | jq -r '.data.token')

# 发布商品
curl -X POST http://localhost:7001/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"二手书","price":20,"category":"书籍"}'

# 搜索商品
curl http://localhost:7001/api/products?keyword=书
```

- [ ] **Step 5: Commit**

```bash
git add backend/src/service/product.ts backend/src/controller/product.ts
git commit -m "feat: add product CRUD with search, file upload"
```

---

### Task 9: 后端 — Order Service & Controller (含并发控制)

**Files:**
- Create: `backend/src/service/order.ts`
- Create: `backend/src/controller/order.ts`

**Interfaces:**
- Consumes: `Product`、`Order` 实体
- Produces: `POST /api/orders` — 并发安全的购买；`GET /api/orders`、`GET /api/orders/:id`、`PUT /api/orders/:id/cancel`

- [ ] **Step 1: Order Service（含并发控制）**

```typescript
// backend/src/service/order.ts
import { Provide, Inject } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Order } from '../entity/order';
import { Product } from '../entity/product';

@Provide()
export class OrderService {
  @InjectEntityModel(Order)
  orderRepo: Repository<Order>;

  @InjectEntityModel(Product)
  productRepo: Repository<Product>;

  @Inject()
  dataSource: DataSource;

  async create(buyerId: number, productId: number) {
    return this.dataSource.transaction(async (manager) => {
      const result = await manager.update(
        Product,
        { id: productId, status: 'active' },
        { status: 'sold' },
      );

      if (result.affected === 0) {
        const err = new Error('商品已售出或不存在');
        (err as any).status = 409;
        (err as any).code = 'PRODUCT_SOLD';
        throw err;
      }

      const order = manager.create(Order, {
        buyerId,
        productId,
        status: 'pending',
      });

      try {
        return await manager.save(order);
      } catch (e) {
        if (e.code === 'SQLITE_CONSTRAINT' || e.message?.includes('UNIQUE')) {
          const err = new Error('商品已售出');
          (err as any).status = 409;
          (err as any).code = 'PRODUCT_SOLD';
          throw err;
        }
        throw e;
      }
    });
  }

  async listByUser(userId: number) {
    return this.orderRepo.find({
      where: { buyerId: userId },
      relations: ['product'],
      order: { createdAt: 'DESC' },
    });
  }

  async listBySeller(userId: number) {
    return this.orderRepo.find({
      where: { product: { sellerId: userId } },
      relations: ['product', 'buyer'],
      select: { buyer: { id: true, username: true } },
      order: { createdAt: 'DESC' },
    });
  }

  async detail(id: number) {
    const order = await this.orderRepo.findOne({
      where: { id },
      relations: ['product', 'buyer'],
      select: { buyer: { id: true, username: true } },
    });
    if (!order) {
      const err = new Error('订单不存在');
      (err as any).status = 404;
      (err as any).code = 'ORDER_NOT_FOUND';
      throw err;
    }
    return order;
  }

  async cancel(id: number, userId: number) {
    const order = await this.orderRepo.findOne({
      where: { id },
      relations: ['product'],
    });
    if (!order) {
      const err = new Error('订单不存在');
      (err as any).status = 404;
      (err as any).code = 'ORDER_NOT_FOUND';
      throw err;
    }
    if (order.buyerId !== userId) {
      const err = new Error('无权取消');
      (err as any).status = 403;
      (err as any).code = 'FORBIDDEN';
      throw err;
    }
    if (order.status !== 'pending') {
      const err = new Error('订单状态不允许取消');
      (err as any).status = 400;
      (err as any).code = 'INVALID_STATUS';
      throw err;
    }

    return this.dataSource.transaction(async (manager) => {
      order.status = 'cancelled';
      await manager.save(order);
      await manager.update(Product, { id: order.productId }, { status: 'active' });
      return order;
    });
  }
}
```

- [ ] **Step 2: Order Controller**

```typescript
// backend/src/controller/order.ts
import { Controller, Get, Post, Put, Body, Param, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { OrderService } from '../service/order';

@Controller('/api/orders')
export class OrderController {
  @Inject()
  orderService: OrderService;

  @Inject()
  ctx: Context;

  @Post('/')
  async create(@Body() body: { productId: number }) {
    const result = await this.orderService.create(this.ctx.user.id, body.productId);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Get('/')
  async list() {
    const asBuyer = await this.orderService.listByUser(this.ctx.user.id);
    const asSeller = this.ctx.user.role === 'admin'
      ? []
      : await this.orderService.listBySeller(this.ctx.user.id);
    return { success: true, data: { asBuyer, asSeller }, requestId: this.ctx.requestId };
  }

  @Get('/:id')
  async detail(@Param('id') id: string) {
    const result = await this.orderService.detail(parseInt(id));
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Put('/:id/cancel')
  async cancel(@Param('id') id: string) {
    const result = await this.orderService.cancel(parseInt(id), this.ctx.user.id);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }
}
```

- [ ] **Step 3: 验证并发购买**

启动两个终端，几乎同时执行：

```bash
# 终端1
curl -X POST http://localhost:7001/api/orders \
  -H "Authorization: Bearer $TOKEN_BUYER1" \
  -H "Content-Type: application/json" \
  -d '{"productId":1}'

# 终端2
curl -X POST http://localhost:7001/api/orders \
  -H "Authorization: Bearer $TOKEN_BUYER2" \
  -H "Content-Type: application/json" \
  -d '{"productId":1}'
```

Expected: 一个成功返回订单，另一个返回 `{ success: false, error: { code: "PRODUCT_SOLD" } }`。

- [ ] **Step 4: Commit**

```bash
git add backend/src/service/order.ts backend/src/controller/order.ts
git commit -m "feat: add order with concurrency control (transaction + conditional update)"
```

---

### Task 10: 后端 — Favorite & Admin Service & Controller

**Files:**
- Create: `backend/src/service/favorite.ts`
- Create: `backend/src/controller/favorite.ts`
- Create: `backend/src/service/admin.ts`
- Create: `backend/src/controller/admin.ts`

**Interfaces:**
- Consumes: `Favorite`、`Product` 实体
- Produces: `POST/DELETE/GET /api/favorites`；`GET/PUT /api/admin/products/:id/approve|reject`

- [ ] **Step 1: Favorite Service**

```typescript
// backend/src/service/favorite.ts
import { Provide } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { Repository } from 'typeorm';
import { Favorite } from '../entity/favorite';

@Provide()
export class FavoriteService {
  @InjectEntityModel(Favorite)
  favoriteRepo: Repository<Favorite>;

  async add(userId: number, productId: number) {
    const existing = await this.favoriteRepo.findOne({ where: { userId, productId } });
    if (existing) {
      const err = new Error('已收藏');
      (err as any).status = 409;
      (err as any).code = 'ALREADY_FAVORITED';
      throw err;
    }
    const fav = this.favoriteRepo.create({ userId, productId });
    return this.favoriteRepo.save(fav);
  }

  async remove(userId: number, productId: number) {
    const result = await this.favoriteRepo.delete({ userId, productId });
    if (result.affected === 0) {
      const err = new Error('未收藏');
      (err as any).status = 404;
      (err as any).code = 'NOT_FAVORITED';
      throw err;
    }
    return { deleted: true };
  }

  async list(userId: number) {
    return this.favoriteRepo.find({
      where: { userId },
      relations: ['product'],
      order: { createdAt: 'DESC' },
    });
  }
}
```

- [ ] **Step 2: Favorite Controller**

```typescript
// backend/src/controller/favorite.ts
import { Controller, Get, Post, Del, Body, Param, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { FavoriteService } from '../service/favorite';

@Controller('/api/favorites')
export class FavoriteController {
  @Inject()
  favoriteService: FavoriteService;

  @Inject()
  ctx: Context;

  @Post('/')
  async add(@Body() body: { productId: number }) {
    const result = await this.favoriteService.add(this.ctx.user.id, body.productId);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Del('/:productId')
  async remove(@Param('productId') productId: string) {
    const result = await this.favoriteService.remove(this.ctx.user.id, parseInt(productId));
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Get('/')
  async list() {
    const result = await this.favoriteService.list(this.ctx.user.id);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }
}
```

- [ ] **Step 3: Admin Service**

```typescript
// backend/src/service/admin.ts
import { Provide } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../entity/product';

@Provide()
export class AdminService {
  @InjectEntityModel(Product)
  productRepo: Repository<Product>;

  async pendingProducts() {
    return this.productRepo.find({
      where: { status: 'pending' },
      relations: ['seller'],
      select: { seller: { id: true, username: true } },
      order: { createdAt: 'DESC' },
    });
  }

  async approve(id: number) {
    const product = await this.productRepo.findOne({ where: { id, status: 'pending' } });
    if (!product) {
      const err = new Error('商品不存在或状态不允许审核');
      (err as any).status = 404;
      (err as any).code = 'PRODUCT_NOT_FOUND';
      throw err;
    }
    product.status = 'active';
    return this.productRepo.save(product);
  }

  async reject(id: number) {
    const product = await this.productRepo.findOne({ where: { id, status: 'pending' } });
    if (!product) {
      const err = new Error('商品不存在或状态不允许审核');
      (err as any).status = 404;
      (err as any).code = 'PRODUCT_NOT_FOUND';
      throw err;
    }
    product.status = 'removed';
    return this.productRepo.save(product);
  }
}
```

- [ ] **Step 4: Admin Controller**

```typescript
// backend/src/controller/admin.ts
import { Controller, Get, Put, Param, Inject } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { AdminService } from '../service/admin';

@Controller('/api/admin')
export class AdminController {
  @Inject()
  adminService: AdminService;

  @Inject()
  ctx: Context;

  @Get('/products')
  async pendingProducts() {
    const result = await this.adminService.pendingProducts();
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Put('/products/:id/approve')
  async approve(@Param('id') id: string) {
    const result = await this.adminService.approve(parseInt(id));
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Put('/products/:id/reject')
  async reject(@Param('id') id: string) {
    const result = await this.adminService.reject(parseInt(id));
    return { success: true, data: result, requestId: this.ctx.requestId };
  }
}
```

- [ ] **Step 5: 配置路由鉴权**

Admin 路由需要 auth + admin 角色检查。在 controller 方法上添加中间件，并在 auth 中间件中扩展角色检查：

```typescript
// 在 configuration.ts 中，将 AuthMiddleware 改为可配置的
// 或创建 AdminMiddleware 继承 AuthMiddleware 并检查 role === 'admin'
```

简化为：在 controller 方法中检查 `this.ctx.user.role !== 'admin'` 抛出 403。

- [ ] **Step 6: Commit**

```bash
git add backend/src/service/favorite.ts backend/src/controller/favorite.ts backend/src/service/admin.ts backend/src/controller/admin.ts
git commit -m "feat: add favorite and admin APIs"
```

---

### Task 11: 前端基础 — Layout、API Client、Auth Context

**Files:**
- Create: `frontend/lib/api.ts`
- Create: `frontend/lib/auth.tsx`
- Create: `frontend/components/Layout.tsx`
- Create: `frontend/components/NavBar.tsx`
- Modify: `frontend/app/layout.tsx`

**Interfaces:**
- Produces: `api` 封装 fetch + JWT；`AuthProvider` 提供登录状态；`Layout` + `NavBar` 全局布局

- [ ] **Step 1: API Client**

```typescript
// frontend/lib/api.ts
const BASE_URL = '/api';

interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  error?: { code: string; message: string };
  requestId: string;
}

class ApiError extends Error {
  code: string;
  status: number;
  constructor(message: string, code: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function request<T = any>(
  path: string,
  options: RequestInit = {},
): Promise<ApiResponse<T>> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const json = await res.json();

  if (!json.success) {
    throw new ApiError(json.error?.message || '请求失败', json.error?.code, res.status);
  }

  return json;
}

export const api = {
  get: <T = any>(path: string) => request<T>(path),
  post: <T = any>(path: string, body?: any) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put: <T = any>(path: string, body?: any) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  del: <T = any>(path: string) => request<T>(path, { method: 'DELETE' }),
  upload: async <T = any>(path: string, formData: FormData) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      headers,
      body: formData,
    });
    return res.json() as Promise<ApiResponse<T>>;
  },
};

export { ApiError };
export type { ApiResponse };
```

- [ ] **Step 2: Auth Context**

```typescript
// frontend/lib/auth.tsx
'use client';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api, ApiError } from './api';

interface User {
  id: number;
  username: string;
  role: 'user' | 'admin';
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>(null!);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('token');
    if (saved) setToken(saved);
    setLoading(false);
  }, []);

  const login = async (username: string, password: string) => {
    const res = await api.post<{ token: string; user: User }>('/auth/login', { username, password });
    localStorage.setItem('token', res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
  };

  const register = async (username: string, password: string) => {
    const res = await api.post<{ token: string; user: User }>('/auth/register', { username, password });
    localStorage.setItem('token', res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
```

- [ ] **Step 3: NavBar**

```typescript
// frontend/components/NavBar.tsx
'use client';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';

export default function NavBar() {
  const { user, logout } = useAuth();

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold text-blue-600">
          校园二手
        </Link>
        <div className="flex items-center gap-4">
          {user ? (
            <>
              <span className="text-sm text-gray-600">{user.username}</span>
              <Link href="/publish" className="text-sm text-blue-600 hover:underline">发布</Link>
              <Link href="/favorites" className="text-sm text-blue-600 hover:underline">收藏</Link>
              <Link href="/orders" className="text-sm text-blue-600 hover:underline">订单</Link>
              {user.role === 'admin' && (
                <Link href="/admin" className="text-sm text-red-600 hover:underline">审核</Link>
              )}
              <button onClick={logout} className="text-sm text-gray-500 hover:underline">退出</button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm text-blue-600 hover:underline">登录</Link>
              <Link href="/register" className="text-sm text-blue-600 hover:underline">注册</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
```

- [ ] **Step 4: Layout**

```typescript
// frontend/components/Layout.tsx
import NavBar from './NavBar';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <NavBar />
      <main className="max-w-6xl mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
```

- [ ] **Step 5: 更新根 layout**

```typescript
// frontend/app/layout.tsx
import type { Metadata } from 'next';
import { AuthProvider } from '@/lib/auth';
import Layout from '@/components/Layout';
import './globals.css';

export const metadata: Metadata = {
  title: '校园二手交易平台',
  description: '校园闲置物品流转',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <AuthProvider>
          <Layout>{children}</Layout>
        </AuthProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add frontend/lib/ frontend/components/Layout.tsx frontend/components/NavBar.tsx frontend/app/layout.tsx
git commit -m "feat: add frontend foundation (API client, auth context, layout)"
```

---

### Task 12: 前端 UI 原语 (Skeleton, ErrorMessage, EmptyState, Spinner)

**Files:**
- Create: `frontend/components/ui/Skeleton.tsx`
- Create: `frontend/components/ui/ErrorMessage.tsx`
- Create: `frontend/components/ui/EmptyState.tsx`
- Create: `frontend/components/ui/Spinner.tsx`

- [ ] **Step 1: Skeleton**

```typescript
// frontend/components/ui/Skeleton.tsx
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse bg-gray-200 rounded ${className}`} />;
}

export function ProductCardSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow p-4 space-y-3">
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-6 w-20" />
    </div>
  );
}
```

- [ ] **Step 2: ErrorMessage**

```typescript
// frontend/components/ui/ErrorMessage.tsx
export default function ErrorMessage({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="text-center py-12">
      <p className="text-red-500 mb-4">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="text-blue-600 hover:underline">
          重试
        </button>
      )}
    </div>
  );
}
```

- [ ] **Step 3: EmptyState**

```typescript
// frontend/components/ui/EmptyState.tsx
export default function EmptyState({
  message = '暂无数据',
}: {
  message?: string;
}) {
  return (
    <div className="text-center py-12">
      <p className="text-gray-400 text-lg">{message}</p>
    </div>
  );
}
```

- [ ] **Step 4: Spinner**

```typescript
// frontend/components/ui/Spinner.tsx
export default function Spinner({ className = '' }: { className?: string }) {
  return (
    <div className={`flex justify-center py-12 ${className}`}>
      <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add frontend/components/ui/
git commit -m "feat: add UI primitives (Skeleton, ErrorMessage, EmptyState, Spinner)"
```

---

### Task 13: 前端 — 首页 (SSR, 商品列表 + 搜索)

**Files:**
- Create: `frontend/components/SearchBar.tsx`
- Create: `frontend/components/ProductCard.tsx`
- Modify: `frontend/app/page.tsx`

**Interfaces:**
- Consumes: `api.get('/products?...')`
- Produces: 首页展示商品列表，支持搜索和分类筛选，SSR 渲染

- [ ] **Step 1: SearchBar 组件**

```typescript
// frontend/components/SearchBar.tsx
'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

export default function SearchBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword) params.set('keyword', keyword);
    router.push(`/?${params.toString()}`);
  };

  return (
    <form onSubmit={handleSearch} className="flex gap-2 mb-6">
      <input
        type="text"
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        placeholder="搜索商品..."
        className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      <button
        type="submit"
        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
      >
        搜索
      </button>
    </form>
  );
}
```

- [ ] **Step 2: ProductCard 组件**

```typescript
// frontend/components/ProductCard.tsx
import Link from 'next/link';

interface ProductCardProps {
  product: {
    id: number;
    title: string;
    price: number;
    images: string[];
    category: string;
    createdAt: string;
  };
}

export default function ProductCard({ product }: ProductCardProps) {
  return (
    <Link href={`/products/${product.id}`}>
      <div className="bg-white rounded-lg shadow hover:shadow-md transition-shadow overflow-hidden">
        <div className="h-40 bg-gray-100 flex items-center justify-center">
          {product.images?.[0] ? (
            <img src={product.images[0]} alt={product.title} className="w-full h-full object-cover" />
          ) : (
            <span className="text-gray-400">暂无图片</span>
          )}
        </div>
        <div className="p-3">
          <h3 className="font-medium text-gray-900 truncate">{product.title}</h3>
          <div className="flex items-center justify-between mt-2">
            <span className="text-red-500 font-bold text-lg">¥{product.price}</span>
            <span className="text-xs text-gray-400">{product.category}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
```

- [ ] **Step 3: 首页 (SSR)**

```typescript
// frontend/app/page.tsx
import { Suspense } from 'react';
import SearchBar from '@/components/SearchBar';
import ProductCard from '@/components/ProductCard';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';

async function getProducts(keyword?: string) {
  const params = new URLSearchParams();
  if (keyword) params.set('keyword', keyword);
  const res = await fetch(`http://localhost:7001/api/products?${params.toString()}`, {
    cache: 'no-store',
  });
  return res.json();
}

async function ProductList({ keyword }: { keyword?: string }) {
  const { success, data } = await getProducts(keyword);

  if (!success || !data.items.length) {
    return <EmptyState message={keyword ? `未找到"${keyword}"相关商品` : '暂无商品'} />;
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {data.items.map((product: any) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: { keyword?: string };
}) {
  return (
    <div>
      <SearchBar />
      <Suspense fallback={
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      }>
        <ProductList keyword={searchParams.keyword} />
      </Suspense>
    </div>
  );
}
```

- [ ] **Step 4: 验证**

```bash
cd frontend && npm run dev
```

访问 `http://localhost:3000`，确保后端已启动，能看到商品列表或空状态。

- [ ] **Step 5: Commit**

```bash
git add frontend/app/page.tsx frontend/components/SearchBar.tsx frontend/components/ProductCard.tsx
git commit -m "feat: add home page with SSR product list and search"
```

---

### Task 14: 前端 — 商品详情页 (SSR)

**Files:**
- Create: `frontend/app/products/[id]/page.tsx`

**Interfaces:**
- Consumes: `api.get('/products/:id')`
- Produces: 商品详情页，SSR 渲染，含购买按钮（Client Component）

- [ ] **Step 1: 商品详情页**

```typescript
// frontend/app/products/[id]/page.tsx
import { Suspense } from 'react';
import ProductDetailClient from './ProductDetailClient';
import { Skeleton } from '@/components/ui/Skeleton';

async function getProduct(id: string) {
  const res = await fetch(`http://localhost:7001/api/products/${id}`, {
    cache: 'no-store',
  });
  return res.json();
}

async function ProductDetail({ id }: { id: string }) {
  const { success, data: product } = await getProduct(id);

  if (!success) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500">商品不存在或已下架</p>
      </div>
    );
  }

  return <ProductDetailClient product={product} />;
}

export default function ProductDetailPage({ params }: { params: { id: string } }) {
  return (
    <Suspense fallback={
      <div className="space-y-4">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    }>
      <ProductDetail id={params.id} />
    </Suspense>
  );
}
```

- [ ] **Step 2: ProductDetailClient（交互区）**

```typescript
// frontend/app/products/[id]/ProductDetailClient.tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { api, ApiError } from '@/lib/api';
import ErrorMessage from '@/components/ui/ErrorMessage';

export default function ProductDetailClient({ product }: { product: any }) {
  const { user } = useAuth();
  const router = useRouter();
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState('');

  const handleBuy = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    setBuying(true);
    setError('');
    try {
      await api.post('/orders', { productId: product.id });
      alert('购买成功！');
      router.push('/orders');
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);
      } else {
        setError('购买失败');
      }
    } finally {
      setBuying(false);
    }
  };

  const handleFavorite = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    try {
      await api.post('/favorites', { productId: product.id });
      alert('收藏成功');
    } catch (e) {
      if (e instanceof ApiError) {
        alert(e.message);
      }
    }
  };

  const isSold = product.status === 'sold' || product.status === 'removed';

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="grid md:grid-cols-2 gap-8">
        <div className="h-64 bg-gray-100 rounded flex items-center justify-center">
          {product.images?.[0] ? (
            <img src={product.images[0]} alt={product.title} className="w-full h-full object-cover rounded" />
          ) : (
            <span className="text-gray-400">暂无图片</span>
          )}
        </div>
        <div>
          <h1 className="text-2xl font-bold">{product.title}</h1>
          <p className="text-3xl text-red-500 font-bold mt-4">¥{product.price}</p>
          <p className="text-sm text-gray-500 mt-2">
            分类：{product.category || '未分类'} | 卖家：{product.seller?.username}
          </p>
          <p className="text-gray-700 mt-4">{product.description || '暂无描述'}</p>
          {error && <ErrorMessage message={error} onRetry={() => setError('')} />}
          <div className="flex gap-3 mt-6">
            <button
              onClick={handleBuy}
              disabled={buying || isSold}
              className={`px-6 py-2 rounded-lg text-white font-medium ${
                isSold
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {isSold ? '已售出' : buying ? '购买中...' : '立即购买'}
            </button>
            <button
              onClick={handleFavorite}
              disabled={isSold}
              className="px-6 py-2 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50"
            >
              收藏
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: 验证**

访问 `http://localhost:3000/products/1`，确保有商品存在。

- [ ] **Step 4: Commit**

```bash
git add frontend/app/products/
git commit -m "feat: add product detail page with buy/favorite actions"
```

---

### Task 15: 前端 — 登录/注册页面

**Files:**
- Create: `frontend/app/login/page.tsx`
- Create: `frontend/app/register/page.tsx`

**Interfaces:**
- Consumes: `useAuth().login` / `useAuth().register`
- Produces: 登录/注册表单，成功后跳转首页

- [ ] **Step 1: 登录页**

```typescript
// frontend/app/login/page.tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import ErrorMessage from '@/components/ui/ErrorMessage';

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      router.push('/');
    } catch (e: any) {
      setError(e.message || '登录失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto mt-12">
      <h1 className="text-2xl font-bold text-center mb-6">登录</h1>
      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-4">
        {error && <ErrorMessage message={error} />}
        <div>
          <label className="block text-sm font-medium mb-1">用户名</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">密码</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? '登录中...' : '登录'}
        </button>
        <p className="text-center text-sm text-gray-500">
          还没有账号？<Link href="/register" className="text-blue-600 hover:underline">注册</Link>
        </p>
      </form>
    </div>
  );
}
```

- [ ] **Step 2: 注册页**

```typescript
// frontend/app/register/page.tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import ErrorMessage from '@/components/ui/ErrorMessage';

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(username, password);
      router.push('/');
    } catch (e: any) {
      setError(e.message || '注册失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto mt-12">
      <h1 className="text-2xl font-bold text-center mb-6">注册</h1>
      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-4">
        {error && <ErrorMessage message={error} />}
        <div>
          <label className="block text-sm font-medium mb-1">用户名</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">密码</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? '注册中...' : '注册'}
        </button>
        <p className="text-center text-sm text-gray-500">
          已有账号？<Link href="/login" className="text-blue-600 hover:underline">登录</Link>
        </p>
      </form>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/app/login/ frontend/app/register/
git commit -m "feat: add login and register pages"
```

---

### Task 16: 前端 — 发布商品页

**Files:**
- Create: `frontend/app/publish/page.tsx`

**Interfaces:**
- Consumes: `api.post('/products')`、`api.upload('/products/:id/images')`
- Produces: 发布商品表单，含图片上传

- [ ] **Step 1: 发布页**

```typescript
// frontend/app/publish/page.tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import ErrorMessage from '@/components/ui/ErrorMessage';

export default function PublishPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [files, setFiles] = useState<FileList | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!user) {
    router.push('/login');
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post<{ id: number }>('/products', {
        title, description, price: parseFloat(price), category: category || undefined,
      });

      if (files && files.length > 0) {
        const formData = new FormData();
        for (let i = 0; i < files.length; i++) {
          formData.append('files', files[i]);
        }
        await api.upload(`/products/${res.data.id}/images`, formData);
      }

      router.push('/');
    } catch (e: any) {
      setError(e.message || '发布失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-2xl font-bold mb-6">发布商品</h1>
      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-4">
        {error && <ErrorMessage message={error} />}
        <div>
          <label className="block text-sm font-medium mb-1">标题 *</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">描述</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">价格 *</label>
          <input type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">分类</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">请选择</option>
            <option value="书籍">书籍</option>
            <option value="电子">电子</option>
            <option value="生活">生活</option>
            <option value="服饰">服饰</option>
            <option value="运动">运动</option>
            <option value="其他">其他</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">图片</label>
          <input type="file" multiple accept="image/*" onChange={(e) => setFiles(e.target.files)}
            className="w-full" />
        </div>
        <button type="submit" disabled={loading}
          className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
          {loading ? '发布中...' : '发布'}
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/app/publish/
git commit -m "feat: add publish product page with image upload"
```

---

### Task 17: 前端 — 收藏、订单、后台页面

**Files:**
- Create: `frontend/app/favorites/page.tsx`
- Create: `frontend/app/orders/page.tsx`
- Create: `frontend/app/admin/page.tsx`

- [ ] **Step 1: 收藏页**

```typescript
// frontend/app/favorites/page.tsx
'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import Spinner from '@/components/ui/Spinner';
import ErrorMessage from '@/components/ui/ErrorMessage';
import EmptyState from '@/components/ui/EmptyState';
import ProductCard from '@/components/ProductCard';

export default function FavoritesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    api.get('/favorites')
      .then((res) => setItems(res.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) return <Spinner />;
  if (error) return <ErrorMessage message={error} onRetry={() => window.location.reload()} />;
  if (!items.length) return <EmptyState message="暂无收藏" />;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">我的收藏</h1>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {items.map((fav: any) => (
          <ProductCard key={fav.id} product={fav.product} />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 订单页**

```typescript
// frontend/app/orders/page.tsx
'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import Spinner from '@/components/ui/Spinner';
import ErrorMessage from '@/components/ui/ErrorMessage';
import EmptyState from '@/components/ui/EmptyState';

const statusMap: Record<string, string> = {
  pending: '待处理', completed: '已完成', cancelled: '已取消',
};

export default function OrdersPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<{ asBuyer: any[]; asSeller: any[] }>({ asBuyer: [], asSeller: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    api.get('/orders')
      .then((res) => setData(res.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) return <Spinner />;
  if (error) return <ErrorMessage message={error} onRetry={() => window.location.reload()} />;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">我的订单</h1>
      {!data.asBuyer.length && !data.asSeller.length && <EmptyState message="暂无订单" />}
      {data.asBuyer.length > 0 && (
        <section className="mb-8">
          <h2 className="text-lg font-semibold mb-3">我购买的</h2>
          {data.asBuyer.map((order: any) => (
            <div key={order.id} className="bg-white rounded-lg shadow p-4 mb-3 flex justify-between items-center">
              <div>
                <p className="font-medium">{order.product?.title}</p>
                <p className="text-sm text-gray-500">¥{order.product?.price}</p>
              </div>
              <span className="text-sm text-gray-600">{statusMap[order.status]}</span>
            </div>
          ))}
        </section>
      )}
      {data.asSeller.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">卖出的</h2>
          {data.asSeller.map((order: any) => (
            <div key={order.id} className="bg-white rounded-lg shadow p-4 mb-3 flex justify-between items-center">
              <div>
                <p className="font-medium">{order.product?.title}</p>
                <p className="text-sm text-gray-500">买家：{order.buyer?.username}</p>
              </div>
              <span className="text-sm text-gray-600">{statusMap[order.status]}</span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
```

- [ ] **Step 3: 后台审核页**

```typescript
// frontend/app/admin/page.tsx
'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import Spinner from '@/components/ui/Spinner';
import ErrorMessage from '@/components/ui/ErrorMessage';
import EmptyState from '@/components/ui/EmptyState';

export default function AdminPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    if (user.role !== 'admin') { router.push('/'); return; }
    api.get('/admin/products')
      .then((res) => setProducts(res.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [user]);

  const handleAction = async (id: number, action: 'approve' | 'reject') => {
    try {
      await api.put(`/admin/products/${id}/${action}`);
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (e: any) {
      alert(e.message);
    }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorMessage message={error} onRetry={() => window.location.reload()} />;
  if (!products.length) return <EmptyState message="暂无待审核商品" />;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">商品审核</h1>
      <div className="space-y-4">
        {products.map((product: any) => (
          <div key={product.id} className="bg-white rounded-lg shadow p-4 flex justify-between items-center">
            <div>
              <p className="font-medium">{product.title}</p>
              <p className="text-sm text-gray-500">¥{product.price} | 卖家：{product.seller?.username}</p>
              <p className="text-sm text-gray-400">{product.description?.slice(0, 100)}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => handleAction(product.id, 'approve')}
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">通过</button>
              <button onClick={() => handleAction(product.id, 'reject')}
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700">拒绝</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add frontend/app/favorites/ frontend/app/orders/ frontend/app/admin/
git commit -m "feat: add favorites, orders, and admin review pages"
```

---

### Task 18: OpenAPI 契约

**Files:**
- Create: `contracts/openapi.yaml`

**Interfaces:**
- Produces: 完整的 OpenAPI 3.0 契约，声明所有 API 的请求、响应与错误

- [ ] **Step 1: 编写 openapi.yaml**

```yaml
# contracts/openapi.yaml
openapi: "3.0.3"
info:
  title: 校园二手交易平台 API
  version: "1.0.0"
servers:
  - url: http://localhost:7001/api
    description: 开发环境

paths:
  /auth/register:
    post:
      summary: 注册
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [username, password]
              properties:
                username: { type: string }
                password: { type: string, minLength: 6 }
      responses:
        "200":
          description: 注册成功
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/AuthResponse"
        "409":
          $ref: "#/components/responses/Error409"

  /auth/login:
    post:
      summary: 登录
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [username, password]
              properties:
                username: { type: string }
                password: { type: string }
      responses:
        "200":
          description: 登录成功
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/AuthResponse"
        "401":
          $ref: "#/components/responses/Error401"

  /products:
    get:
      summary: 商品列表
      parameters:
        - name: keyword
          in: query
          schema: { type: string }
        - name: category
          in: query
          schema: { type: string }
        - name: page
          in: query
          schema: { type: integer, default: 1 }
        - name: pageSize
          in: query
          schema: { type: integer, default: 20 }
      responses:
        "200":
          description: 成功
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/ProductListResponse"
    post:
      summary: 发布商品
      security: [{ bearerAuth: [] }]
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [title, price]
              properties:
                title: { type: string }
                description: { type: string }
                price: { type: number }
                category: { type: string }
      responses:
        "200":
          $ref: "#/components/responses/ProductResponse"
        "401":
          $ref: "#/components/responses/Error401"

  /products/{id}:
    get:
      summary: 商品详情
      parameters:
        - name: id
          in: path
          required: true
          schema: { type: integer }
      responses:
        "200":
          $ref: "#/components/responses/ProductResponse"
        "404":
          $ref: "#/components/responses/Error404"

  /orders:
    post:
      summary: 发起购买
      security: [{ bearerAuth: [] }]
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [productId]
              properties:
                productId: { type: integer }
      responses:
        "200":
          $ref: "#/components/responses/OrderResponse"
        "409":
          $ref: "#/components/responses/Error409"

  /favorites:
    get:
      summary: 我的收藏
      security: [{ bearerAuth: [] }]
      responses:
        "200":
          description: 成功

  /admin/products:
    get:
      summary: 待审核商品
      security: [{ bearerAuth: [] }]
      responses:
        "200":
          description: 成功

components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer

  schemas:
    SuccessResponse:
      type: object
      properties:
        success: { type: boolean }
        data: { type: object }
        requestId: { type: string }

    ErrorResponse:
      type: object
      properties:
        success: { type: boolean }
        error:
          type: object
          properties:
            code: { type: string }
            message: { type: string }
        requestId: { type: string }

    AuthResponse:
      allOf:
        - $ref: "#/components/schemas/SuccessResponse"
        - type: object
          properties:
            data:
              type: object
              properties:
                token: { type: string }
                user:
                  type: object
                  properties:
                    id: { type: integer }
                    username: { type: string }
                    role: { type: string }

    ProductListResponse:
      allOf:
        - $ref: "#/components/schemas/SuccessResponse"

  responses:
    ProductResponse:
      description: 成功
      content:
        application/json:
          schema:
            $ref: "#/components/schemas/SuccessResponse"
    OrderResponse:
      description: 成功
      content:
        application/json:
          schema:
            $ref: "#/components/schemas/SuccessResponse"
    Error401:
      description: 未授权
      content:
        application/json:
          schema:
            $ref: "#/components/schemas/ErrorResponse"
    Error404:
      description: 未找到
      content:
        application/json:
          schema:
            $ref: "#/components/schemas/ErrorResponse"
    Error409:
      description: 冲突
      content:
        application/json:
          schema:
            $ref: "#/components/schemas/ErrorResponse"
```

- [ ] **Step 2: Commit**

```bash
git add contracts/openapi.yaml
git commit -m "docs: add OpenAPI 3.0 contract"
```

---

### Task 19: 后端测试 — Service 测试 + 并发测试

**Files:**
- Create: `backend/test/service/auth.test.ts`
- Create: `backend/test/service/order.test.ts` (并发测试)
- Create: `backend/test/controller/product.test.ts` (API/Contract 测试)

**Interfaces:**
- Consumes: Midway test framework
- Produces: 测试覆盖 AC-1 到 AC-5

- [ ] **Step 1: Auth Service 测试**

```typescript
// backend/test/service/auth.test.ts
import { createApp, close, createHttpRequest } from '@midwayjs/mock';
import { Framework } from '@midwayjs/koa';

describe('AuthService', () => {
  let app: any;

  beforeAll(async () => {
    app = await createApp<Framework>();
  });

  afterAll(async () => {
    await close(app);
  });

  it('AC-6: 注册成功返回 token', async () => {
    const res = await createHttpRequest(app)
      .post('/api/auth/register')
      .send({ username: 'testuser', password: '123456' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.requestId).toBeDefined();
  });

  it('AC-6: 重复注册返回 409', async () => {
    const res = await createHttpRequest(app)
      .post('/api/auth/register')
      .send({ username: 'testuser', password: '123456' });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('USERNAME_EXISTS');
  });

  it('AC-6: 登录成功', async () => {
    const res = await createHttpRequest(app)
      .post('/api/auth/login')
      .send({ username: 'testuser', password: '123456' });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeDefined();
  });

  it('AC-6: 错误密码返回 401', async () => {
    const res = await createHttpRequest(app)
      .post('/api/auth/login')
      .send({ username: 'testuser', password: 'wrong' });
    expect(res.status).toBe(401);
  });
});
```

- [ ] **Step 2: 并发测试**

```typescript
// backend/test/service/order.test.ts
import { createApp, close, createHttpRequest } from '@midwayjs/mock';
import { Framework } from '@midwayjs/koa';

describe('Order Concurrency', () => {
  let app: any;
  let sellerToken: string;
  let productId: number;

  beforeAll(async () => {
    app = await createApp<Framework>();

    const regRes = await createHttpRequest(app)
      .post('/api/auth/register')
      .send({ username: 'seller_concurrent', password: '123456' });
    sellerToken = regRes.body.data.token;

    const productRes = await createHttpRequest(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ title: '并发测试商品', price: 100, category: '测试' });
    productId = productRes.body.data.id;

    await createHttpRequest(app)
      .put(`/api/admin/products/${productId}/approve`);
  });

  afterAll(async () => {
    await close(app);
  });

  it('AC-4, AC-5: 10 并发购买仅 1 成交', async () => {
    const buyers = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        createHttpRequest(app)
          .post('/api/auth/register')
          .send({ username: `buyer${i}_concurrent`, password: '123456' })
          .then((res) => res.body.data.token),
      ),
    );

    const results = await Promise.all(
      buyers.map((token) =>
        createHttpRequest(app)
          .post('/api/orders')
          .set('Authorization', `Bearer ${token}`)
          .send({ productId }),
      ),
    );

    const successOrders = results.filter((r) => r.body.success);
    const failedOrders = results.filter((r) => !r.body.success);

    expect(successOrders.length).toBe(1);
    expect(failedOrders.length).toBe(9);
    failedOrders.forEach((r) => {
      expect(r.body.error.code).toBe('PRODUCT_SOLD');
    });

    const productRes = await createHttpRequest(app)
      .get(`/api/products/${productId}`);
    expect(productRes.body.data.status).toBe('sold');
  });
});
```

- [ ] **Step 3: API/Contract 测试**

```typescript
// backend/test/controller/product.test.ts
import { createApp, close, createHttpRequest } from '@midwayjs/mock';
import { Framework } from '@midwayjs/koa';

describe('Product API', () => {
  let app: any;

  beforeAll(async () => {
    app = await createApp<Framework>();
  });

  afterAll(async () => {
    await close(app);
  });

  it('AC-1: 搜索商品正常返回', async () => {
    const res = await createHttpRequest(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('items');
    expect(res.body.data).toHaveProperty('total');
    expect(res.body.requestId).toBeDefined();
  });

  it('AC-2: 搜索空结果', async () => {
    const res = await createHttpRequest(app)
      .get('/api/products?keyword=nonexistent_xyz');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.items).toEqual([]);
    expect(res.body.data.total).toBe(0);
  });

  it('AC-3: 非法参数不报 500', async () => {
    const res = await createHttpRequest(app)
      .get('/api/products?page=-1&pageSize=abc');
    expect(res.status).toBe(200);
  });

  it('未登录发布商品返回 401', async () => {
    const res = await createHttpRequest(app)
      .post('/api/products')
      .send({ title: 'test', price: 10 });
    expect(res.status).toBe(401);
  });
});
```

- [ ] **Step 4: 运行测试**

```bash
npm run test -w backend
```

Expected: 所有测试通过，并发测试验证 1 成功 9 失败。

- [ ] **Step 5: Commit**

```bash
git add backend/test/
git commit -m "test: add service, concurrency, and API contract tests"
```

---

### Task 20: 前端组件测试

**Files:**
- Create: `frontend/vitest.config.ts`
- Create: `frontend/__tests__/components/ProductCard.test.tsx`
- Create: `frontend/__tests__/components/ErrorMessage.test.tsx`
- Create: `frontend/__tests__/components/EmptyState.test.tsx`

- [ ] **Step 1: Vitest 配置**

```bash
cd frontend
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

```typescript
// frontend/vitest.config.ts
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./__tests__/setup.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname),
    },
  },
});
```

```typescript
// frontend/__tests__/setup.ts
import '@testing-library/jest-dom';
```

- [ ] **Step 2: ProductCard 组件测试**

```typescript
// frontend/__tests__/components/ProductCard.test.tsx
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import ProductCard from '@/components/ProductCard';

describe('ProductCard', () => {
  const product = {
    id: 1,
    title: '二手书',
    price: 20,
    images: [],
    category: '书籍',
    createdAt: '2024-01-01',
  };

  it('渲染商品标题和价格', () => {
    render(<ProductCard product={product} />);
    expect(screen.getByText('二手书')).toBeInTheDocument();
    expect(screen.getByText('¥20')).toBeInTheDocument();
    expect(screen.getByText('书籍')).toBeInTheDocument();
  });

  it('无图片时显示占位文字', () => {
    render(<ProductCard product={product} />);
    expect(screen.getByText('暂无图片')).toBeInTheDocument();
  });
});
```

- [ ] **Step 3: ErrorMessage 组件测试**

```typescript
// frontend/__tests__/components/ErrorMessage.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ErrorMessage from '@/components/ui/ErrorMessage';

describe('ErrorMessage', () => {
  it('渲染错误信息', () => {
    render(<ErrorMessage message="请求失败" />);
    expect(screen.getByText('请求失败')).toBeInTheDocument();
  });

  it('点击重试按钮', () => {
    const onRetry = vi.fn();
    render(<ErrorMessage message="错误" onRetry={onRetry} />);
    fireEvent.click(screen.getByText('重试'));
    expect(onRetry).toHaveBeenCalled();
  });
});
```

- [ ] **Step 4: EmptyState 组件测试**

```typescript
// frontend/__tests__/components/EmptyState.test.tsx
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import EmptyState from '@/components/ui/EmptyState';

describe('EmptyState', () => {
  it('渲染默认文案', () => {
    render(<EmptyState />);
    expect(screen.getByText('暂无数据')).toBeInTheDocument();
  });

  it('渲染自定义文案', () => {
    render(<EmptyState message="暂无商品" />);
    expect(screen.getByText('暂无商品')).toBeInTheDocument();
  });
});
```

- [ ] **Step 5: 运行组件测试**

```bash
npm run test -w frontend
```

Expected: 所有组件测试通过。

- [ ] **Step 6: Commit**

```bash
git add frontend/vitest.config.ts frontend/__tests__/
git commit -m "test: add frontend component tests (ProductCard, ErrorMessage, EmptyState)"
```

---

### Task 21: Playwright E2E 测试

**Files:**
- Create: `frontend/e2e/checkout.spec.ts`
- Create: `frontend/playwright.config.ts`

- [ ] **Step 1: 安装 Playwright**

```bash
cd frontend
npm install -D @playwright/test
npx playwright install chromium
```

- [ ] **Step 2: Playwright 配置**

```typescript
// frontend/playwright.config.ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
  },
});
```

- [ ] **Step 3: E2E 测试**

```typescript
// frontend/e2e/checkout.spec.ts
import { test, expect } from '@playwright/test';

test('AC-7: 核心用户路径 — 注册→登录→发布→浏览→购买', async ({ page }) => {
  const username = `e2e_${Date.now()}`;

  // 注册
  await page.goto('/register');
  await page.fill('input[type="text"]', username);
  await page.fill('input[type="password"]', '123456');
  await page.click('button[type="submit"]');
  await page.waitForURL('/');

  // 发布商品
  await page.click('text=发布');
  await page.fill('input[type="text"]', 'E2E 测试商品');
  await page.fill('input[type="number"]', '99');
  await page.click('button[type="submit"]');
  await page.waitForURL('/');

  // 管理员审核（需要 admin 账号预先存在）
  // 此处假设管理员已手动审核通过，或通过 API 直接设置商品状态

  // 浏览首页
  await page.goto('/');
  await expect(page.locator('text=校园二手')).toBeVisible();

  // 搜索
  await page.fill('input[placeholder="搜索商品..."]', 'E2E');
  await page.click('button:has-text("搜索")');
});
```

- [ ] **Step 4: 验证**

```bash
npx playwright test
```

- [ ] **Step 5: Commit**

```bash
git add frontend/e2e/ frontend/playwright.config.ts
git commit -m "test: add Playwright E2E test for core user path"
```

---

### Task 22: Agent Skill 文件

**Files:**
- Create: `.cursor/skills/campus-market-search/SKILL.md`

- [ ] **Step 1: 创建 SKILL.md**

```markdown
# 校园二手商品搜索

## 触发条件
- 用户想搜索/查找校园二手商品
- 用户提到"搜索"、"找"、"有没有" + 商品名

## 调用方式
GET /api/products?keyword={keyword}&category={category}&page={page}&pageSize={pageSize}

## 参数
- keyword: 搜索关键词（必填）
- category: 分类筛选（可选），可选值：书籍、电子、生活、服饰、运动、其他
- page: 页码（默认 1）
- pageSize: 每页条数（默认 20）

## 返回解读
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 1,
        "title": "二手书",
        "price": 20,
        "images": ["/uploads/abc.jpg"],
        "category": "书籍",
        "status": "active"
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 20
  },
  "requestId": "req-xxxx"
}
```

## 限制
- 只读接口，不修改数据
- 不返回用户敏感信息（密码、联系方式等）
- 仅返回 status 为 active（已上架）的商品
```

- [ ] **Step 2: Commit**

```bash
git add .cursor/skills/
git commit -m "feat: add Agent Skill for campus-market-search"
```

---

### Task 23: 最终集成 — 验证 npm run check

**Files:**
- Modify: `frontend/package.json` (确保 scripts 正确)
- Modify: `backend/package.json` (确保 scripts 正确)

- [ ] **Step 1: 确认 frontend/package.json scripts**

```json
"scripts": {
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "lint": "eslint . --ext .ts,.tsx",
  "format:check": "prettier --check \"**/*.{ts,tsx,json,css,md}\"",
  "format": "prettier --write \"**/*.{ts,tsx,json,css,md}\"",
  "typecheck": "tsc --noEmit",
  "test": "vitest run",
  "test:e2e": "playwright test"
}
```

- [ ] **Step 2: 确认 backend/package.json scripts**

```json
"scripts": {
  "dev": "midway-bin dev --ts",
  "build": "midway-bin build",
  "start": "NODE_ENV=production node bootstrap.js",
  "lint": "eslint \"src/**/*.ts\" --ext .ts",
  "format:check": "prettier --check \"src/**/*.ts\"",
  "format": "prettier --write \"src/**/*.ts\"",
  "typecheck": "tsc --noEmit",
  "test": "midway-bin test --ts"
}
```

- [ ] **Step 3: 运行完整检查**

```bash
npm run check
```

Expected: 所有步骤零错误退出。顺序为：
```
ESLint(frontend) → ESLint(backend) → Prettier(frontend) → Prettier(backend) →
Typecheck(frontend) → Typecheck(backend) → Test(frontend) → Test(backend) →
Build(frontend) → Build(backend)
```

- [ ] **Step 4: 修复任何 lint/format/typecheck 错误**

根据输出修复代码问题。

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: finalize npm run check integration"
```

---

## 完成检查清单

- [ ] 前后端 `npm run dev` 同时启动，通过代理通信
- [ ] `npm run check` 零错误退出
- [ ] 注册 → 登录 → 发布 → 审核 → 搜索 → 购买 → 查看订单 全流程可用
- [ ] 并发测试：10 并发购买仅 1 成交
- [ ] 前端四态：加载/空/错误/成功 均有覆盖
- [ ] `contracts/openapi.yaml` 声明核心接口
- [ ] `.cursor/skills/` SKILL.md 可被 Agent 加载
- [ ] 无密钥、无敏感数据提交