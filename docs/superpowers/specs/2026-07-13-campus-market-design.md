# 校园二手交易与闲置物品流转平台 — 设计文档

> 日期：2026-07-13
> 选题：方向二 — 校园交易服务

---

## 1. 概述

面向校园闲置物品流转场景，构建前后端分离的 Web 应用。以模拟交易串联商品管理、用户行为和后台治理，不接入真实支付与物流。

**统一考察重点：** 前后端分离、接口设计、数据建模与持久化、权限控制、业务状态流转、并发一致性、用户交互、基础部署。

---

## 2. 技术栈

| 层 | 技术 |
|----|------|
| 前端 | Next.js 14 (App Router) + React + TailwindCSS |
| 后端 | Midway.js + TypeORM + SQLite |
| 契约 | OpenAPI 3.0，`contracts/openapi.yaml`（唯一事实来源） |
| 通信 | REST/JSON，Next.js rewrites 代理 `/api/*` → Midway.js (:7001) |
| 认证 | JWT (bcrypt + jsonwebtoken) |
| 日志 | 结构化日志（Midway logger），每次请求携带 requestId |
| 测试 | Vitest + Testing Library + Supertest + Playwright |
| 质量 | ESLint + Prettier + TypeScript |
| Agent | SKILL.md（Cursor/OpenCode 兼容） |

---

## 3. 项目结构

```
webproject/
├── frontend/                  # Next.js
│   ├── app/                   # App Router 页面
│   ├── components/            # 组件
│   ├── lib/                   # 工具函数（API 客户端、类型）
│   └── next.config.js         # rewrites 代理配置
├── backend/                   # Midway.js
│   ├── src/
│   │   ├── controller/        # REST 控制器
│   │   ├── service/           # 业务逻辑
│   │   ├── entity/            # TypeORM 实体
│   │   ├── middleware/        # JWT 鉴权、requestId、错误处理
│   │   ├── migration/         # 数据库迁移
│   │   └── config/            # 配置
│   └── test/                  # 后端测试
├── contracts/
│   └── openapi.yaml           # 共享契约
├── .cursor/skills/
│   └── campus-market-search/
│       └── SKILL.md           # Agent Skill
├── docs/superpowers/specs/    # 本文档
├── package.json               # 根 workspace 脚本
└── 需求汇总.md
```

---

## 4. 代码规范

### 后端
- 面向对象、单一职责、命名有意义
- Controller → Service → Entity → Middleware 分层，层间不越界
- 输入、响应与错误均可通过 OpenAPI 验证
- 结构化日志：每次请求生成 requestId，贯穿中间件、Service、Controller

### 前端
- App Router · TSX · 组件化 UI 与样式工程化
- 展示页 SSR/流式，**先交付内容与页面骨架**，再水合交互
- 交互区 Client Component，处理状态、事件与浏览器 API
- 仅依赖 `/api/*` 与 OpenAPI，不耦合数据库结构，不硬编码密钥，不直接访问数据库

### AI 生成代码
- AI 生成代码须人工审查
- 保留 Spec、审查与自动验证记录

---

## 5. 数据模型

### 5.1 实体关系

```
User ──(1:N)── Product ──(1:1)── Order ──(N:1)── User (buyer)
  │                │
  └──(1:N)── Favorite
```

### 5.2 User

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | INTEGER | PK, AUTOINCREMENT | |
| username | VARCHAR(50) | UNIQUE, NOT NULL | |
| password | VARCHAR(255) | NOT NULL | bcrypt 哈希 |
| role | VARCHAR(10) | NOT NULL, DEFAULT 'user' | user / admin |
| createdAt | DATETIME | NOT NULL | |

### 5.3 Product

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | INTEGER | PK, AUTOINCREMENT | |
| title | VARCHAR(200) | NOT NULL | |
| description | TEXT | | |
| price | DECIMAL(10,2) | NOT NULL | |
| images | TEXT | | JSON 数组，图片路径 |
| category | VARCHAR(50) | | 分类 |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'pending' | pending/active/sold/removed |
| sellerId | INTEGER | FK → User, NOT NULL | |
| createdAt | DATETIME | NOT NULL | |
| updatedAt | DATETIME | | |

### 5.4 Order

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | INTEGER | PK, AUTOINCREMENT | |
| buyerId | INTEGER | FK → User, NOT NULL | |
| productId | INTEGER | FK → Product, UNIQUE, NOT NULL | 一商品仅一有效订单 |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'pending' | pending/completed/cancelled |
| createdAt | DATETIME | NOT NULL | |

### 5.5 Favorite

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | INTEGER | PK, AUTOINCREMENT | |
| userId | INTEGER | FK → User, NOT NULL | |
| productId | INTEGER | FK → Product, NOT NULL | |
| UNIQUE(userId, productId) | | | 不重复收藏 |

### 5.6 状态流转

```
Product:  pending ──(审核通过)──→ active ──(售出)──→ sold
              │                      │
              └──(审核拒绝)──→ removed    └──(下架)──→ removed

Order:    pending ──→ completed
              │
              └──→ cancelled
```

---

## 6. API 设计

### 6.1 统一响应格式

```json
// 成功
{ "success": true, "data": {}, "requestId": "req-xxxx" }

// 错误
{ "success": false, "error": { "code": "PRODUCT_SOLD", "message": "商品已售出" }, "requestId": "req-xxxx" }
```

核心接口在 `contracts/openapi.yaml` 中声明请求、成功响应与 4xx/5xx。前后端按同一契约实现，禁止为让测试通过而迁就错误实现。

### 6.2 认证

| Method | Path | Auth | 说明 |
|--------|------|------|------|
| POST | `/api/auth/register` | 无 | 注册，返回 JWT |
| POST | `/api/auth/login` | 无 | 登录，返回 JWT |

### 6.3 商品

| Method | Path | Auth | 说明 |
|--------|------|------|------|
| GET | `/api/products` | 无 | 列表（分页、分类、关键词搜索） |
| GET | `/api/products/:id` | 无 | 详情 |
| POST | `/api/products` | 登录 | 发布商品 |
| PUT | `/api/products/:id` | 登录 | 编辑（仅卖家） |
| DELETE | `/api/products/:id` | 登录 | 下架（卖家或管理员） |
| POST | `/api/products/:id/images` | 登录 | 上传图片 |

### 6.4 收藏

| Method | Path | Auth | 说明 |
|--------|------|------|------|
| POST | `/api/favorites` | 登录 | 收藏商品 |
| DELETE | `/api/favorites/:productId` | 登录 | 取消收藏 |
| GET | `/api/favorites` | 登录 | 我的收藏 |

### 6.5 订单

| Method | Path | Auth | 说明 |
|--------|------|------|------|
| POST | `/api/orders` | 登录 | 发起购买（并发控制） |
| GET | `/api/orders` | 登录 | 我的订单（买家/卖家视角） |
| GET | `/api/orders/:id` | 登录 | 订单详情 |
| PUT | `/api/orders/:id/cancel` | 登录 | 取消订单 |

### 6.6 后台审核

| Method | Path | Auth | 说明 |
|--------|------|------|------|
| GET | `/api/admin/products` | admin | 待审核商品 |
| PUT | `/api/admin/products/:id/approve` | admin | 审核通过 |
| PUT | `/api/admin/products/:id/reject` | admin | 审核拒绝 |

### 6.7 文件

| Method | Path | 说明 |
|--------|------|------|
| GET | `/uploads/*` | 静态文件访问 |

---

## 7. 并发控制

### 7.1 场景

多人同时购买同一商品（仅有 1 件），必须保证只有一人成交。

### 7.2 实现方案

**条件更新 + 唯一约束 + 事务包裹**

```sql
BEGIN TRANSACTION;

-- 条件更新：仅当商品状态为 active 时更新
UPDATE product 
SET status = 'sold' 
WHERE id = :productId AND status = 'active';

-- 检查 affected rows，为 0 则回滚返回"商品已售出"

-- 插入订单（productId 有 UNIQUE 约束，双保险）
INSERT INTO "order" (buyerId, productId, status) 
VALUES (:buyerId, :productId, 'pending');

COMMIT;
```

### 7.3 保障机制

| 机制 | 作用 |
|------|------|
| 条件 UPDATE | 只允许 active 状态商品被购买 |
| Order.productId UNIQUE | 防止同一商品产生多条订单 |
| 事务 | 保证 UPDATE 和 INSERT 原子性 |

### 7.4 并发测试

使用 `Promise.all` 模拟 10 个用户同时购买同一商品：

- 断言：仅 1 个订单成功，其余 9 个返回错误
- 断言：商品状态为 `sold`
- 断言：仅存在 1 条订单记录
- 提交并发测试代码及运行结果作为验收证据

---

## 8. 前端设计

### 8.1 渲染策略

- **展示页（SSR/流式）**：商品列表、商品详情——先交付内容与页面骨架，快速呈现，再水合
- **交互区（Client Component）**：登录、注册、发布、收藏、订单、后台——状态、事件与浏览器 API

### 8.2 路由与页面

| 路由 | 页面 | 渲染模式 | 权限 |
|------|------|----------|------|
| `/` | 首页：商品列表 + 搜索 | SSR | 公开 |
| `/products/:id` | 商品详情 | SSR | 公开 |
| `/login` | 登录 | Client | 公开 |
| `/register` | 注册 | Client | 公开 |
| `/publish` | 发布商品 | Client | 登录 |
| `/favorites` | 我的收藏 | Client | 登录 |
| `/orders` | 我的订单 | Client | 登录 |
| `/admin` | 后台审核 | Client | 仅 admin |

### 8.3 组件树

```
Layout (NavBar + Footer)
├── SearchBar
├── ProductCard
├── ProductDetail (详情 + 购买按钮)
├── ProductForm (发布/编辑)
├── OrderList
├── FavoriteList
└── AdminReviewTable
```

### 8.4 四态要求

每个数据展示组件覆盖：

| 状态 | UI 表现 |
|------|---------|
| 加载中 | Skeleton / Spinner |
| 空结果 | 友好提示文案 |
| 错误 | 错误信息 + 重试按钮 |
| 成功 | 正常渲染数据 |

---

## 9. Agent Skill 设计

### 9.1 选定接口

`GET /api/products?keyword=xxx&category=xxx`

### 9.2 SKILL.md

```markdown
# 校园二手商品搜索

## 触发条件
- 用户想搜索/查找校园二手商品
- 用户提到"搜索"、"找"、"有没有" + 商品名

## 调用方式
GET /api/products?keyword={keyword}&category={category}&page={page}&pageSize={pageSize}

## 参数
- keyword: 搜索关键词（必填）
- category: 分类筛选（可选）
- page: 页码（默认 1）
- pageSize: 每页条数（默认 20）

## 返回解读
- data.items: 商品列表
- data.total: 总数
- 每个商品：id, title, price, images, status, category

## 限制
- 只读接口，不修改数据
- 不返回用户敏感信息
```

### 9.3 安装位置

| IDE | 路径 |
|-----|------|
| Cursor | `.cursor/skills/campus-market-search/SKILL.md` |
| VSCode | `.github/skills/campus-market-search/SKILL.md` |

---

## 10. 通信与联调

### 10.1 通信方式

前端通过同源代理/rewrite 调用 Midway。Method、Path、输入、Status、响应与错误语义保持一致。

### 10.2 CORS 联调步骤

1. 先启动双进程（Next.js :3000 + Midway.js :7001）
2. Client 直连 7001，观察 CORS 报错，用 Network 记录
3. 配置 Next.js rewrites 代理，改回同源方案
4. 验证前后端通信正常

### 10.3 联调 6 步流程

| 步骤 | 内容 | 产出 |
|------|------|------|
| 1. 锁定 AC | 从 Spec 提取 AC，写出测试层次、输入、Expected | 测试方案 |
| 2. 接通真实请求 | 启动双进程，用 Network 观察请求 | 请求记录 |
| 3. 独立核对契约 | 用 Postman/curl 对照 OpenAPI 的 Status 与 Schema | 契约验证 |
| 4. 复现并修复 CORS | 直连 7001 复现，再改回同源代理 | CORS 修复记录 |
| 5. 补 Contract 测试 | 至少覆盖一条 AC，运行 check | 测试代码 + 结果 |
| 6. 回填验收证据 | 记录命令、Expected/Actual、requestId 与结论 | 联调记录 |

---

## 11. 测试策略

### 11.1 分层测试

| 层次 | 工具 | 内容 |
|------|------|------|
| 组件测试 | Vitest + @testing-library/react | UI 四态、交互行为 |
| Service 测试 | Midway 内置测试 | 业务规则、状态流转 |
| API/Contract 测试 | Supertest + OpenAPI 校验 | 真实 HTTP 校验路由、Status、Content-Type、Schema |
| E2E | Playwright | 驱动真实浏览器，核心用户路径联调 |

### 11.2 Playwright 要求

- 驱动真实浏览器完成用户操作
- 用断言比较 Expected / Actual
- 记录步骤、DOM、请求与运行结果
- 输出：Trace · 截图 · Console · Network

### 11.3 测试用例与 AC 对照

| 用例 | 对应 AC | 覆盖分支 |
|------|---------|----------|
| 搜索商品 — 正常返回 | AC-1 | 正常 |
| 搜索商品 — 空结果 | AC-2 | 空结果 |
| 搜索商品 — 非法参数 | AC-3 | 异常输入 |
| 并发购买 — 唯一成交 | AC-4 | 并发一致性 |
| 并发购买 — 超卖防护 | AC-5 | 不超额 |
| 注册登录流程 | AC-6 | 认证 |
| 商品发布→审核→上架 | AC-7 | 业务流程 |
| 管理员审核拒绝 | AC-8 | 权限控制 |

### 11.4 质量检查命令

```json
"scripts": {
  "lint": "eslint . --ext .ts,.tsx",
  "format:check": "prettier --check .",
  "typecheck": "tsc --noEmit",
  "test": "vitest run",
  "test:backend": "midway-bin test",
  "check": "npm run lint && npm run format:check && npm run typecheck && npm run test && npm run test:backend && npm run build"
}
```

`npm run check` 是统一的执行入口，每个步骤必须零错误退出。只有结果能够逐条证明 AC，功能才算完成。

### 11.5 E2E 核心路径

```
注册 → 登录 → 发布商品 → 管理员审核通过 → 首页浏览 → 
搜索商品 → 查看详情 → 收藏 → 购买 → 查看订单
```

---

## 12. 验收证据要求

### 12.1 通过/失败证据格式

**通过时：**
- 记录测试命令、环境、版本、退出码
- 明确标注哪条 AC 已满足
- 结果与 AC 逐条对应

**失败时：**
- 保留 Expected、Actual、requestId
- 提供 Trace、截图、Console、Network 记录
- 最小复现输入（不只是一句"接口坏了"）
- 说明复验方式（重跑同一用例的命令）

### 12.2 修复约束

- 修复不能修改 AC、放宽断言或跳过失败用例来制造"通过"
- 修复边界由 Spec 定义
- 重跑同一用例验证

### 12.3 提交清单

- [ ] `frontend/` 源码（Next.js）
- [ ] `backend/` 源码（Midway.js + TypeORM 迁移）
- [ ] `contracts/openapi.yaml`
- [ ] 测试代码（组件 + Service + API/Contract）
- [ ] 并发测试及结果
- [ ] Playwright E2E 测试（Trace/截图/Console/Network）
- [ ] Postman/curl 联调记录（含 Status/Expected/Actual/requestId）
- [ ] `npm run check` 完整输出
- [ ] `.cursor/skills/` SKILL.md
- [ ] **不提交任何密钥或敏感数据**

### 12.4 验收标准

- `npm run check` 零错误退出
- 每条核心功能可追踪到 Spec 的 AC
- 至少一条 API/Contract 测试引用 AC，覆盖正常、空结果、非法输入或系统异常中的关键分支
- 至少一条核心用户路径完成真实前后端联调
- 并发测试证明不超额、不重复成交
- 结果有证据，过程可复现

---

## 13. 基础部署

- 前端：`npm run build` 产出静态资源，可部署到静态托管或 Node 服务器
- 后端：`npm run start` 启动 Midway.js 服务
- 数据库：SQLite 文件随项目，无需额外配置
- 演示时通过 `npm run check` 验证部署产物质量