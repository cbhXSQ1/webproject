import { Middleware } from '@midwayjs/core';
import { Context, NextFunction } from '@midwayjs/koa';
import * as jwt from 'jsonwebtoken';

@Middleware()
export class AuthMiddleware {
  resolve() {
    return async (ctx: Context, next: NextFunction) => {
      const authHeader = ctx.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        ctx.status = 401;
        ctx.body = {
          success: false,
          error: { code: 'UNAUTHORIZED', message: '未登录' },
          requestId: ctx.requestId,
        };
        return;
      }

      const token = authHeader.split(' ')[1];
      try {
        const payload = jwt.verify(token, 'campus-market-jwt-secret') as {
          userId: number;
          role: string;
        };
        ctx.user = { id: payload.userId, role: payload.role as 'user' | 'admin' };
        await next();
      } catch {
        ctx.status = 401;
        ctx.body = {
          success: false,
          error: { code: 'TOKEN_INVALID', message: 'Token 无效或已过期' },
          requestId: ctx.requestId,
        };
      }
    };
  }

  static getName(): string {
    return 'auth';
  }
}