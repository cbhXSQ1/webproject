import { Middleware, IMiddleware } from '@midwayjs/core';
import { NextFunction, Context } from '@midwayjs/koa';

@Middleware()
export class ReportMiddleware implements IMiddleware<Context, NextFunction> {
  resolve() {
    return async (ctx: Context, next: NextFunction) => {
      const startTime = Date.now();
      await next();
      console.log(`[${ctx.method}] ${ctx.url} - ${Date.now() - startTime}ms`);
    };
  }

  static getName(): string {
    return 'report';
  }
}
