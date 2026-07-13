import { Controller, Post, Body, Inject, Get } from '@midwayjs/core';
import { Context } from '@midwayjs/koa';
import { AuthService } from '../service/auth';
import { AuthMiddleware } from '../middleware/auth';

@Controller('/api/auth')
export class AuthController {
  @Inject()
  authService: AuthService;

  @Inject()
  ctx: Context;

  @Get('/me', { middleware: [AuthMiddleware] })
  async me() {
    return {
      success: true,
      data: { id: this.ctx.user.id, username: this.ctx.user.username, role: this.ctx.user.role },
      requestId: this.ctx.requestId,
    };
  }

  @Post('/register')
  async register(@Body() body: { username: string; password: string }) {
    const result = await this.authService.register(body.username, body.password);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Post('/register-admin')
  async registerAdmin(@Body() body: { username: string; password: string; secret: string }) {
    if (body.secret !== 'e2e-admin-secret') {
      return { success: false, error: { code: 'FORBIDDEN', message: 'Invalid secret' } };
    }
    const result = await this.authService.register(body.username, body.password, 'admin');
    return { success: true, data: result, requestId: this.ctx.requestId };
  }

  @Post('/login')
  async login(@Body() body: { username: string; password: string }) {
    const result = await this.authService.login(body.username, body.password);
    return { success: true, data: result, requestId: this.ctx.requestId };
  }
}
