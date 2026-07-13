import '@midwayjs/koa';

declare module '@midwayjs/koa' {
  interface Context {
    requestId: string;
    user: { id: number; username: string; role: 'user' | 'admin' };
  }
}
