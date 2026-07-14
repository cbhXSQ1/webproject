校园二手交易平台
==================

仓库地址：[GitHub 仓库 URL]


项目简介
--------

校园二手交易与闲置物品流转平台，方向二选题。
前后端分离架构，模拟交易流程，不接入真实支付与物流。

功能：
- 商品发布、分类搜索、详情浏览
- 收藏、发起购买、模拟交易
- 后台审核（管理员）
- 并发购买防超卖（条件更新 + 事务 + 唯一约束）


技术栈
------

前端：Next.js 16 + React 19 + TailwindCSS
后端：Midway.js + TypeORM + SQLite
测试：Vitest + Jest + Supertest + Playwright
Agent：SKILL.md（Cursor / OpenCode 兼容）


快速启动
--------

1. 安装依赖
   npm install

2. 启动开发环境
   npm run dev
   前端 http://localhost:3000
   后端 http://localhost:7001

3. 生成演示数据
   cd backend
   node seed.js

4. 测试账号
   admin / admin123
   seller / 123456
   buyer / 123456


Docker 启动
-----------

构建并启动：
   docker compose up -d --build

访问 http://localhost:3000

停止：
   docker compose down


质量检查
--------

npm run check

依次执行：ESLint → Prettier → TypeScript → 测试(17个) → 构建


项目结构
--------

webproject/
  frontend/          Next.js 前端
    app/             App Router 页面（SSR + Client Component）
    components/      组件（ProductCard, SearchBar, NavBar 等）
    lib/             API 客户端、Auth Context
    __tests__/       组件测试
    e2e/             Playwright E2E 测试
  backend/           Midway.js 后端
    src/
      entity/        TypeORM 实体（User, Product, Order, Favorite）
      service/       业务逻辑
      controller/    REST 控制器
      middleware/    JWT 鉴权、requestId
      config/        数据库、上传、JWT 配置
    test/            后端测试（Service + API + 并发）
    seed.js          演示数据脚本
  contracts/
    openapi.yaml     共享 API 契约
  .cursor/skills/    Agent Skill 文件


核心业务流程
-----------

1. 卖家注册登录 → 发布商品（待审核）
2. 管理员登录 → 审核通过 → 商品上架
3. 买家浏览/搜索 → 查看详情 → 收藏 → 购买
4. 订单状态流转：pending → completed / cancelled
5. 并发购买：同一商品多人同时购买，仅一人成交


并发控制
--------

场景：多人同时购买同一商品（库存 1 件）
机制：条件 UPDATE + 事务包裹 + UNIQUE 约束
验证：10 并发购买 → 1 成功 9 失败，不超卖不重复


Agent 接入
----------

Skill 文件：.cursor/skills/campus-market-search/SKILL.md
功能：AI 助手可通过 Skill 搜索校园二手商品
调用：GET /api/products?keyword=xxx&category=xxx