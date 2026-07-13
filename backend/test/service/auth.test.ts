import { createApp, close, createHttpRequest } from '@midwayjs/mock';
import { Framework, Application } from '@midwayjs/koa';

describe('AuthService', () => {
  let app: Application;

  beforeAll(async () => {
    app = await createApp<Framework>();
  });

  afterAll(async () => {
    await close(app);
  });

  it('AC-6: 注册成功返回 token', async () => {
    const res = await createHttpRequest(app)
      .post('/api/auth/register')
      .send({ username: 'testuser_auth', password: '123456' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.requestId).toBeDefined();
  });

  it('AC-6: 重复注册返回 409', async () => {
    const res = await createHttpRequest(app)
      .post('/api/auth/register')
      .send({ username: 'testuser_auth', password: '123456' });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('USERNAME_EXISTS');
  });

  it('AC-6: 登录成功', async () => {
    const res = await createHttpRequest(app)
      .post('/api/auth/login')
      .send({ username: 'testuser_auth', password: '123456' });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeDefined();
  });

  it('AC-6: 错误密码返回 401', async () => {
    const res = await createHttpRequest(app)
      .post('/api/auth/login')
      .send({ username: 'testuser_auth', password: 'wrong' });
    expect(res.status).toBe(401);
  });
});