核心流程 Spec 与 AC 对照
========================

AC-1  商品搜索 — 正常返回
  Spec: GET /api/products?keyword=xxx 返回匹配的商品列表
  测试: backend/test/controller/product.test.ts — "搜索商品正常返回"
  验证: 200 状态码, success:true, 返回 items 和 total

AC-2  商品搜索 — 空结果
  Spec: 搜索不存在的关键词返回空列表
  测试: backend/test/controller/product.test.ts — "搜索空结果"
  验证: 200 状态码, items:[], total:0

AC-3  商品搜索 — 非法参数
  Spec: 传入 page=-1, pageSize=abc 不报 500
  测试: backend/test/controller/product.test.ts — "非法参数不报 500"
  验证: 200 状态码, 系统不崩溃

AC-4  并发购买 — 唯一成交
  Spec: 10 人同时购买同一商品，仅 1 人成功
  测试: backend/test/service/order.test.ts — "10 并发购买仅 1 成交"
  验证: 1 个 200, 9 个 409 PRODUCT_SOLD

AC-5  并发购买 — 超卖防护
  Spec: 商品状态最终为 sold，仅存在 1 条订单记录
  测试: 同上
  验证: product.status === 'sold', 仅 1 条 order

AC-6  用户认证
  Spec: 注册返回 token，登录返回 token，重复注册 409，错误密码 401
  测试: backend/test/service/auth.test.ts — 4 个用例
  验证: 各状态码和 token 按预期返回

AC-7  业务流程
  Spec: 注册→登录→发布→审核→上架→搜索→详情→购买→订单
  测试: frontend/e2e/checkout.spec.ts
  验证: 播放器录制完整路径

AC-8  权限控制
  Spec: 未登录访问受保护接口返回 401，非管理员访问审核接口返回 403
  测试: backend/test/controller/product.test.ts — "未登录发布商品返回 401"
  验证: 401 状态码


npm run check 结果
------------------

ESLint    : 0 errors
Prettier  : 0 warnings
TypeScript: 0 errors
测试(后端): 5 suites, 11 tests, 全部通过
测试(前端): 3 suites, 6 tests, 全部通过
构建(前端): 成功
构建(后端): 成功