import { Middleware } from '@midwayjs/core';
import { Context, NextFunction } from '@midwayjs/koa';
import { v4 as uuid } from 'uuid';

@Middleware()
export class RequestIdMiddleware {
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
