import { Catch } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';

@Catch()
export class GlobalErrorFilter {
  async catch(err: any, ctx: Context) {
    ctx.logger.error('[%s] %s', ctx.requestId, err.message);
    ctx.status = err.status || 500;
    ctx.body = {
      success: false,
      error: {
        code: err.code || 'INTERNAL_ERROR',
        message: err.message || '服务器内部错误',
      },
      requestId: ctx.requestId,
    };
  }
}