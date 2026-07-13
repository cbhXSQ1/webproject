import { createApp, close, createHttpRequest } from '@midwayjs/mock';
import { Framework, Application } from '@midwayjs/koa';
import { TypeORMDataSourceManager } from '@midwayjs/typeorm';

describe('Order Concurrency', () => {
  let app: Application;
  let buyerToken1: string;
  let productId: number;
  const ts = Date.now();

  beforeAll(async () => {
    app = await createApp<Framework>();
  });

  afterAll(async () => {
    await close(app);
  });

  it('only 1 of 10 concurrent purchases should succeed', async () => {
    const regRes = await createHttpRequest(app)
      .post('/api/auth/register')
      .send({ username: `testuser_${ts}`, password: '123456' });
    buyerToken1 = regRes.body.data.token;

    const createRes = await createHttpRequest(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${buyerToken1}`)
      .send({ title: 'Test Product', price: 100 });

    productId = createRes.body.data.id;

    const dataSourceManager = app.getApplicationContext().get(TypeORMDataSourceManager);
    const dataSource = dataSourceManager.getDataSource('default');
    await dataSource.query('UPDATE product SET status = ? WHERE id = ?', ['active', productId]);

    const requests = Array.from({ length: 10 }, () => {
      return createHttpRequest(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${buyerToken1}`)
        .send({ productId });
    });

    const results = await Promise.all(requests);

    const successes = results.filter(r => r.body.success === true);
    const failures = results.filter(r => r.body.success === false && r.body.error?.code === 'PRODUCT_SOLD');

    expect(successes.length).toBe(1);
    expect(failures.length).toBe(9);
    expect(successes[0].body.data.status).toBe('pending');
  });
});