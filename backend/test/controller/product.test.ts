import { createApp, close, createHttpRequest } from '@midwayjs/mock';
import { Framework, Application } from '@midwayjs/koa';

describe('Product API', () => {
  let app: Application;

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

  it('AC-3: 非法参数返回错误响应', async () => {
    const res = await createHttpRequest(app)
      .get('/api/products?page=-1&pageSize=abc');
    expect(res.body.success).toBe(false);
    expect(res.body.error).toBeDefined();
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
  });

  it('未登录发布商品返回 401', async () => {
    const res = await createHttpRequest(app)
      .post('/api/products')
      .send({ title: 'test', price: 10 });
    expect(res.status).toBe(401);
  });
});