import { createApp, close, createHttpRequest } from '@midwayjs/mock';
import { Framework, Application } from '@midwayjs/koa';
import { TypeORMDataSourceManager } from '@midwayjs/typeorm';

describe('Order Concurrency', () => {
  let app: Application;
  let sellerToken: string;
  let productId: number;
  const ts = Date.now();

  beforeAll(async () => {
    app = await createApp<Framework>();
  });

  afterAll(async () => {
    await close(app);
  });

  it('AC-4, AC-5: 10 并发购买仅 1 成交', async () => {
    const sellerReg = await createHttpRequest(app)
      .post('/api/auth/register')
      .send({ username: `seller_${ts}`, password: '123456' });
    sellerToken = sellerReg.body.data.token;

    const createRes = await createHttpRequest(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ title: '并发测试商品', price: 100, category: '测试' });
    productId = createRes.body.data.id;

    const dataSourceManager = app.getApplicationContext().get(TypeORMDataSourceManager);
    const dataSource = dataSourceManager.getDataSource('default');
    await dataSource.query('UPDATE product SET status = ? WHERE id = ?', ['active', productId]);

    const buyers = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        createHttpRequest(app)
          .post('/api/auth/register')
          .send({ username: `buyer${i}_${ts}`, password: '123456' })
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