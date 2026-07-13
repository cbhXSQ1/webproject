import { Catch } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { AppError } from '../error';

@Catch()
export class GlobalErrorFilter {
  async catch(err: AppError | Error, ctx: Context) {
    ctx.logger.error('[%s] %s', ctx.requestId, err.message);
    const status = err instanceof AppError ? err.status : 500;
    const code = err instanceof AppError ? err.code : 'INTERNAL_ERROR';
    ctx.status = status;
    ctx.body = {
      success: false,
      error: {
        code,
        message: err.message || '服务器内部错误',
      },
      requestId: ctx.requestId,
    };
  }
}
