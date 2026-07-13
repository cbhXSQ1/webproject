import { Catch, httpError, MidwayHttpError } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';

@Catch(httpError.NotFoundError)
export class NotFoundFilter {
  async catch(_err: MidwayHttpError, _ctx: Context) {
    return {
      success: false,
      message: '404 Not Found',
    };
  }
}
